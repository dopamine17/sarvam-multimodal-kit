// Server only. Keep keys and signed session URLs out of logs.
export async function managed(key, path, body, stream = false) {
  if (!key) throw Error("Missing API key");
  const r = await fetch("https://chat.sarvamclaw.sarvam.ai" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(75000),
    headers: {
      Authorization: "Bearer " + key,
      "X-Panja-Origin": "managed_agents",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Error("Managed Agents returned HTTP " + r.status);
  if (!stream) return r.json();
  let text = "";
  for (const line of (await r.text()).split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") continue;
    const event = JSON.parse(data);
    if (event.type === "text-delta") text += event.delta;
    if (event.type === "error") throw Error("Agent could not finish.");
  }
  if (!text.trim()) throw Error("No agent response.");
  return text.trim();
}

export async function summarize(key, agentId, records) {
  if (!agentId || !records || !Object.keys(records).length)
    throw Error("Agent and records required.");
  const { id } = await managed(key, "/v1/conversations", { agentId });
  if (!id) throw Error("No session.");
  return managed(
    key,
    "/v1/responses",
    {
      id,
      agentId,
      message: {
        id: crypto.randomUUID(),
        role: "user",
        parts: [{ type: "text", text: JSON.stringify(records) }],
      },
    },
    true,
  );
}

export function voiceConfig(env) {
  const {
    VOICE_ORG_ID: org_id,
    VOICE_WORKSPACE_ID: workspace_id,
    VOICE_APP_ID: app_id,
    VOICE_API_KEY: key,
  } = env;
  if (
    !key ||
    ![org_id, workspace_id, app_id].every((v) => v && /^[\w-]+$/.test(v))
  )
    return null;
  return { org_id, workspace_id, app_id };
}

export async function signCall(env) {
  const config = voiceConfig(env);
  if (!config) throw Error("Configure a committed Voice Agent first.");
  const { org_id, workspace_id, app_id } = config;
  const url =
    "https://apps.sarvam.ai/api/app-runtime/orgs/" +
    org_id +
    "/workspaces/" +
    workspace_id +
    "/apps/" +
    app_id +
    "/url?interaction_type=call";
  const r = await fetch(url, {
    headers: { "X-API-Key": env.VOICE_API_KEY },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error("Voice Agents returned HTTP " + r.status);
  const data = await r.json();
  if (!data.reference_id || !data.url?.startsWith("wss://"))
    throw Error("Invalid session.");
  return { url: data.url, reference_id: data.reference_id };
}
