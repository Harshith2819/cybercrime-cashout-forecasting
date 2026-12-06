# Vercel deployment

The project website is a static Vite application. It loads bundled synthetic project CSV data directly in the browser.

1. Push the project to GitHub.
2. In Vercel, select **Add New → Project** and import the repository.
3. Set **Root Directory** to `website`.
4. Confirm **Framework Preset: Vite**.
5. Use **Build Command: `npm run build`** and **Output Directory: `dist`**.
6. Select **Deploy**.

No database, FastAPI service, environment variable, or Render deployment is required.
