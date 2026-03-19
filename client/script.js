// --- Configuration ---
const API_BASE = "http://localhost:80"; // Gateway address
let currentThreshold = 15; // meters
let isMetric = true;
let currentMarker = null;
let floodLayer = null; // Store the overlay layer

// --- Initialize Map ---
// Switched to Standard OpenStreetMap (Color)
// Centered on Zip Code 97015 (approx. Lat: 45.4325, Lng: -122.5312)
const map = L.map("map").setView([45.4325, -122.5312], 13);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
}).addTo(map);

// --- 0. Custom Flood Overlay Layer ---
// This class fetches Terrain-RGB tiles and renders red pixels clientside
const FloodLayer = L.GridLayer.extend({
  createTile: function (coords, done) {
    const tile = L.DomUtil.create("canvas", "leaflet-tile");
    const size = this.getTileSize();
    tile.width = size.x;
    tile.height = size.y;
    const ctx = tile.getContext("2d");

    const img = new Image();
    // Fetch from our local Gateway proxy
    img.src = `${API_BASE}/api/elevation/tiles/${coords.z}/${coords.x}/${coords.y}.png`;
    img.crossOrigin = "Anonymous";

    img.onload = function () {
      // 1. Draw original tile to canvas
      ctx.drawImage(img, 0, 0);

      try {
        // 2. Get pixel data
        const imageData = ctx.getImageData(0, 0, size.x, size.y);
        const data = imageData.data;

        // 3. Process every pixel
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Decode Mapzen Terrarium: (R * 256 + G + B / 256) - 32768
          const elevation = r * 256 + g + b / 256 - 32768;

          if (elevation < currentThreshold) {
            // Under threshold: Paint Darker Orange
            // Using tailwind-like orange-600: rgb(234, 88, 12)
            data[i] = 234; // R
            data[i + 1] = 88; // G
            data[i + 2] = 12; // B
            data[i + 3] = 180; // Alpha (increased visibility)
          } else {
            // Above threshold: Transparent
            data[i + 3] = 0;
          }
        }

        // 4. Put modified pixels back
        ctx.putImageData(imageData, 0, 0);
        done(null, tile);
      } catch (e) {
        // If CORS errors occur, the canvas gets tainted
        console.error("Canvas Tainted - Check CORS headers", e);
        done(e, tile);
      }
    };

    img.onerror = function (error) {
      done(error, tile);
    };

    return tile;
  },
});

// Initialize and add the layer
floodLayer = new FloodLayer({ opacity: 0.6, zIndex: 10 }).addTo(map);

// --- DOM Elements ---
const coordDisplay = document.getElementById("coord-display");
const zipInput = document.getElementById("zip-input");
const searchBtn = document.getElementById("zip-search-btn");
const searchStatus = document.getElementById("search-status");
const thresholdSlider = document.getElementById("threshold-slider");
const thresholdVal = document.getElementById("threshold-val");
const thresholdUnit = document.getElementById("threshold-unit");
const thresholdHint = document.getElementById("threshold-hint");
const legendVal = document.getElementById("legend-val");
const legendUnit = document.getElementById("legend-unit");
const btnMetric = document.getElementById("btn-metric");
const btnImperial = document.getElementById("btn-imperial");
const elevationDisplay = document.getElementById("elevation-display");
const elevationLoading = document.getElementById("elevation-loading");
const sidebarCoord = document.getElementById("sidebar-coord");
const statusDot = document.getElementById("status-dot");
const statusText = document.getElementById("status-text");

// NEW: Mini Status Elements
const miniStatus = document.getElementById("mini-status");
const miniStatusDot = document.getElementById("mini-status-dot");
const miniStatusText = document.getElementById("mini-status-text");

// --- Helper Functions ---
function updateStatus(type, message) {
  // 1. Update Sidebar Elements (Standard)
  statusText.innerText = message;
  statusDot.className = `w-3 h-3 rounded-full ${
    type === "safe"
      ? "bg-emerald-500"
      : type === "risk"
      ? "bg-orange-600"
      : "bg-slate-500"
  }`;
  document.getElementById(
    "status-card"
  ).className = `p-3 rounded-xl border flex gap-3 items-center ${
    type === "safe"
      ? "border-emerald-500/30 bg-emerald-500/10"
      : type === "risk"
      ? "border-orange-600/30 bg-orange-600/10"
      : "border-slate-700 bg-slate-700/50"
  }`;

  // 2. Update Mini Status (Mobile Toast)
  if (miniStatus) {
    miniStatus.classList.remove("hidden");
    miniStatusText.innerText = message;

    // Reset base style
    let baseClasses =
      "absolute top-24 left-1/2 transform -translate-x-1/2 z-[1400] px-4 py-3 rounded-full shadow-2xl backdrop-blur-md transition-all duration-300 md:hidden flex items-center gap-3 border max-w-[90%] whitespace-nowrap";

    if (type === "neutral") {
      miniStatus.className = `${baseClasses} border-slate-600 bg-slate-800/90`;
      miniStatusDot.className =
        "w-2 h-2 rounded-full bg-slate-400 animate-pulse";
    } else if (type === "safe") {
      miniStatus.className = `${baseClasses} border-emerald-500/50 bg-emerald-900/90`;
      miniStatusDot.className =
        "w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]";
    } else if (type === "risk") {
      miniStatus.className = `${baseClasses} border-orange-500/50 bg-orange-900/90`;
      miniStatusDot.className =
        "w-3 h-3 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]";
    }
  }
}

