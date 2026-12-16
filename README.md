# Terminal365 AI Media Studio

## Terminal365 branding
Every new render ends with the Bull saying “Aur ab aap ho… kal se thode aur SMART!” This fixed 3.4-second performance plays after the story, even when story characters are off or a recording is uploaded. The existing 2.7-second homepage animation and chime follow. Use Preview outro on the Studio dashboard to hear the full 6.1-second ending. Select Auto or Paper for the light ending, or Midnight for the dark ending. Studio remembers your interface theme separately. Use Preview Terminal365 outro in a rendered project to jump to the ending.

Earlier exports keep their original appearance. Use Render edits to create a new version. The five branded drafts and two standalone outro previews are in the samples/Terminal365 folder on the production PC. The portable source ZIP excludes these files and the local project inputs used by tools/brand-samples.mjs.

## Conversational narration
Open **Create → Production → Character pool** for the approved portraits and a voiced showcase. Auto suggests a cast from the series and topic. The writer can pick named presenters per scene. Choose a host manually or select Bull & Bear to use the pair. In Scenes, select a character on a dial shot or choose Hide. Chart and demo shots stay clear. Studio uses layered 2D cutouts of the approved art. Characters blink, nod and react to speech with approximate mouth shapes. The masked Operator responds through his glasses. The Bull uses the same artwork for the sign-off.

In **Scenes → Acting direction**, Auto reads the spoken line and delivery cues. The Market Reporter holds a steady microphone. Other characters keep their hands down throughout the story and outro. Choose a direction to adjust head movement and facial expressions. Render edits to see the result.

**Use character voices** gives each presenter a reusable voice profile. Turn it off to choose a series narrator. Off under **Market characters** disables both story portraits and their voices. Story format controls the speaker count. Auto uses dialogue for Market Mysteries. Set Host or Guest in Scenes to keep the same voices through chart cutaways. Uploaded recordings keep their original timing. Regenerate the cast showcase with `node tools/cast-demo.mjs --full` before rebuilding Studio.

On the Studio dashboard choose **Play with sound** or **Listen to narration**. An editable copy of Bull & Bear appears in the Library. Regenerate it with `node tools/dialogue-demo.mjs` after running setup, then rebuild to refresh the dashboard assets. On Linux run `npm ci`, `npm run setup`, `npm run build` and `npm start` from the project folder. Open http://127.0.0.1:3650.

Select Female or Male. Studio chooses the speaker, synthesis speed and pause length from the content series. Use the audio player in Create or compare all five series in Settings. In Scenes, Hear this line uses the same voice as the render. Another take changes one delivery. Render edits applies the selected narrator to the whole film. Older projects keep their existing exports. Editing an older storyboard in Studio maps its voice to the corresponding gender and applies the new series direction.

Reel length follows the recorded narration and natural pauses. Five minutes is the maximum including the 6.1-second ending. A new Codex script that runs over gets one shorter rewrite. Studio keeps imported scripts, edits and recordings intact and asks for a shorter version if necessary. An uploaded recording keeps its original timing. For generated speech, short animated captions use estimated phrase boundaries adjusted to quiet points. Check them by ear. With uploaded audio, captions follow the scene weights. Dates, shot counters and production credits stay out of the picture. Keep essential historical context with the post. Use Copy caption in Publish to include the narration disclosure. The MP4 also carries it in metadata. Keep it with shared excerpts. See docs/VOICE.md for attribution.

Five review drafts, each with MP4, cover, SRT and Caption.txt, are in samples/Series on the production PC. Regenerating them with tools/series-samples.mjs requires the local branded project inputs and dashboard image. These assets are excluded from the portable source ZIP.

The updated launcher installs additional speech models and CPU PyTorch locally on first use. Reserve several GB for the model, dependencies and caches. Network access is only needed for initial speech setup. If updating from an earlier version, close the old server before launching the new one.

