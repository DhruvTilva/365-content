# Research and script prompts

Market Mysteries opens with a puzzle, invites a guess, then uses an animated clue to reveal the answer. Each narrated tutorial and analysis opens with the subject and a clear reason to watch. The host invites viewers in with “Chaliye, aaj…” over the first headline. Before any teaser or sign-off, the host answers that question and explains one concrete lesson aloud. For a connected set, request all parts in Reel instructions. Studio can also split a newly generated script after measuring its narration. Each part needs its own opening, evidence, payoff and caption.

The Create page and research API share the prompts in `research.mjs`. Market Wrap asks for every material, supported development in the session. Each story explains the change and its practical effect in everyday Hinglish. A short, light comparison can help clear up a misconception. Evidence shows any stories the writer reports leaving out and why. The Real Story asks for one continuous illustrated story about a business or money decision and separate fact-check notes. The narrator closes with a question about the lesson, explains the decision and its appeal, offers one practical check and ends with a line that recalls the opening image. The Scenes timeline labels this moment Lesson. What Nobody Noticed explains one overlooked detail in conversational Roman Hinglish. It checks the math privately, keeps decisive figures and caveats, and ends with a practical check and brief source notes. Terminal365 Hacks and Market Mysteries ask for one takeaway, up to three supporting facts, why they matter, and any essential caveat. Research notes are enough for all five series. Links and citation dates are optional. It does not set a video length.

| Series | Editorial question |
| --- | --- |
| Market Wrap | What changed for Indian businesses today, and who is affected? |
| The Real Story | What did the young investor risk, and how did that experience change their next choice? |
| Terminal365 Hacks | Which visible steps solve the user’s problem? |
| Market Mysteries | What simple worked example resolves the misconception? |
| What Nobody Noticed | Does the surprise survive a fair comparison? |

`creative.mjs` combines the series direction, `skills/SKILL.md`, evidence, recent editorial context and storyboard schema. Codex and the manual handoff use the same instructions. The writer should preserve the decisive evidence and relevant qualifications, even if those appear at the end of a long report.

The renderer measures speech before encoding. Outside The Real Story, a new Codex script can receive one shorter rewrite if the measured read plus the ending exceeds five minutes. Review the result against the original sources before publication.
