# Website

This Vite/React website is self-contained. It reads synthetic academic project data from:

- `public/data/events.csv`
- `public/data/cells.csv`

Run locally:

```powershell
npm install
npm run dev
```

For Vercel, set this folder (`website`) as the Root Directory. Use `npm run build` and publish `dist`. No API URL or environment variable is needed.

The site is an academic prototype only. It does not provide real-time crime, banking, ATM, or law-enforcement data.
