var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// email-template.js
function itineraryMessage(guestName) {
  return `\u{1F492} *Daniel & Michelle's Wedding*
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Dear ${guestName},

Thank you for joining us on our special day! Here's the itinerary so you know exactly when to laugh, cry, and eat. \u{1F972}

\u2728 *Itinerary \u2014 Saturday, 29 May 2027*

\u{1F564} *9:30 AM* \u2014 Guests Arrive
Find your seat before the aunties chope them all with tissue packets

\u26EA *10:00 AM* \u2014 Church Ceremony
Tissues provided. Ugly crying is not only expected, it is encouraged

\u{1F4F8} *11:00 AM* \u2014 Photo Session
Mandatory group photo. No hiding behind pillars. Uncle Roger, we see you

\u{1F37D}\uFE0F *12:00 PM* \u2014 Lunch Banquet
8-course dinner disguised as lunch. Pace yourself \u2014 the chilli crab is course 5

\u{1F942} *1:30 PM* \u2014 Yam Seng & Toasts
Volume matters. The louder you yam seng, the more huat for the couple

\u{1F382} *2:30 PM* \u2014 Cake Cutting & Dessert
The only time it is acceptable to smash cake on someone's face in church clothes

\u{1F381} *3:30 PM* \u2014 Send Off & Door Gifts
Collect your ang bao \u2014 wait no, the other way around. Collect your door gift!

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

\u{1F4CD} *Church Of St. Vincent de Paul*
301 Yio Chu Kang Rd, Singapore 805910

We cannot wait to celebrate with you!
With love, Daniel & Michelle \u{1F49B}`;
}
__name(itineraryMessage, "itineraryMessage");

// worker.js
var worker_default = {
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
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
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
  const links = rsvps.filter((g) => g.phone).map((g) => {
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
__name(handleWhatsAppLinks, "handleWhatsAppLinks");
function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  };
}
__name(corsHeaders, "corsHeaders");
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
