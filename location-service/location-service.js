const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch"); // Standard require for v2
const app = express();
app.use(cors());
const PORT = process.env.PORT || 3001;

app.get("/search", async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: "Query required" });

  try {
    const query = encodeURIComponent(q + ", USA");
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`,
      {
        headers: { "User-Agent": "FloodPath/1.0" },
      }
    );
    const data = await response.json();

    // Normalize logic: return clean { lat, lng, name }
    if (data && data.length > 0) {
      res.json({
        lat: data[0].lat,
        lng: data[0].lon, // Rename 'lon' to 'lng' for consistency
        name: data[0].display_name,
      });
    } else {
      res.status(404).json({ error: "No location found" });
    }
  } catch (error) {
    res.status(500).json({ error: "Geocoding failure" });
  }
});

app.listen(PORT, () => console.log(`Location service on ${PORT}`));
