# Streaming Platform

Full-stack streaming platform (Disney+ Hotstar style) with React frontend and Node.js/Express backend.

## Quick Start

### 1. Backend

```bash
cd streaming-platform-backend
npm install
copy .env.example .env
npm run init-db
npm run seed
npm start
```

Backend runs at **http://localhost:3000** (or next free port if 3000 is busy).

### 2. Frontend

```bash
cd streaming-platform-frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**.

If the backend uses a different port (e.g. 3001), create `streaming-platform-frontend/.env`:

```
VITE_API_URL=http://localhost:3001
```

### 3. Test Login

- **Email:** john@example.com  
- **Password:** password123

## Structure

- `streaming-platform-backend/` - Express API, SQLite, JWT auth
- `streaming-platform-frontend/` - React, Vite, React Router
