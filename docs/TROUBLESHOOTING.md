# Troubleshooting

## An HTTP radio station won't play on HTTPS
Modern browsers block mixed content (`http://` audio streams loaded on an `https://` site). Tiya Radio detects this and explains why the stream is blocked rather than proxying third-party broadcasts.

## Local `wrangler pages dev`
To test Cloudflare Pages Functions locally:
```bash
npm run build
npm run pages:dev
```

## 3D Globe shows 2D fallback
If WebGL is disabled or hardware acceleration is off in your browser, Tiya Radio automatically switches to the WebGL fallback view so you can continue browsing via Search, Countries, and Genres.
