# Tiya Radio

**The World Is Playing. Tune In.**

Tiya Radio is a global internet radio discovery and live streaming Progressive Web App (PWA) built with React, TypeScript, Three.js / React Three Fiber, Tailwind CSS, and Cloudflare Pages Functions.

## Features

- **Interactive 3D Earth Globe**: GPU-instanced station markers with spatial clustering, smooth camera fly-to, drag/zoom/touch controls, auto-rotation, and automatic WebGL fallback.
- **Hybrid Radio Directory Architecture**: Powered by [Radio Browser](https://www.radio-browser.info/) as the primary directory with an isolated, optional [Radio Garden](https://radio.garden/) adapter.
- **Dedicated Audio Streaming Engine**: Persistent HTML5 + HLS (`hls.js`) player independent of React components, with Media Session API integration, keyboard shortcuts (`Space`, `M`, `ArrowUp`, `ArrowDown`, `Escape`), mixed-content detection, and automatic retry.
- **Full Discovery & Filtering**: Search by name, city, country, language, or genre; sort by votes, name, bitrate, or recent check; browse Country and Genre directories; and discover random stations with **Surprise Me**.
- **Local-First Personalization**: Favourites (with JSON export/import), Recently Played history, and user preferences stored in IndexedDB with zero login required.
- **Multi-Language Support**: English, Hindi (`hi`), Assamese (`as`), Bengali (`bn`), Spanish (`es`), French (`fr`), and Arabic (`ar` with RTL layout).
- **Cloudflare Pages Ready**: Built-in Pages Functions in `functions/` with edge caching, input validation, and security headers.

## Local Development

```bash
npm install
npm run dev
```

### Other Commands

```bash
npm run typecheck     # TypeScript strict check (app + node + functions)
npm run lint          # ESLint
npm run test          # Vitest unit & integration tests
npm run build         # Production build to dist/
npm run preview       # Preview production build
npm run pages:dev     # Run with Cloudflare Pages Functions locally via Wrangler
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Radio Providers](docs/PROVIDERS.md)
- [Deployment Guide (GitHub + Cloudflare Pages)](docs/DEPLOYMENT.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

## Third-Party Data & Attribution

Station directory metadata is provided by the open-source [Radio Browser](https://www.radio-browser.info/) community project. Live audio streams are served directly from each broadcaster's original server.
