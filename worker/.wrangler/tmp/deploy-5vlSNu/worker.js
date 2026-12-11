var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var HF_REPO = "chigginrice/weddingrsvps";
var HF_FILE = "rsvps.txt";
var worker_default = {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(request) });
    }
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders(request) });
    }
    try {
      const { name, pax } = await request.json();
      if (!name || typeof name !== "string" || name.trim().length === 0) {
        return new Response(JSON.stringify({ error: "Name required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders(request) }
        });
      }
      const sanitized = name.trim().slice(0, 200);
      const guestCount = Math.min(Math.max(parseInt(pax) || 1, 1), 20);
      const token = env.HF_TOKEN;
      let existing = "";
      const getUrl = `https://huggingface.co/datasets/${HF_REPO}/resolve/main/${HF_FILE}`;
      const getRes = await fetch(getUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Cache-Control": "no-cache"
        }
      });
      const getStatus = getRes.status;
      if (getRes.ok) {
        existing = await getRes.text();
      }
      const timestamp = (/* @__PURE__ */ new Date()).toISOString();
      const updated = (existing ? existing.trimEnd() + "\n" : "") + `${sanitized} \u2014 Pax: ${guestCount} \u2014 ${timestamp}
`;
      const commitUrl = `https://huggingface.co/api/datasets/${HF_REPO}/commit/main`;
      const putRes = await fetch(commitUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          summary: `RSVP: ${sanitized}`,
          files: [{
            path: HF_FILE,
            content: updated,
            encoding: "utf-8"
          }]
        })
      });
      if (!putRes.ok) {
        const errBody = await putRes.text();
        return new Response(JSON.stringify({ error: "Upload failed", status: putRes.status, detail: errBody }), {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders(request) }
        });
      }
      return new Response(JSON.stringify({ ok: true, debug: { getStatus, existingLength: existing.length, updatedLength: updated.length } }), {
        headers: { "Content-Type": "application/json", ...corsHeaders(request) }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "Server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders(request) }
      });
    }
  }
};
function corsHeaders(request) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}
__name(corsHeaders, "corsHeaders");
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
