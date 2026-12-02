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

This is a **Pages** app (not a Workers script). SPA fallback is `dist/404.html`
(copied from `index.html` in `npm run build`). Do **not** use
`/* /index.html 200` in `_redirects` — that triggers Cloudflare error 100324
when the project is treated as a Worker.

```bash
npm run build
npx wrangler pages deploy dist --project-name packomania
```

Or connect GitHub `Friday9i/packomania` in the Cloudflare dashboard as a **Pages** project
(Workers & Pages → Create → Pages → Connect to Git), build `npm run build`, output `dist`.

