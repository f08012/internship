# Realtime Tic-Tac-Toe (TypeScript, Express, Socket.IO, Vite/React)

## Prerequisites
- Node.js 18+ and npm

## Install dependencies (root uses npm workspaces)
- `npm run install:all`

## Development
- `npm run dev`
  - Starts both: server (ts-node-dev) on http://localhost:4000 and client (Vite) on http://localhost:5173
  - Socket.IO CORS allows http://localhost:5173 by default; override with CLIENT_ORIGIN env var if needed.

## Build
- `npm run build`
  - Produces server build in server/dist and client build in client/dist

## Production start
1. `npm run build`
2. `npm run start`
   - Runs server from server/dist and serves static files from client/dist when present.

## Notes
- Environment variables: PORT (server, default 4000), CLIENT_ORIGIN (for CORS in dev).
- After `npm run build`, ensure client/dist is available to the server (path resolved from server/dist to ../client/dist).
