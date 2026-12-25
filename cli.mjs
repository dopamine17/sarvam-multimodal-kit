import {openAsBlob} from "node:fs";
import {extname} from "node:path";
import {transcribe, translate, describe} from "./kit.mjs";

const [, , mode, input] = process.argv;
const key = process.env.SARVAM_API_KEY;
const types = {jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp",
  wav:"audio/wav", m4a:"audio/mp4", mp3:"audio/mpeg", ogg:"audio/ogg"};
async function run() {
  if (!input || !["voice","english","caption"].includes(mode))
    throw Error("Usage: node cli.mjs voice FILE | english TEXT | caption FILE");
  if (mode === "english") return translate(key, input);
  const ext = extname(input).slice(1).toLowerCase();
  const type = types[ext];
  if (!type?.startsWith(mode === "voice" ? "audio/" : "image/"))
    throw Error("Unsupported file extension.");
  const blob = await openAsBlob(input, {type});
  if (mode === "caption") return describe(key, blob);
  const transcript = await transcribe(key, new File([blob], "clip." + ext, {type}));
  return {transcript: transcript.text, english: (await translate(key, transcript.text)).text};
}
try {
  console.log(JSON.stringify(await run(), null, 2));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
