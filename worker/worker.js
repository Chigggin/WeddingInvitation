import { itineraryMessage } from "./email-template.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    if (url.pathname === "/send-itinerary" && request.method === "GET") {
      return handleWhatsAppLinks(request, env);
    }

    if (request.method === "GET") {
      const rsvps = await env.RSVPS.get("all", { type: "json" });
      return new Response(JSON.stringify(rsvps || []), {
        headers: { "Content-Type": "application/json", ...corsHeaders() }
      });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders() });
    }

    try {
      const { name, phone, pax, guestNames } = await request.json();
      if (!name || typeof name !== "string" || name.trim().length === 0) {
        return new Response(JSON.stringify({ error: "Name required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders() }
        });
      }
      if (!phone || typeof phone !== "string" || !/^\+?\d{7,15}$/.test(phone.replace(/[\s\-()]/g, ""))) {
        return new Response(JSON.stringify({ error: "Valid phone number required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders() }
        });
      }

      const sanitized = name.trim().slice(0, 200);
      const sanitizedPhone = phone.replace(/[\s\-()]/g, "").slice(0, 20);
      const guestCount = Math.min(Math.max(parseInt(pax) || 1, 1), 20);

      const existing = await env.RSVPS.get("all", { type: "json" }) || [];
      const sanitizedGuests = Array.isArray(guestNames)
        ? guestNames.map(n => String(n).trim().slice(0, 200)).filter(Boolean)
        : [];

      existing.push({
        name: sanitized,
        phone: sanitizedPhone,
        pax: guestCount,
        guestNames: sanitizedGuests,
        timestamp: new Date().toISOString()
      });
      await env.RSVPS.put("all", JSON.stringify(existing));

      const totalPax = existing.reduce((sum, r) => sum + r.pax, 0);
      await env.RSVPS.put("total_pax", String(totalPax));

      return new Response(JSON.stringify({ ok: true, totalPax }), {
        headers: { "Content-Type": "application/json", ...corsHeaders() }
      });

    } catch (err) {
      return new Response(JSON.stringify({ error: "Server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders() }
      });
    }
  }
};

async function handleWhatsAppLinks(request, env) {
  const url = new URL(request.url);
  const auth = request.headers.get("Authorization") || url.searchParams.get("token");
  if (auth !== env.SEND_SECRET && auth !== `Bearer ${env.SEND_SECRET}`) {
    return new Response("Unauthorized", { status: 401, headers: corsHeaders() });
  }

  const rsvps = await env.RSVPS.get("all", { type: "json" }) || [];
  const guests = rsvps.filter(g => g.phone).map(g => {
    const num = g.phone.replace(/^\+/, "");
    const names = g.guestNames || [];
    return { name: g.name, phone: g.phone, num, guestNames: names, message: itineraryMessage(g.name, names) };
  });

  if (url.searchParams.get("format") === "html") {
    return new Response(sendPage(guests), {
      headers: { "Content-Type": "text/html;charset=utf-8", ...corsHeaders() }
    });
  }

  return new Response(JSON.stringify({ count: guests.length, guests }), {
    headers: { "Content-Type": "application/json", ...corsHeaders() }
  });
}

function sendPage(guests) {
  const rows = guests.map((g, i) => `
    <div class="card">
      <div class="guest-info">
        <strong>${esc(g.name)}</strong>
        <span class="phone">+${esc(g.num)}</span>
        ${g.guestNames.length ? '<div class="party">With: ' + g.guestNames.map(n => esc(n)).join(", ") + '</div>' : ''}
      </div>
      <div class="actions">
        <button onclick="copyMsg(${i})" id="copy-${i}">Copy Message</button>
        <a href="https://wa.me/${esc(g.num)}" target="_blank" rel="noopener">Open Chat</a>
      </div>
      <textarea id="msg-${i}" readonly>${esc(g.message)}</textarea>
    </div>`).join("");

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Send Itinerary</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,sans-serif;background:#fdf6ee;padding:24px 16px;max-width:600px;margin:0 auto}
h1{font-size:1.3rem;color:#3d3225;margin-bottom:4px;text-align:center}
.subtitle{text-align:center;color:#8b7355;font-size:.85rem;margin-bottom:24px}
.card{background:#fffdf9;border:1px solid #e0d5c7;border-radius:8px;padding:16px;margin-bottom:12px}
.guest-info{margin-bottom:10px}
.guest-info strong{color:#3d3225;font-size:1rem}
.phone{color:#8b7355;font-size:.85rem;margin-left:8px}
.party{color:#6b5d4f;font-size:.8rem;margin-top:4px;font-style:italic}
.actions{display:flex;gap:8px;margin-bottom:10px}
.actions button,.actions a{padding:8px 16px;border-radius:4px;font-size:.8rem;font-weight:500;cursor:pointer;text-decoration:none;text-align:center}
.actions button{background:#3d3225;color:#fff;border:none}
.actions button.done{background:#6b8f5e}
.actions a{background:#25d366;color:#fff}
textarea{width:100%;height:0;opacity:0;overflow:hidden;border:none;resize:none;transition:height .2s,opacity .2s}
textarea.show{height:120px;opacity:1;border:1px solid #e0d5c7;border-radius:4px;padding:8px;font-size:.75rem;margin-top:8px}
.count{text-align:center;color:#b0a28e;font-size:.75rem;margin-top:16px}
</style></head><body>
<h1>Wedding Itinerary Sender</h1>
<p class="subtitle">${guests.length} guest${guests.length === 1 ? "" : "s"} to message</p>
${rows}
<p class="count">Copy message → Open chat → Paste → Send</p>
<script>
function copyMsg(i){
  const ta=document.getElementById("msg-"+i);
  ta.classList.add("show");
  navigator.clipboard.writeText(ta.value).then(()=>{
    const btn=document.getElementById("copy-"+i);
    btn.textContent="Copied!";
    btn.classList.add("done");
    setTimeout(()=>{btn.textContent="Copy Message";btn.classList.remove("done")},2000);
  });
}
</script></body></html>`;
}

function esc(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  };
}
