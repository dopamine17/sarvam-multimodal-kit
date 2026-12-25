import test from "node:test";
import assert from "node:assert/strict";
import { organize, localize, resume, listen } from "./companion.mjs";

test("multilingual companion", async (t) => {
  const key = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "test";
  t.after(() => {
    if (key === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = key;
  });
  const replies = [
    ["translate", { translated_text: "नमस्ते" }],
    ["text-to-speech", { audios: [] }],
    ["v2/systemone", { answers: { kind: { choice: "task" } } }],
    ["doc-ai/v1/job/sample/status", { status: "completed" }],
    ["doc-ai/v1/job/sample/results", { result: { title: "Notice" } }],
  ];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const [path, result] = replies.shift();
    assert.equal(url, "https://api.sarvam.ai/" + path);
    assert.equal(opts.redirect, "error");
    assert.equal(opts.method, path.startsWith("doc-ai") ? "GET" : "POST");
    return Response.json(result);
  });
  await assert.rejects(localize(" "), /characters/);
  await assert.rejects(listen("Hello", "hi-IN", "sample.wav"), /WAV/);
  assert.equal((await organize("Return books")).choice, "task");
  assert.equal((await resume("sample")).result.title, "Notice");
  assert.equal(replies.length, 0);
});
