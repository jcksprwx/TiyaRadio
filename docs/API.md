# Tiya Radio API Reference

All endpoints are served by Cloudflare Pages Functions under `/api/*` and return a consistent JSON envelope:

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 30,
    "total": 0,
    "provider": "radio-browser"
  }
}
```

## Endpoints

- `GET /api/health` — Service health check.
- `GET /api/providers/status` — Availability and latency of upstream radio providers.
- `GET /api/radio/search` — Search stations (`q`, `country`, `countryCode`, `city`, `language`, `genre`, `codec`, `minBitrate`, `hasLogo`, `onlineOnly`, `sort`, `page`, `limit`).
- `GET /api/radio/stations` — Fetch popular or geolocated stations (`geo=true`, `limit`), or a single station (`id`).
- `GET /api/radio/countries` — Country directory with station counts (cached 6h).
- `GET /api/radio/genres` — Popular genre tags with station counts (cached 6h).
- `GET /api/radio/places` — Optional Radio Garden places list (gracefully returns `[]` if unavailable).
- `GET /api/radio/random` — Returns a random verified station.
- `GET /api/radio/health?id=<stationId>` — Returns provider-reported health metadata for a station ID.
