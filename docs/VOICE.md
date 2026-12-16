# Narration update

Inaya uses [Indus Labs' Indus Pocket TTS](https://huggingface.co/Indus-Labs/indus-pocket-tts) with its bundled Inaya voice. The Hindi and Hinglish speech weights are a derivative of [Kyutai Pocket TTS](https://huggingface.co/kyutai/pocket-tts), fine-tuned and distilled by the original publisher. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and [usage conditions](https://huggingface.co/Indus-Labs/indus-pocket-tts/blob/main/LICENSE.md) apply. No model changes. Only synthesis, trimming, pacing and audio mixing are performed. The audio encoder is absent and cloning is disabled.

M1 through M5 and F1, F2, F3 and F5 use [Supertone Supertonic 3](https://huggingface.co/Supertone/supertonic-3), copyright Supertone Inc., under [OpenRAIL-M](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). Keep generated speech clearly identified, including in excerpts or audio-only posts. Do not impersonate anyone. Complete notices download alongside weights. Voice previews are synthetic. Only upload recordings you are authorized to use.

All three engines run on CPU. They produce speech only. No cloud voice account, text generation model or paid API is used for voice. Model files are pinned to specific revisions and checked against SHA-256 hashes. Studio maps the two options as follows.

| Series | Female | Male | Direction |
|---|---|---|---|
| Market Wrap | F2 | M1 | Direct, room for numbers |
| The Hidden Story | F3 | M5 | Warm, reflective |
| Terminal365 Hacks | F5 | M4 | Patient walkthrough |
| Market Mysteries | Inaya | M3 | Playful question and reveal |
| What Nobody Noticed | F1 | M2 | Quiet comparison |

Check each line before release, especially names, percentages and code-switching. Use Copy caption and keep the disclosure visible alongside the post. MP4 metadata can be lost on upload. For separate voice exports or excerpts, supply the same disclosure in the accompanying text.

The studio caches the text after dictionary substitutions, voice, synthesis speed, seed and engine revision. A take can be reused across projects. The new presets use native timing for Supertonic. Inaya and legacy profiles can apply a tempo adjustment in the mix. Generated WAV files may contain project text. Treat data/voice-cache as private.

Run node tests/voice-ui.mjs against a running local studio with sample projects installed. Run node tools/audition-modern.mjs to refresh the ten example clips after changing delivery profiles.

## Character profiles

The 15 character profiles in `cast.mjs` use nine licensed stock Supertonic speakers. Six profiles mix two stock style tensors at synthesis time. Each profile sets pacing, pause length and writing direction. No voice cloning or model training is required. Character voices are enabled by default for new installations and can be turned off under Production. The local voice preview and final render resolve the same character, including during a chart cutaway.
