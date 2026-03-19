const express = require("express");
const cors = require("cors"); // Import cors
const fetch = require("node-fetch");
const app = express();
app.use(cors()); // Enable CORS for all routes
const PORT = process.env.PORT || 3002;

// Verified Point Elevation (SRTM)
app.get("/point", async (req, res) => {
  const { lat, lng } = req.query;
  if (!lat || !lng) return res.status(400).json({ error: "Coords required" });
  try {
    const response = await fetch(
      `https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lng}`
    );
    const data = await response.json();

    // Normalize logic: return simple { elevation }
    if (data && data.results && data.results.length > 0) {
      res.json({
        elevation: data.results[0].elevation,
        lat: data.results[0].latitude,
        lng: data.results[0].longitude,
      });
    } else {
      res.status(404).json({ error: "Elevation not found" });
    }
  } catch (error) {
    console.error("Elevation error:", error);
    res.status(500).json({ error: "Elevation API failure" });
  }
});

// Terrain-RGB Tile Proxy (AWS Terrarium)
app.get("/tiles/:z/:x/:y.png", async (req, res) => {
  const { z, x, y } = req.params;
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  try {
    const response = await fetch(url);
    const buffer = await response.buffer();
    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "public, max-age=86400"); // 1 day cache
    res.send(buffer);
  } catch (error) {
    console.error("Tile proxy error:", error);
    res.status(500).send("Tile fetch error");
  }
});

app.listen(PORT, () =>
  console.log(`Elevation service running on port ${PORT}`)
);