## Daily use
Double-click START-STUDIO.cmd and open http://127.0.0.1:3650 in Chrome or Edge. Keep the server running during generation. Use Library to preview existing exports. Every initial export is a review draft.

1. Choose a series. Supply market notes or sources for the daily and overlooked series. For Hacks upload a PNG or JPG, name the feature and describe the exact steps with an authentic source URL. For a historical story or mystery the topic can be left blank.
2. Copy prompt sends a series-specific request to the clipboard. Paste the answer into Research notes. A historical report belongs in The Hidden Story. Market Wrap covers the selected trading session. Codex can search during its creative turn. Confirm original documents yourself.
3. Choose a workflow. Codex uses the official signed-in CLI. Claude Pro and Manual use Copy creative brief in Create. Paste into your own session, attach the same image if applicable, then paste plain JSON back. This is the common provider contract in skills/SKILL.md and creative.mjs. No Claude API or background Claude calls.
4. Generate Reel. Resume interrupted tasks from the project. For a malformed response or missing login, reuse the brief and switch to manual import. Timing follows generated speech. With one continuous uploaded voiceover, set scene seconds proportional to the spoken sections and inspect sync. Use the pronunciation dictionary for company and security names.
5. Select a shot to seek or edit. Render edits saves all scene changes and clears approval. Regenerate with Codex only after saving. Review original evidence, listen through the entire video, check chart units and review all rights. Review changes require Save. Download MP4, cover and SRT. Upload manually only after approval. Enter metrics from Instagram yourself.

## Another Windows PC
Use a current Windows x64 PC with Node.js 22.23+ (npm included), uv on PATH, curl.exe and Chrome or Edge. Extract the portable source zip into a writable folder. First launch needs internet for npm, a local Python 3.11 environment and speech assets. No GPU required. Internet and your own login are needed for Codex. Use the official Codex Windows executable on PATH or the VS Code Codex extension, then sign in with ChatGPT. If discovery fails set CODEX_BIN to its full executable path before starting. Disable automatic credit reload. Never add API keys.
The portable zip excludes generated media, cached downloads, the database and logins. To create four sample projects on a fresh install stop the app, run node tools/pilots.mjs from its folder and restart. Existing pilots will not be overwritten by startup.

### Manual setup in PowerShell
```
npm.cmd ci
npm.cmd run setup
npm.cmd run build
npm.cmd start
```
Run these again after updating sources or recovering missing dependencies. For a workspace-local npm cache set $env:npm_config_cache="$pwd\.npm". START-STUDIO.cmd uses this setting automatically. Use the default port for the launcher. Alternative port for manual starts via PORT environment variable.

## Troubleshooting
- One job runs at a time. After restart choose Retry / resume. Previous completed clips and audio are reused. An interrupted provider turn starts over.
- Do not share the data folder, expose the loopback server, or upload confidential material. The AI prompt includes research, a selected screenshot, recent creative history, feedback and metrics. Only use trusted local installations. Personal CLI login settings stay in the vendor's own account store.
- If a voice or encoder fails, inspect the error and run npm.cmd run setup. Do not approve unclear narration. Record your own voiceover if needed. For clipped text shorten the shot. One caption per shot. Adjust timing or speech if the voice length is outside tolerance.
- If Codex reports an unavailable allowance, check Settings and wait for the reset or import manually. No automatic purchase or alternate paid route exists. Account status is a preflight check and cannot prevent changes made externally during a turn.
- For backups close the app and copy data, including the database and project folders. Caches are retained and can grow. The workspace holds temporary benchmark files as well as exports. Use studio download links for the latest revision.
- Run npm.cmd test and node_modules\\.bin\\tsc.cmd for checks. Run node tests/recovery.mjs for cancellation and restart with an isolated test DB. Run node tests/ui.mjs with the server running and at least four rendered projects in the dashboard.
- See docs/VALIDATION.md for known limits and docs/DEPENDENCIES.md for inventory.
