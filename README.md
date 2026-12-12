<div align="center">
  <img src="public/logo.png" alt="Tiya Radio Logo" width="140" />
  <h1>Tiya Radio</h1>
  <p><strong>The World Is Playing. Tune In.</strong></p>
  <p>
    A fast, modern global internet radio discovery &amp; live streaming Progressive Web App (PWA) built with React, TypeScript, Tailwind CSS, and Cloudflare Pages Functions.
  </p>

  <p>
    <a href="https://tiyaradio.pages.dev">
      <img src="https://img.shields.io/badge/Live%20Demo-tiyaradio.pages.dev-22d3ee?style=for-the-badge&logo=cloudflarepages&logoColor=white" alt="Live Demo" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge" alt="MIT License" />
    </a>
    <img src="https://img.shields.io/badge/React-18-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/PWA-Installable-10b981?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
  </p>
</div>

---

## Highlights

- **Global Radio Discovery** — Search and browse tens of thousands of live stations by country, city/region, language, codec, bitrate, or genre, plus 1-click **Surprise Me** discovery.
- **Multi-Provider Architecture** — Powered by [Radio Browser](https://www.radio-browser.info/) as the primary directory, enriched with official [Akashvani (All India Radio)](https://akashvani.gov.in/radio/live.php) streams, [OnlineRadioFM.in](https://onlineradiofm.in/), and an isolated optional [Radio Garden](https://radio.garden/) adapter.
- **Dedicated Audio Engine** — Persistent HTML5 + HLS (`hls.js`) playback across routes, Media Session API controls, live audio visualizer, keyboard shortcuts (`Space`, `M`, `ArrowUp`, `ArrowDown`, `Escape`), mixed-content detection, and 1-click HTTPS alternative suggestions.
- **Themes & Animated Dark/Light Mode** — 4 curated color palettes (**Cyan**, **Emerald**, **Sunset**, **Indigo**) with an animated Sun/Moon mode switcher.
- **Local-First Personalization** — Favourites (with JSON export/import), Recently Played history, station health checks, and preferences stored locally in IndexedDB with zero login required.
- **7 Interface Languages** — English (`en`), Hindi (`hi`), Assamese (`as`), Bengali (`bn`), Spanish (`es`), French (`fr`), and Arabic (`ar` with RTL layout).
- **Installable PWA** — Offline application shell, cached favourites & history, and automatic service worker updates.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript (strict), Vite, Tailwind CSS v4, Framer Motion, Lucide Icons |
| **State & Data** | Zustand, TanStack Query, React Router, IndexedDB (`idb`) |
| **Audio** | HTML5 Audio API, `hls.js`, Media Session API |
| **i18n** | `i18next`, `react-i18next` |
| **Backend / Edge** | Cloudflare Pages Functions (`functions/`), Edge Cache API |
| **Quality & CI** | Vitest, React Testing Library, Playwright, ESLint, GitHub Actions |

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/jcksprwx/TiyaRadio.git
cd TiyaRadio

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` |
| `npm run typecheck` | Run TypeScript checks across app, node, and Pages Functions |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit & integration tests |
| `npm run build` | Build production bundle and PWA service worker into `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run pages:dev` | Run `dist/` with Cloudflare Pages Functions via Wrangler |

---

## Cloudflare Pages Deployment

Tiya Radio is pre-configured for **GitHub → Cloudflare Pages** automatic deployments:

- **Production branch:** `main`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Functions directory:** `functions/` (automatically detected and deployed)
- **Environment variables:** None required (optional variables are documented in [`.env.example`](.env.example) and [`wrangler.toml`](wrangler.toml))

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Cloudflare Pages API Reference](docs/API.md)
- [Radio Providers](docs/PROVIDERS.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

---

## License & Third-Party Attribution

- **Source Code:** Licensed under the [MIT License](LICENSE).
- **Radio Directory Metadata:** Provided by the open-source [Radio Browser](https://www.radio-browser.info/) community project and linked public broadcasters. Live audio streams are served directly from each broadcaster's original server.
- **Country Flags:** Rendered via [FlagCDN](https://flagcdn.com/).
- **Icons:** [Lucide Icons](https://lucide.dev/) (ISC License).
