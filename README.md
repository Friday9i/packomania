# Packomania (prototype)

Modern redesign of [packomania.com](https://www.packomania.com/) with home catalogue, CCI results explorer, demo auth, and `.pck` submission MVP.

## Develop

```bash
npm install
npm run dev
```

## Build / preview

```bash
npm run build
npm run preview
```

## Demo login

- Visitor — browse only
- User — `user@demo` / `demo`
- Manager (Eckard) — `eckard@demo` / `demo`

## Deploy (Cloudflare Pages)

SPA routing uses `dist/404.html` (copy of `index.html`) plus `wrangler.toml`
`assets.not_found_handling = "single-page-application"`.  
Do **not** use `/* /index.html 200` in `_redirects` — Cloudflare rejects it as an infinite loop (error 100324).

```bash
npm run build
npx wrangler pages deploy dist --project-name packomania
```
