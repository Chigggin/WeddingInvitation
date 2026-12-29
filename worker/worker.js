export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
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
      const { name, email, pax } = await request.json();
      if (!name || typeof name !== "string" || name.trim().length === 0) {
        return new Response(JSON.stringify({ error: "Name required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders() }
        });
      }
      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return new Response(JSON.stringify({ error: "Valid email required" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders() }
        });
      }

      const sanitized = name.trim().slice(0, 200);
      const sanitizedEmail = email.trim().toLowerCase().slice(0, 320);
      const guestCount = Math.min(Math.max(parseInt(pax) || 1, 1), 20);

      const existing = await env.RSVPS.get("all", { type: "json" }) || [];
      existing.push({
        name: sanitized,
        email: sanitizedEmail,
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

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}
