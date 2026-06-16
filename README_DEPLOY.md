# WC26 Forecast Lab — Static Website

This is a free-hosting-ready static website for your FIFA World Cup 2026 prediction dashboard.

## What it includes

- `index.html` — homepage
- `assets/styles.css` — full visual design
- `assets/app.js` — interactive filters, cards, probability bars
- `data/predictions.json` — converted forecast data used by the website
- `data/wc2026_predictions_v2_state_of_art.csv` — original model output
- `README_DEPLOY.md` — deployment instructions

## Recommended free hosting: GitHub Pages

This is the best choice for your LinkedIn comment link because the site is static, free, and does not need a backend server.

### Steps

1. Create a new public GitHub repository, for example:
   `wc2026-forecast-dashboard`

2. Upload all files from this folder to the repository root:
   - `index.html`
   - `assets/`
   - `data/`
   - `README_DEPLOY.md`

3. Go to:
   `Settings → Pages`

4. Under **Build and deployment**, choose:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`

5. Save.

6. GitHub will give you a live website URL like:
   `https://YOUR_USERNAME.github.io/wc2026-forecast-dashboard/`

## Alternative free hosting: Netlify

1. Go to Netlify.
2. Drag and drop this whole folder.
3. Netlify will instantly create a live link.
4. Rename the site URL from site settings if desired.

## Important note

Static hosting is the right setup because it does not sleep like free backend servers. The site stays live as long as the hosting provider and your repository/account remain active. Free providers do not usually give a 100% uptime SLA, but GitHub Pages and Netlify are reliable enough for portfolio and LinkedIn sharing.

## Data note

This dashboard is generated from:
`wc2026_predictions_v2_state_of_art.csv`

Generated model version:
`wc2026-sota-v2.0`

Generated at:
`2026-06-16T16:29:28.682000+00:00`

This is a data science and forecasting project, not betting advice.
