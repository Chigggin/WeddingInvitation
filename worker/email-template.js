export function itineraryMessage(guestName, guestNames) {
  const party = guestNames && guestNames.length
    ? "\n👥 *Your Party:* " + guestNames.join(", ")
    : "";
  return `💒 *Daniel & Michelle's Wedding*
━━━━━━━━━━━━━━━━━━

Dear ${guestName}${guestNames && guestNames.length ? " & friends" : ""},${party}

Thank you for joining us on our special day! Here's the itinerary so you know exactly when to laugh, cry, and eat. 🥲

✨ *Itinerary — Saturday, 29 May 2027*

🕤 *9:30 AM* — Guests Arrive
Find your seat before the aunties chope them all with tissue packets

⛪ *10:00 AM* — Church Ceremony
Tissues provided. Ugly crying is not only expected, it is encouraged

📸 *11:00 AM* — Photo Session
Mandatory group photo. No hiding behind pillars. Uncle Roger, we see you

🍽️ *12:00 PM* — Lunch Banquet
8-course dinner disguised as lunch. Pace yourself — the chilli crab is course 5

🥂 *1:30 PM* — Yam Seng & Toasts
Volume matters. The louder you yam seng, the more huat for the couple

🎂 *2:30 PM* — Cake Cutting & Dessert
The only time it is acceptable to smash cake on someone's face in church clothes

🎁 *3:30 PM* — Send Off & Door Gifts
Collect your ang bao — wait no, the other way around. Collect your door gift!

━━━━━━━━━━━━━━━━━━

📍 *Church Of St. Vincent de Paul*
301 Yio Chu Kang Rd, Singapore 805910

We cannot wait to celebrate with you!
With love, Daniel & Michelle 💛`;
}
