# NyayaAI Backend

## Overview
- Node.js/Express backend for NyayaAI with JWT auth, MongoDB/Mongoose, Google OAuth, email flows, and AI endpoints (OpenAI/RAG stubs).

## Prerequisites
- `Node.js` 16+ and `npm`
- `MongoDB` running locally or a MongoDB Atlas URI
- `Git`

## Quick Start
- Clone the repository and go to the backend folder:
  - `git clone <your_repo_url>`
  - `cd <repo_name>/backend`
- Install dependencies:
  - `npm install`
- Create `backend/.env` with the following variables (adjust as needed):
  - `NODE_ENV=development`
  - `PORT=4000`
  - `MONGO_URI=mongodb://127.0.0.1:27017/nyayaai`
  - `JWT_ACCESS_SECRET=replace-with-strong-access-secret`
  - `JWT_REFRESH_SECRET=replace-with-strong-refresh-secret`
  - `FRONTEND_URL=http://localhost:3000`
  - `SMTP_HOST=smtp.gmail.com`
  - `SMTP_PORT=587`
  - `SMTP_USER=`
  - `SMTP_PASS=`
  - `GOOGLE_CLIENT_ID=`
  - `GOOGLE_CLIENT_SECRET=`
  - `OPENAI_API_KEY=`
- Start MongoDB locally or set `MONGO_URI` to your Atlas connection string.
- Run the server:
  - Development: `npm run dev`
  - Production: `npm start`

## Environment Notes
- Minimum for local auth: `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`.
- `FRONTEND_URL` controls allowed CORS origin and is used in email links.
- `.env` is git-ignored; do not commit secrets.

## Scripts
- `npm start` — runs `src/app.js`
- `npm run dev` — runs with `nodemon`
- `npm test` — runs Jest tests (if present)
- `npm run test:coverage` — Jest coverage

## Optional Integrations
- OpenAI: set `OPENAI_API_KEY` to enable real AI responses; otherwise endpoints return placeholders.
- Google OAuth: set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and configure the Google Console; failure redirects use `FRONTEND_URL`.
- SMTP Email: set `SMTP_USER` and `SMTP_PASS` for verification/reset emails; links include `FRONTEND_URL`.

## Default URLs
- API base: `http://localhost:4000`
- Frontend origin for CORS: `FRONTEND_URL` (default `http://localhost:3000`)