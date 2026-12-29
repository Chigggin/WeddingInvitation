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
      const { name, phone, pax } = await request.json();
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
      existing.push({
        name: sanitized,
        phone: sanitizedPhone,
        pax: guestCount,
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
  const auth = request.headers.get("Authorization");
  if (auth !== `Bearer ${env.SEND_SECRET}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...corsHeaders() }
    });
  }

  const rsvps = await env.RSVPS.get("all", { type: "json" }) || [];
  if (rsvps.length === 0) {
    return new Response(JSON.stringify({ error: "No RSVPs found" }), {
      status: 404,
      headers: { "Content-Type": "application/json", ...corsHeaders() }
    });
  }

  const links = rsvps
    .filter(g => g.phone)
    .map(g => {
      const num = g.phone.replace(/^\+/, "");
      const msg = encodeURIComponent(itineraryMessage(g.name));
      return {
        name: g.name,
        phone: g.phone,
        link: `https://wa.me/${num}?text=${msg}`
      };
    });

  return new Response(JSON.stringify({ count: links.length, links }), {
    headers: { "Content-Type": "application/json", ...corsHeaders() }
  });
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  };
}
