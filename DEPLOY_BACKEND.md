This guide shows two ways to deploy the backend so the frontend is also served from the same origin.

1) Quick — Render (recommended)

- Push your repo to GitHub on `main`.
- In Render create a new **Web Service** and connect the repo. Use the repository root (render.yaml present).
- Build command (render.yaml already uses):

```bash
npm install --prefix frontend && npm run build --prefix frontend && cd backend && npm install
```

- Start command:

```bash
cd backend && npm start
```

- In Render dashboard add secrets: `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, `REDIS_URL`.
- Trigger deploy; check `https://<your-service>/api/health`.

2) Docker (build image and run anywhere)

- Build locally:

```bash
docker compose build
docker compose up -d
```

- Provide environment variables via `.env` or in your host provider.

3) CI: GitHub Actions

- The workflow `.github/workflows/build-and-push.yml` will:
  - Build frontend and backend
  - Build Docker image
  - Optionally push to Docker Hub if `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets are set
  - Optionally trigger Render deploy if `RENDER_SERVICE_ID` and `RENDER_API_KEY` are set

Set these repository secrets as needed in GitHub.

Post-deploy checklist
- Confirm `FRONTEND_URL` matches where frontend is served (if separate). If backend serves frontend, `FRONTEND_URL` should be backend origin.
- Check logs (Render or `docker logs`) for startup errors.
- Ensure socket connections use correct origin: `REACT_APP_SOCKET_URL` in frontend (should match backend origin).
