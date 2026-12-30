# Packman (prototype)

UI brand: **Packman**. Repo / Pages project name remains `packomania`.

Home catalogue, CCI results explorer, demo auth, and packing submission MVP (`.txt`, legacy `.pck` also accepted).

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
- Manager — `manager@demo` / `demo`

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

## CCI downloads

The packing (`cciN.txt`), archive (`cci_packings.7z`) and table (`cci_table.txt`) downloads are built in the browser from the current
catalogue. Historical coordinates are a snapshot in `public/cci-packings`, made by
`scripts/build-cci-packings.mjs` from https://www.packomania.com/cci/txt/cci_coords.tar.gz.
Accepted uploads keep their packing text in IndexedDB (`packomania.demo.packings`).
