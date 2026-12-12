# Deployment Guide (GitHub + Cloudflare Pages)

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Tiya Radio"
git branch -M main
git remote add origin https://github.com/<your-username>/tiya-radio.git
git push -u origin main
```

## 2. Deploy on Cloudflare Pages

1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) and go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your `tiya-radio` GitHub repository.
3. Configure the build settings:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. No mandatory secret environment variables are required. Optional variables are documented in `.env.example` and `wrangler.toml`.
5. Click **Save and Deploy**. Cloudflare Pages will automatically build `dist/` and deploy the `functions/` directory as Pages Functions.
