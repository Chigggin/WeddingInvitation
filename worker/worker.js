const HF_REPO = "chigginrice/weddingrsvps";
const HF_FILE = "rsvps.txt";

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(request) });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders(request) });
    }

    try {
      const { name } = await request.json();
      if (!name || typeof name !== "string" || name.trim().length === 0) {
        return new Response(JSON.stringify({ error: "Name required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders(request) }
        });
      }

      const sanitized = name.trim().slice(0, 200);
      const token = env.HF_TOKEN;

      let existing = "";
      const getUrl = `https://huggingface.co/api/datasets/${HF_REPO}/raw/main/${HF_FILE}`;
      const getRes = await fetch(getUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (getRes.ok) {
        existing = await getRes.text();
      }

      const timestamp = new Date().toISOString();
      const updated = existing + `${sanitized} — ${timestamp}\n`;

      const blob = new Blob([updated], { type: "text/plain" });
      const form = new FormData();
      form.append("file", blob, HF_FILE);

      const uploadUrl = `https://huggingface.co/api/datasets/${HF_REPO}/upload/main/${HF_FILE}`;
      const putRes = await fetch(uploadUrl, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });

      if (!putRes.ok) {
        const err = await putRes.text();
        return new Response(JSON.stringify({ error: "Upload failed" }), {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders(request) }
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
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
