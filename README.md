# FloodPath Microservices

A real-time flood risk analysis tool designed to visualize terrain elevation and identify flood-prone areas using interactive maps. This project uses a microservices architecture orchestrated by Docker Compose.

## 🚀 Features

- **Interactive Map**: Built with Leaflet.js and OpenStreetMap.
- **Microservices Architecture**:
  - **Client**: Static frontend served via Nginx.
  - **Gateway**: Nginx reverse proxy routing API requests.
  - **Location Service**: Geocoding API (Node.js).
  - **Elevation Service**: Terrain data provider (Node.js).
- **Real-Time Analysis**: Click anywhere on the map to get instant elevation data and flood risk assessment.
- **Custom Tile Layer**: Renders flood risk zones (orange/red) directly on the client canvas based on elevation thresholds.
- **Responsive UI**: Mobile-first design with a collapsible sidebar and floating status indicators using Tailwind CSS.

## 🛠 Tech Stack

- **Frontend**: HTML5, Tailwind CSS, Leaflet.js
- **Backend**: Node.js, Express
- **Infrastructure**: Docker, Docker Compose, Nginx (Gateway)
- **Data Sources**: OpenStreetMap, Open-Elevation API, Amazon Terrain Tiles

## 📦 Service Overview

| Service       | Port (Internal) | Port (External) | Description                                                                |
| :------------ | :-------------- | :-------------- | :------------------------------------------------------------------------- |
| **Gateway**   | 80              | 80 -> 80        | Entry point for all requests. Routes `/api/location` and `/api/elevation`. |
| **Client**    | 80              | 3000 -> 80      | Serves the frontend UI. Accessible at `http://localhost:3000`.             |
| **Location**  | 3001            | -               | Handles city/zip search via external geocoding APIs.                       |
| **Elevation** | 3002            | -               | Fetches point elevation and proxy terrain RGB tiles.                       |

## 🏁 Getting Started

### Prerequisites

- Docker
- Docker Compose

### Running the Project

1.  **Clone the repository:**

    ```bash
    git clone <repository-url>
    cd floodsafe-microservices
    ```

2.  **Start all services:**

    ```bash
    docker-compose up --build
    ```

3.  **Access the Application:**
    - Open your browser and go to: `http://localhost:3000`

### Usage

1.  **Search**: Enther a city name (e.g., "Miami") in the sidebar to fly to that location.
2.  **Analyze**: Click anywhere on the map to place a marker.
3.  **Adjust Threshold**: Use the slider to change the safe elevation height. Areas below this height will be highlighted in orange.
4.  **Mobile**: On small screens, the sidebar collapses automatically. A floating badge at the top shows the risk status of the selected point.

## 📂 Project Structure

```
floodsafe-microservices/
├── client/                 # Frontend static files (HTML, JS, CSS)
├── elevation-service/      # Node.js service for elevation data
├── location-service/       # Node.js service for geocoding
├── gateway/                # Nginx configuration for reverse proxy
├── docker-compose.yml      # Orchestration file
└── README.md
```

## ⚠️ Notes

- The project relies on public APIs (Open-Elevation, AWS Terrain Tiles). Rate limits on these public services may affect performance.
- Use the **Gateway** (port 80) for API calls in development if accessing services directly.

## 📄 License

This project is open-source
