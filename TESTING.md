# Testing the FloodSafe API

Since the services are running via Docker Compose, you access them all through the Gateway on `localhost` (Port 80).

## 1. Health Check

**URL:** `http://localhost/health`

- **Expected Result:** `OK`

## 2. Location Service (Search)

**URL:** `http://localhost/api/location/search?q=San+Francisco`

- **Expected Result:** JSON object with latitude/longitude for San Francisco.
- **Microservice:** Routes to `location-service`.

## 3. Elevation Service (Point Data)

**URL:** `http://localhost/api/elevation/point?lat=37.7749&lng=-122.4194`

- **Expected Result:** JSON object containing elevation data (approx 12-15 meters).
- **Microservice:** Routes to `elevation-service` -> Open Elevation API.

## 4. Elevation Service (Tiles)

**URL:** `http://localhost/api/elevation/tiles/10/163/395.png`

- **Expected Result:** A downloaded PNG image (Terrain-RGB tile).
- **Microservice:** Routes to `elevation-service` -> AWS S3.
