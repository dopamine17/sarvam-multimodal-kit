import test from "node:test";
import assert from "node:assert/strict";
import {transcribe, translate, describe} from "./kit.mjs";

test("code-mixed audio uses multipart upload", async t => {
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.ok(url.endsWith("/speech-to-text"));
    assert.equal(opts.body.get("mode"), "codemix");
    assert.equal(opts.body.get("file").name, "clip.wav");
    return Response.json({transcript:"  નમસ્તે "});
  });
  assert.deepEqual(await transcribe("test", new File(["sample"], "clip.wav")), {text:"નમસ્તે"});
});
test("text and images use separate models", async t => {
  const models = [];
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    const body = JSON.parse(opts.body);
    models.push(body.model);
    if (models.length === 2)
      assert.match(body.messages[1].content[1].image_url.url, /^data:image\/png;base64,/);
    return Response.json({choices:[{message:{content:"Hello"}}]});
  });
  assert.equal((await translate("test", "નમસ્તે")).text, "Hello");
  await describe("test", new Blob(["sample"], {type:"image/png"}));
  assert.deepEqual(models, ["sarvam-105b","qwen38-27b"]);
});
test("rejects empty input and handles throttling", async t => {
  await assert.rejects(describe("test", new Blob()), /JPEG/);
  assert.throws(() => translate("test", " "), /1500/);
  t.mock.method(globalThis, "fetch", async () => new Response(null, {status:429}));
  await assert.rejects(translate("test","हैलो"), /Busy/);
});
