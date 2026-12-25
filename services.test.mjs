import test from "node:test";
import assert from "node:assert/strict";
import { voiceConfig, signCall, summarize } from "./agents.mjs";
import { dub, exportsFor } from "./dubbing.mjs";
test("only forwards a signed voice session", async (t) => {
  assert.equal(voiceConfig({}), null);
  const env = {
    VOICE_ORG_ID: "org",
    VOICE_WORKSPACE_ID: "space",
    VOICE_APP_ID: "app",
    VOICE_API_KEY: "test",
  };
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.headers["X-API-Key"], "test");
    assert.match(url, /workspaces\/space\/apps\/app\/url/);
    return Response.json({
      url: "wss://example.org/session",
      reference_id: "id",
      extra: "ignored",
    });
  });
  assert.deepEqual(await signCall(env), {
    url: "wss://example.org/session",
    reference_id: "id",
  });
});
test("combine streamed summary text", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    url.endsWith("conversations")
      ? Response.json({ id: "demo" })
      : new Response(
          'data: {"type":"text-delta","delta":"Two "}\n\ndata: {"type":"text-delta","delta":"entries"}\n\ndata: [DONE]',
        ),
  );
  assert.equal(await summarize("test", "demo", [2]), "Two entries");
});
test("preset audio dubbing uploads without credentials", async (t) => {
  const replies = [
    { upload_url: "https://example.org/upload", job_id: "a" },
    {},
    {},
    { status: "completed" },
    {
      exports: [
        {
          status: "completed",
          export_type: "audio",
          download_url: "https://example.org/audio",
        },
      ],
    },
  ];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (url.endsWith("/jobs"))
      assert.equal(JSON.parse(opts.body).voice_cloning, false);
    if (opts.method === "PUT")
      assert.equal(opts.headers["api-subscription-key"], undefined);
    return Response.json({ data: replies.shift() });
  });
  const id = await dub("test", new Uint8Array([0]), "en-IN", "hi-IN");
  assert.equal((await exportsFor("test", id)).files[0].format, "audio");
});
