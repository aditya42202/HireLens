# Deployment Guide

## 1. Prepare MongoDB and Redis

Create a MongoDB Atlas database and copy its connection string. Use a hosted Redis provider such as Upstash or Redis Cloud; `redis://localhost:6379` is only suitable for local development.

## 2. Deploy the backend on Render

1. Open https://render.com and create a **New > Web Service** from this GitHub repository.
2. Set **Root Directory** to `backend`.
3. Use `npm install` as the **Build Command** and `npm start` as the **Start Command**.
4. Add these environment variables in Render:

```text
NODE_ENV=production
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_production_secret
JWT_REFRESH_SECRET=your_production_refresh_secret
JWT_EXPIRE=30m
JWT_REFRESH_EXPIRE=30d
FRONTEND_URL=https://hire-lens-pi-lime.vercel.app
ALLOWED_ORIGINS=https://hire-lens-pi-lime.vercel.app
EMAIL_SERVICE=gmail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-gmail-app-password
REDIS_URL=your_hosted_redis_url
```

Render provides `PORT` automatically. Deploy and verify:

```text
https://hirelens-bl6g.onrender.com/api/health
```

## 3. Deploy the frontend on Vercel

1. Import the same repository at https://vercel.com.
2. Set **Root Directory** to `frontend`.
3. Use **Create React App** as the framework, `npm run build` as the build command, and `build` as the output directory.
4. Add these Vercel environment variables:

```text
REACT_APP_API_URL=https://hirelens-bl6g.onrender.com/api
REACT_APP_SOCKET_URL=https://hirelens-bl6g.onrender.com
```

5. Deploy the frontend.

## 4. Connect both services

The production frontend URL is `https://hire-lens-pi-lime.vercel.app`. Ensure Render's `FRONTEND_URL` and `ALLOWED_ORIGINS` match it exactly without a trailing slash, then redeploy the backend.

Do not commit real secrets or app passwords. Keep them only in Render's environment variables and use placeholders in `backend/.env.example`.
