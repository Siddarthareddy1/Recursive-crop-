# Recursive Analytics for Sustainable Crop Yield Projections

## Project Description
A full-stack web application designed to assess climate resilience in staple crops using historical data and recursive projection models.

[![Haskell](https://img.shields.io/badge/Haskell-5e5086?style=for-the-badge&logo=haskell&logoColor=white)](#)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](#)
[![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](#)

## How to Run Locally

### Frontend
1. Open the `/frontend` directory.
2. Open `index.html` in your web browser, or use a local server like `npx serve frontend`.

### Backend
1. Ensure GHC and Stack are installed.
2. Navigate to the `/backend` directory.
3. Run `stack build` to build the application.
4. Run `stack run` to start the backend server.
5. Backend runs at `http://localhost:8080` (CORS enabled for frontend access).

## How to Deploy to Vercel
1. Push the code to a GitHub repository.
2. Go to [Vercel](https://vercel.com/) and create a new project.
3. Import the GitHub repository.
4. Set the Framework Preset to `Other`.
5. The `vercel.json` file handles routing the root to the `/frontend` folder.
6. Add `VERCEL_TOKEN` to your GitHub secrets for GitHub Actions CI/CD to work automatically.

## How to Deploy Haskell Backend to Fly.io
1. Install `flyctl` and login (`fly auth login`).
2. Run `fly launch` in the `/backend` directory.
3. Answer the prompts (skip setting up a database).
4. Create a `Dockerfile` for the Haskell backend (use `haskell:9.4` footprint or multi-stage build).
5. Run `fly deploy` to deploy the backend.
6. Note down the deployed URL and update the BASE_URL in `frontend/app.js`.

## Environment Variables Needed
Backend requires no external environment variables for default run.
GitHub Actions CI/CD uses:
- `VERCEL_TOKEN` (Store in GitHub Settings > Secrets)

## Screenshots
_Placeholder for project views._

## License
MIT
