// Content Studio audio localization. Single speaker, preset voice only.
async function job(key, path, body) {
  if (!key) throw Error("Missing key.");
  const res = await fetch("https://api.sarvam.ai/dubbing/jobs" + path, {
    headers: {
      "api-subscription-key": key,
      "content-type": "application/json",
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error("Dubbing returned HTTP " + res.status);
  return (await res.json()).data;
}
export async function dub(key, wav, source, target) {
  const { upload_url, job_id } = await job(key, "", {
    src_lang: source,
    target_langs: [target],
    voice_cloning: false,
    num_speakers: 1,
    voice_id: "ishita",
    editor_flow: false,
    export_options: ["audio", "srt"],
  });
  if (!upload_url?.startsWith("https://") || !job_id)
    throw Error("Invalid upload target.");
  const r = await fetch(upload_url, {
    method: "PUT",
    redirect: "error",
    body: wav,
    headers: { "Content-Type": "audio/wav", "x-ms-blob-type": "BlockBlob" },
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) throw Error("Audio upload failed.");
  await job(key, "/" + encodeURIComponent(job_id) + "/start", {});
  return job_id;
}
export async function exportsFor(key, id) {
  const path = "/" + encodeURIComponent(id);
  const live = await job(key, path + "/live-status");
  const status = live.status || live.job_status;
  if (!["completed", "partial_failure"].includes(status)) return { status };
  const { exports = [] } = await job(key, path + "/export-status");
  return {
    status,
    files: exports
      .filter(
        (e) =>
          !e.is_stale &&
          e.status === "completed" &&
          e.download_url?.startsWith("https://"),
      )
      .map((e) => ({ format: e.export_type, url: e.download_url })),
  };
}
