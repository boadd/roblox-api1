const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Roblox lookup proxy is running" });
});

app.get("/api/lookup", async (req, res) => {
  const username = (req.query.username || "").trim();
  if (!username) {
    return res.status(400).json({ error: "اكتب اسم المستخدم أولاً." });
  }

  try {
    const userLookupRes = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0"
      },
      body: JSON.stringify({
        usernames: [username],
        excludeBannedUsers: false
      })
    });

    const userLookup = await userLookupRes.json();
    if (!userLookup?.data?.length) {
      return res.status(404).json({ error: "لم يتم العثور على هذا اليوزر." });
    }

    const userId = userLookup.data[0].id;

    const [detailsRes, thumbRes, presenceRes] = await Promise.all([
      fetch(`https://users.roblox.com/v1/users/${userId}`, {
        headers: { "User-Agent": "Mozilla/5.0" }
      }),
      fetch(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`,
        { headers: { "User-Agent": "Mozilla/5.0" } }
      ),
      fetch("https://presence.roblox.com/v1/presence/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0"
        },
        body: JSON.stringify({ userIds: [userId] })
      })
    ]);

    const details = await detailsRes.json();
    const thumb = await thumbRes.json();
    const presenceData = await presenceRes.json();

    return res.json({
      details,
      avatarUrl: thumb?.data?.[0]?.imageUrl || "",
      presence: presenceData?.userPresences?.[0] || {}
    });
  } catch (err) {
    return res.status(500).json({ error: "حدث خطأ أثناء الاتصال بواجهة Roblox." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});