# StreamFlow Frontend

React frontend for the Streaming Platform (Disney+ Hotstar style).

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the backend** (in another terminal)

   ```bash
   cd ../streaming-platform-backend
   npm start
   ```

   Ensure the backend runs on **port 3000**. If it uses another port (e.g. 3001), create a `.env` file in the frontend root:

   ```
   VITE_API_URL=http://localhost:3001
   ```

3. **Start the frontend**

   ```bash
   npm run dev
   ```

4. Open **http://localhost:5173** in your browser.

## Test Login

- **Email:** john@example.com  
- **Password:** password123

## Features

- **Auth:** Login, Register, Profile selection
- **Home:** Continue watching, Live sports, Trending
- **Browse:** Movies, TV Shows, Sports (with filters)
- **Content detail:** Info, cast, seasons, add to watchlist
- **Watchlist:** Add/remove, view list
- **Search:** Movies, shows, sports

## Scripts

- `npm run dev` - Start dev server (port 5173)
- `npm run build` - Production build
- `npm run preview` - Preview production build
