# Narration update

Inaya uses [Indus Labs' Indus Pocket TTS](https://huggingface.co/Indus-Labs/indus-pocket-tts) with its bundled Inaya voice. The Hindi and Hinglish speech weights are a derivative of [Kyutai Pocket TTS](https://huggingface.co/kyutai/pocket-tts), fine-tuned and distilled by the original publisher. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and [usage conditions](https://huggingface.co/Indus-Labs/indus-pocket-tts/blob/main/LICENSE.md) apply. No model changes. Only synthesis, trimming, pacing and audio mixing are performed. The audio encoder is absent and cloning is disabled.

M4 and F5 use [Supertone Supertonic 3](https://huggingface.co/Supertone/supertonic-3), copyright Supertone Inc., under [OpenRAIL-M](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). Keep generated speech clearly identified, including in excerpts or audio-only posts. Do not impersonate anyone. Complete notices download alongside weights. Voice previews are synthetic. Only upload recordings you are authorized to use.

All three engines run on CPU. They produce speech only. No cloud voice account, text generation model or paid API is used for voice. Model files are pinned to specific revisions and checked against SHA-256 hashes. The two speech runtimes have different tradeoffs. Inaya is expressive and handles code-switching but can miss syllables. M4 and F5 articulate more deliberately. Check every line before release.

The studio caches the text after dictionary substitutions, voice, seed and engine revision. A take can be reused across projects. Rate changes affect the mix, not the original synthesis. Generated WAV files may contain project text. Treat data/voice-cache as private.

Run node tests/voice-ui.mjs against a running local studio with sample projects installed. For the comparison set, run node tools/voice-demo.mjs inaya M4 F5 and node tools/voice-revisions.mjs, then restart. Each script writes only its own named review samples. Keep existing revisions backed up if editing those fixtures.
