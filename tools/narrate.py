"""Offline speech-only engines. Inputs are validated by the local server."""
import json
import os
import re
import zlib
import sys
import subprocess
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf


class Inaya:
    rate = 24000

    def __init__(self):
        os.environ["HF_HOME"] = str(Path("data/hf").resolve())
        os.environ["HF_HUB_OFFLINE"] = "1"
        import torch
        from pocket_tts.models.tts_model import TTSModel

        torch.set_num_threads(3)
        root = Path("voices/indus").resolve()
        config = Path("data/inaya.yaml")
        config.write_text((root / "config.yaml").read_text("utf8").replace(
            "hf://__REPO__", root.as_posix()), encoding="utf8")
        self.torch = torch
        self.model = TTSModel.load_model(config=str(config), quantize=False)
        self.model.has_voice_cloning = False
        self.state = self.model.get_state_for_audio_prompt(str(root / "voices/inaya.safetensors"))

    def generate(self, text, take):
        self.torch.manual_seed(23 + take)
        chunks = self.model.generate_audio_stream(model_state=self.state,
            text_to_generate=text, max_tokens=80)
        return self.torch.cat(list(chunks), dim=-1).flatten().detach().numpy()


class Supertonic:
    """Supertonic 3 ONNX inference for the licensed stock voices."""
    rate = 44100

    def __init__(self, voice, speed):
        self.speed = speed
        import onnxruntime as ort

        root = Path("voices/s3")
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 3
        self.models = {name: ort.InferenceSession(
            str(root / "onnx" / (name + ".onnx")), opts, providers=["CPUExecutionProvider"])
            for name in ("duration_predictor", "text_encoder", "vector_estimator", "vocoder")}
        self.index = json.loads((root / "onnx/unicode_indexer.json").read_text("utf8"))
        self.select_voice(voice)

    def select_voice(self, voice):
        # All Supertonic speakers share the same four ONNX models.
        style = json.loads((Path("voices/s3") / "voice_styles" / (voice + ".json")).read_text("utf8"))
        self.styles = {k: np.asarray(style[k]["data"], np.float32).reshape(style[k]["dims"])
                       for k in ("style_dp", "style_ttl")}

        self.base = self.styles

    def blend(self, mix):
        self.styles = self.base
        if not mix:
            return
        other, weight = mix
        if other not in ("M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F5"):
            raise ValueError("Unknown secondary voice")
        style = json.loads((Path("voices/s3/voice_styles") / (other + ".json")).read_text("utf8"))
        self.styles = {key: (1-weight)*value + weight*np.asarray(style[key]["data"],
                       np.float32).reshape(value.shape) for key, value in self.base.items()}

    def infer(self, name, **inputs):
        return self.models[name].run(None, inputs)[0]

    def generate(self, text, take):
        line = text.replace("।", ".").strip()
        if not line.endswith((".", "!", "?", ",")):
            line += "."
        text = unicodedata.normalize("NFKD", "<hi>" + line + "</hi>")
        inputs = dict(text_ids=np.array([[self.index[ord(c)] for c in text]], np.int64),
                      text_mask=np.ones((1, 1, len(text)), np.float32))
        seconds = self.infer("duration_predictor", **inputs, style_dp=self.styles["style_dp"]).item()
        if not .25 < seconds < 28:
            raise ValueError("Split the narration into shorter lines.")
        frames = int(self.rate * seconds / self.speed)
        length = (frames + 3071) // 3072
        embedding = self.infer("text_encoder", **inputs, style_ttl=self.styles["style_ttl"])
        z = np.random.default_rng(24 + take).standard_normal((1, 144, length)).astype(np.float32)
        steps = 12
        for i in range(steps):
            z = self.infer("vector_estimator", noisy_latent=z, text_emb=embedding,
                           style_ttl=self.styles["style_ttl"], text_mask=inputs["text_mask"],
                           latent_mask=np.ones((1, 1, length), np.float32),
                           current_step=np.float32([i]), total_step=np.float32([steps]))
        return self.infer("vocoder", latent=z).flatten()[:frames]


