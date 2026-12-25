# Read and listen to multilingual notices

Use the same Node.js installation and SARVAM_API_KEY as in the README. Each command sends the specified input to Sarvam and uses API credits. Use a short, non-sensitive sample.

## From paper to spoken reminders

1. Run `node companion.mjs scan notice.pdf en-IN`. Document AI extracts a title and details from an English notice. Use a PDF, JPEG or PNG up to 5 MB. For a pending job, run `node companion.mjs resume JOB_ID`. Check partial results against the original.
2. Try `node companion.mjs organize "Return books on Friday at 3 PM."`. Prism classifies a message as a task, question or note. Review the probabilities before relying on a prediction.
3. Preview the Mayura translation with `node companion.mjs localize "The library closes at three." hi-IN`. Check dates, names and wording.
4. Run `node companion.mjs listen "The library closes at three." hi-IN library.wav` to translate and read it aloud with Bulbul. Choose a fresh filename. Translation and synthesis are separate calls.

## Capture a spoken reply

- `node companion.mjs dictate library.wav` uses Dictate to clean a short recording, then Prism to identify intent. A degraded result may contain the raw transcript.
- `node companion.mjs timings library.wav` returns Saaras v4 code-mixed words with start and end times in seconds. Some times may be missing. These refer to the original speech. Edits to the text can change word boundaries.

Use WAV, MP3, M4A or OGG clips up to 8 MB and 30 seconds. Run `node --test` for offline checks.

## Server integrations

Import these functions in a trusted Node.js 22.17+ backend. Use synthetic inputs for development. Live requests consume credits. A managed session can retain the records you send.

```js
import {summarize, signCall, voiceConfig} from "./agents.mjs";
import {dub, exportsFor} from "./dubbing.mjs";
import {readFile} from "node:fs/promises";

const key = process.env.SARVAM_API_KEY;
// Supply a deployed Managed Agent that summarises entry counts.
console.log(await summarize(key, process.env.AGENT_ID, [{day:1, entries:2}]));

// A single-speaker WAV you have permission to localize.
const id = await dub(key, await readFile("notice.wav"), "en-IN", "hi-IN");
console.log(id);
// Poll exportsFor(key, id) every few seconds until both audio and SRT
// files appear. Stop on failure or timeout. Treat signed URLs as secrets.

// In an authenticated call-start handler only
if (voiceConfig(process.env)) {
  const session = await signCall(process.env);
  // Return session to the requesting voice SDK only. Never log it.
}
```

Voice Agents requires a committed agent, VOICE_ORG_ID, VOICE_WORKSPACE_ID, VOICE_APP_ID and a separate VOICE_API_KEY. Match requests to the configured app before signing. The voice session adapter has mock coverage. It requires a provisioned workspace for a live test.

[Managed Agents](https://docs.sarvam.ai/managed-agents/quickstart) · [Voice SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) · [Dubbing](https://docs.sarvam.ai/creative/api/dubbing/overview)
