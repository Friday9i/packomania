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

`public/_redirects` provides SPA fallback. After `npm run build`:

```bash
npx wrangler pages deploy dist --project-name packomania
```