function updateUnits() {
  const displayVal = isMetric
    ? currentThreshold
    : Math.round(currentThreshold * 3.28084);
  const unit = isMetric ? "m" : "ft";
  thresholdVal.innerText = displayVal;
  thresholdUnit.innerText = unit;
  thresholdHint.innerText = `${displayVal}${unit}`;
  legendVal.innerText = displayVal;
  legendUnit.innerText = unit;

  // Toggle button styles
  if (isMetric) {
    btnMetric.className =
      "px-3 py-1 text-[10px] font-bold rounded-md bg-slate-600/80 text-white transition-all";
    btnImperial.className =
      "px-3 py-1 text-[10px] font-bold rounded-md text-slate-400 hover:text-white transition-all";
  } else {
    btnImperial.className =
      "px-3 py-1 text-[10px] font-bold rounded-md bg-slate-600/80 text-white transition-all";
    btnMetric.className =
      "px-3 py-1 text-[10px] font-bold rounded-md text-slate-400 hover:text-white transition-all";
  }
}

// --- Event Listeners ---

// 1. Search Location
searchBtn.addEventListener("click", async () => {
  const query = zipInput.value;
  if (!query) return;

  searchBtn.disabled = true;
  searchStatus.classList.remove("hidden");
  searchStatus.innerText = "Searching...";
  searchStatus.className = "text-[10px] mt-2 font-bold text-yellow-400";

  try {
    const res = await fetch(`${API_BASE}/api/location/search?q=${query}`);
    const data = await res.json();

    if (data.lat && data.lng) {
      const lat = parseFloat(data.lat);
      const lng = parseFloat(data.lng);

      map.setView([lat, lng], 13);
      searchStatus.innerText = "Found!";
      searchStatus.className = "text-[10px] mt-2 font-bold text-emerald-400";

      // Auto-trigger analysis at center
      analyzePoint(lat, lng);
    } else {
      searchStatus.innerText = "Location not found.";
      searchStatus.className = "text-[10px] mt-2 font-bold text-red-400";
    }
  } catch (error) {
    console.error(error);
    searchStatus.innerText = "Service Error.";
    searchStatus.className = "text-[10px] mt-2 font-bold text-red-400";
  } finally {
    searchBtn.disabled = false;
    setTimeout(() => searchStatus.classList.add("hidden"), 3000);
  }
});

zipInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchBtn.click();
});

// 2. Threshold Slider
thresholdSlider.addEventListener("input", (e) => {
  currentThreshold = parseInt(e.target.value);
  updateUnits();

  // Force redraw of the flood layer to apply new threshold
  if (floodLayer) {
    floodLayer.redraw();
  }

  // In a full implementation, this calls Tile Layer update to re-render red zones
  // For now, it just updates UI analysis if a point is selected
  if (currentMarker) refreshAnalysis();
});

// 3. Unit Toggles
btnMetric.addEventListener("click", () => {
  isMetric = true;
  updateUnits();
});
btnImperial.addEventListener("click", () => {
  isMetric = false;
  updateUnits();
});

// 4. Map Click & Analysis
map.on("click", (e) => {
  analyzePoint(e.latlng.lat, e.latlng.lng);

  // CHANGED: Force collapse sidebar on map click (Mobile only)
  if (window.innerWidth < 768) {
    const sidebar = document.getElementById("sidebar");
    // Force the hidden class to be applied
    sidebar.classList.add("-translate-x-[120%]");
  }
});

async function analyzePoint(lat, lng) {
  // Update Marker
  if (currentMarker) map.removeLayer(currentMarker);
  currentMarker = L.marker([lat, lng]).addTo(map);

  // Update UI Loading state
  elevationDisplay.classList.add("hidden");
  elevationLoading.classList.remove("hidden");

  // Sync BOTH coordinate displays with the selected point
  const coordText = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  sidebarCoord.innerText = coordText;
  coordDisplay.innerText = coordText; // <-- Update the header display here

  updateStatus("neutral", "Analyzing elevation data...");

  try {
    // Fetch Elevation from Microservice
    const res = await fetch(
      `${API_BASE}/api/elevation/point?lat=${lat}&lng=${lng}`
    );
    const data = await res.json();

    let elevation = data.elevation; // Always in meters from API

    // Update UI
    elevationLoading.classList.add("hidden");
    elevationDisplay.classList.remove("hidden");

    // Save elevation on DOM element for refresh reference
    elevationDisplay.dataset.meters = elevation;
    refreshAnalysis();
  } catch (error) {
    console.error(error);
    elevationLoading.classList.add("hidden");
    elevationDisplay.classList.remove("hidden");
    elevationDisplay.innerText = "Error";
    updateStatus("neutral", "Failed to fetch data.");
  }
}

function refreshAnalysis() {
  const elevation = parseFloat(elevationDisplay.dataset.meters);
  if (isNaN(elevation)) return;

  // Display correct unit
  if (isMetric) {
    elevationDisplay.innerText = `${Math.round(elevation)} m`;
  } else {
    elevationDisplay.innerText = `${Math.round(elevation * 3.28084)} ft`;
  }

  // Risk Assessment
  if (elevation < currentThreshold) {
    updateStatus(
      "risk",
      `High Flood Risk (Below ${
        isMetric
          ? currentThreshold + "m"
          : Math.round(currentThreshold * 3.28) + "ft"
      })`
    );
  } else {
    updateStatus("safe", "Elevation Above Flood Threshold");
  }
}

// 5. Coord Display
// REMOVED: map.on("move") listener was causing the top-right display
// to show Map Center instead of the Selected Point.

// 6. Mobile Sidebar Toggle
document.getElementById("sidebar-toggle").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.toggle("-translate-x-[120%]");
});

// 7. My Location
document.getElementById("locate-btn").addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      map.setView([latitude, longitude], 13);
      analyzePoint(latitude, longitude);
    });
  } else {
    alert("Geolocation is not supported by this browser.");
  }
});

// Initial Setup
updateUnits();