def trim(wave, rate):
    # Keep quiet consonants and breaths. Only remove excess room at the edges.
    if not np.isfinite(wave).all():
        raise ValueError("Invalid speech output")
    active = np.flatnonzero(np.abs(wave) > .009)
    if active.size < rate * .02:
        raise ValueError("No intelligible audio, try another take")
    wave = wave[max(0, active[0] - int(rate * .045)):active[-1] + int(rate * .095)].copy()
    fade = np.linspace(0, 1, min(rate // 200, len(wave) // 2))
    wave[:len(fade)] *= fade
    wave[-len(fade):] *= fade[::-1]
    # Gently match active speech levels across takes, without peak-pumping.
    rms = np.sqrt(np.mean(wave ** 2))
    return wave * min(.91 / np.max(abs(wave)), .125 / max(.001, rms))


def phrases(text):
    # Keep quick interjections attached to their neighbour for context.
    parts = re.split(r"(?<=[।.!?…])\s+", text)
    result = []
    for part in parts:
        if result and (len(part.split()) < 3 or len(result[-1].split()) < 3):
            result[-1] += " " + part
        else:
            result.append(part)
    return result


def connected_speech(wave, rate, part):
    # Shorten only long, near-silent gaps within a take. Keep the edges
    # around breaths and consonants intact, and honour explicit hesitations.
    if "…" in part or "..." in part:
        return wave
    block = int(rate * .01)
    frames = wave[:len(wave)//block * block].reshape(-1, block)
    quiet = np.max(np.abs(frames), axis=1) < .004
    edges = np.flatnonzero(np.diff(np.r_[False, quiet, False]))
    pieces, cursor = [], 0
    for start, end in edges.reshape(-1, 2):
        if end-start <= 29 or start == 0 or end == len(frames):
            continue
        # Crossfade inside the quiet region to avoid a click.
        left = (start+10) * block
        right = (end-10) * block
        fade = np.linspace(0, 1, block, dtype=np.float32)
        pieces.extend([wave[cursor:left], wave[left:left+block]*(1-fade) + wave[right:right+block]*fade])
        cursor = right+block
    return np.concatenate([*pieces, wave[cursor:]]) if pieces else wave


def perform(engine, text, take, speed, reading, beat):
    # Generate a short reply in one pass so the model hears its own setup.
    parts = ([text] if isinstance(engine, Supertonic) and len(text) <= 95
             and len(text.split()) <= 16 and "…" not in text else phrases(text))
    pieces = []
    for index, part in enumerate(parts):
        if index:
            # trim() already preserves up to 140 ms around the boundary.
            end = parts[index - 1][-1]
            pause = beat + (.09 if end in "?…" else .04 if reading == "Reveal" else 0)
            pieces.append(np.zeros(round(engine.rate * max(.02, pause - .11)), np.float32))
        intent = "Question" if part.endswith("?") else reading
        factor = {"Question": 1.015, "Numbers": .985, "Reveal": .98,
                  "Aside": 1.035, "Explain": 1.0}[intent]
        # A casual mention of money should retain its question or reaction.
        if "दशमलव" in part or len(re.findall(r"रुपय|परसेंट|प्रतिशत|पैसे", part)) >= 2:
            factor = min(factor, .975)
        if isinstance(engine, Supertonic):
            engine.speed = speed * factor
        seed = zlib.crc32(part.encode()) + take
        wave = trim(engine.generate(part, seed), engine.rate)
        if isinstance(engine, Inaya) and factor != 1:
            # Inaya has no synthesis speed control. Preserve pitch and protect the tail.
            import imageio_ffmpeg
            raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error",
                "-f", "f32le", "-ar", str(engine.rate), "-ac", "1", "-i", "pipe:0",
                "-af", f"apad=pad_dur=0.08,atempo={factor}", "-f", "f32le", "pipe:1"],
                input=wave.astype("<f4").tobytes(), stdout=subprocess.PIPE, check=True)
            wave = trim(np.frombuffer(raw.stdout, dtype="<f4"), engine.rate)
        pieces.append(connected_speech(wave, engine.rate, part))
    return np.concatenate(pieces)


if __name__ == "__main__":
    data = json.load(sys.stdin.buffer)
    current = engine = None
    for text, take, output, voice, speed, reading, beat, mix in data["lines"]:
        if voice not in ("inaya", "M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F5"):
            raise ValueError("Unknown voice")
        if current != voice:
            if isinstance(engine, Supertonic) and voice != "inaya":
                engine.select_voice(voice)
            else:
                engine = None
                engine = Inaya() if voice == "inaya" else Supertonic(voice, speed)
            current = voice
        if isinstance(engine, Supertonic):
            engine.blend(mix)
        wave = perform(engine, text, take, speed, reading, beat)
        sf.write(output + ".tmp.wav", wave, engine.rate)
        os.replace(output + ".tmp.wav", output)
        print(len(wave) / engine.rate, flush=True)
