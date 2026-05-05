# Campus Notification System

Complete campus notification system design and implementation scaffold.

## Contents

- `docs/solution.md`: Required single markdown deliverable for Stages 1-7.
- `backend/`: Express API skeleton with clean modules, validation, custom structured logging middleware, and WebSocket setup.
- `frontend/`: React + Material UI notification dashboard using the required evaluation API.

## Run Backend

```bash
cd backend
npm install
npm run dev
```

Backend defaults to:

```http
http://localhost:4000
```

Main routes:

```http
GET /health
GET /v1/notifications
PATCH /v1/notifications/{notificationId}/read
PATCH /v1/notifications/read-all
POST /v1/notifications
WS /realtime?student_id=1042
```

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend defaults to:

```http
http://localhost:5173
```

The frontend uses the local backend through the Vite proxy by default:

```text
VITE_API_BASE_URL=/v1
VITE_STUDENT_ID=1042
```

## Logging

The backend uses `backend/src/shared/logger.js` and `backend/src/middleware/requestLogger.js` for structured JSON logs. It does not use `console.log` or built-in request loggers.
# 2310991564
