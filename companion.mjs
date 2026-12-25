import { readFile, writeFile, stat } from "node:fs/promises";
import { extname } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";

async function api(path, body) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw Error("Set SARVAM_API_KEY first.");
  const headers = { "api-subscription-key": key };
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const res = await fetch("https://api.sarvam.ai/" + path, {
    method: body ? "POST" : "GET",
    headers,
    body,
    signal: AbortSignal.timeout(60000),
    redirect: "error",
  });
  if (!res.ok) throw Error(path + " returned HTTP " + res.status);
  return res.json();
}

export async function localize(input, target = "hi-IN") {
  if (!input?.trim() || input.length > 1000)
    throw Error("Use 1–1000 characters.");
  const data = await api("translate", {
    input,
    model: "mayura:v1",
    source_language_code: "auto",
    target_language_code: target,
  });
  if (!data.translated_text) throw Error("No translation returned.");
  return data.translated_text;
}

export async function listen(input, target, output) {
  if (!output?.endsWith(".wav")) throw Error("Specify a new .wav file.");
  const text = await localize(input, target);
  const data = await api("text-to-speech", {
    text,
    language_code: target,
    model: "bulbul:v4-flash",
    speaker: "simran_en_customer",
  });
  const audio = Buffer.from(data.audios?.join("") || "", "base64");
  if (audio.toString("ascii", 0, 4) !== "RIFF")
    throw Error("Expected WAV audio.");
  await writeFile(output, audio, { flag: "wx", mode: 0o600 });
  return { text, output };
}

async function upload(file, types, limit) {
  const ext = extname(file).toLowerCase();
  const info = await stat(file);
  if (!types.includes(ext) || !info.isFile() || !info.size || info.size > limit)
    throw Error("Check input format and size.");
  const form = new FormData();
  form.set("file", new Blob([await readFile(file)]), "input" + ext);
  return form;
}

export async function organize(state) {
  if (!state?.trim()) throw Error("No text to classify.");
  const result = await api("v2/systemone", {
    model: "sarvam-prism",
    state,
    questions: {
      kind: {
        type: "choice",
        instructions: "Classify this note by intent.",
        criteria: {
          task: "An action or reminder",
          question: "A request for information",
          note: "Other information",
        },
      },
    },
  });
  const answer = result.answers?.kind;
  if (!answer?.choice) throw Error("No classification returned.");
  return answer;
}

export async function timings(file) {
  const form = await upload(file, [".wav", ".mp3", ".m4a", ".ogg"], 8000000);
  form.set("model", "saaras:v4");
  form.set("mode", "codemix");
  form.set("timestamp_granularity", "word");
  const { transcript, words } = await api("speech-to-text", form);
  if (!words?.length) throw Error("No timed speech returned.");
  return { transcript, words };
}

export async function dictate(file) {
  const data = await api(
    "v2/dictate",
    await upload(file, [".wav", ".mp3", ".m4a", ".ogg"], 8000000),
  );
  if (!data.text?.trim()) throw Error("No speech detected.");
  return {
    text: data.text,
    degraded: data.degraded,
    classification: await organize(data.text),
  };
}

export async function scan(file, language = "en-IN") {
  const form = await upload(file, [".pdf", ".png", ".jpg", ".jpeg"], 5000000);
  form.set("language", language);
  form.set("output_format", "json");
  form.set(
    "schema",
    JSON.stringify({
      type: "object",
      properties: {
        title: { type: "string", description: "Heading of the notice" },
        details: {
          type: "string",
          description: "Key information, dates and actions in the notice",
        },
      },
    }),
  );
  const job = await api("doc-ai/v1/job/extract", form);
  if (!job.job_id) throw Error("Missing document job ID.");
  return resume(job.job_id);
}

export async function resume(id) {
  const path = "doc-ai/v1/job/" + encodeURIComponent(id);
  for (let i = 0; i < 30; i++) {
    const { status } = await api(path + "/status");
    if (["completed", "partially_completed"].includes(status)) {
      const { result } = await api(path + "/results");
      if (!result) throw Error("No document fields returned.");
      return { status, result };
    }
    if (["failed", "cancelled", "canceled", "expired"].includes(status))
      throw Error(status);
    await pause(2000);
  }
  return { pending: id };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , cmd, input, ...args] = process.argv;
  const commands = {
    timings,
    listen,
    localize,
    dictate,
    organize,
    scan,
    resume,
  };
  try {
    if (!input || !Object.hasOwn(commands, cmd))
      throw Error("See COMPANION.md for usage.");
    console.log(JSON.stringify(await commands[cmd](input, ...args), null, 2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
