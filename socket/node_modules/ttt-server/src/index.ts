import cors from "cors";
import express from "express";
import http from "http";
import { Server } from "socket.io";
import { RoomManager } from "./rooms";
import { GameState } from "./types";

const PORT = Number(process.env.PORT) || 3000;
const DISCONNECT_GRACE_MS = 30_000;
const ROOM_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const roomManager = new RoomManager(DISCONNECT_GRACE_MS);
const chatRate: Map<string, number[]> = new Map();

const sanitize = (str: string) =>
  str
    .replace(/<[^>]*>?/g, "")
    .replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c))
    .trim();

const verifyToken = (token?: string): { username?: string } | null => {
  if (!token) return null;
  return { username: "user_" + token.slice(0, 6) };
};

const checkChatRate = (socketId: string) => {
  const now = Date.now();
  const windowMs = 5_000;
  const limit = 5;
  const times = chatRate.get(socketId) ?? [];
  const recent = times.filter(t => now - t <= windowMs);
  if (recent.length >= limit) return false;
  recent.push(now);
  chatRate.set(socketId, recent);
  return true;
};

const emitMembers = (roomId: string) => {
  const members = roomManager.getPublicMembers(roomId);
  io.to(roomId).emit("members_update", { members });
};

const emitGame = (roomId: string, game?: GameState | null) => {
  const state = game ?? roomManager.getGameState(roomId);
  if (state) io.to(roomId).emit("game_state", state);
};

io.on("connection", socket => {
  const token = socket.handshake.query?.token;
  const tokenUser = typeof token === "string" ? verifyToken(token) : null;

  socket.on("join_room", ({ roomId, username }) => {
    if (!roomId || !ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("error_message", { msg: "Invalid roomId" });
      return;
    }

    const rawName = username || tokenUser?.username;
    const safeUsername = rawName ? sanitize(rawName) : "";
    if (!safeUsername) {
      socket.emit("error_message", { msg: "roomId and username are required" });
      return;
    }

    try {
      const { symbol, game } = roomManager.join(roomId, safeUsername, socket.id);
      socket.join(roomId);
      socket.emit("joined", { symbol });
      emitMembers(roomId);
      emitGame(roomId, game);
      io.to(roomId).emit("system", { text: `${safeUsername} joined as ${symbol}` });
    } catch (err) {
      socket.emit("error_message", { msg: (err as Error).message });
    }
  });

  socket.on("rejoin_room", ({ roomId, username }) => {
    if (!roomId || !ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("error_message", { msg: "Invalid roomId" });
      return;
    }

    const rawName = username || tokenUser?.username;
    const safeUsername = rawName ? sanitize(rawName) : "";
    if (!safeUsername) {
      socket.emit("error_message", { msg: "roomId and username are required" });
      return;
    }

    try {
      const { symbol, game } = roomManager.rejoin(roomId, safeUsername, socket.id);
      socket.join(roomId);
      socket.emit("joined", { symbol });
      emitMembers(roomId);
      emitGame(roomId, game);
      io.to(roomId).emit("system", { text: `${safeUsername} rejoined` });
    } catch (err) {
      socket.emit("error_message", { msg: (err as Error).message });
    }
  });

  socket.on("leave_room", ({ roomId }) => {
    if (!roomId) return;
    const result = roomManager.leave(roomId, socket.id);
    socket.leave(roomId);
    if (result.deleted) return;
    if (result.room) {
      emitMembers(roomId);
      emitGame(roomId, result.game);
      io.to(roomId).emit("system", { text: "Player left the room. Waiting for opponent..." });
    }
  });

  socket.on("chat_message", ({ roomId, username, text }) => {
    if (!roomId || !text) return;
    if (!ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("error_message", { msg: "Invalid roomId" });
      return;
    }
    if (!checkChatRate(socket.id)) {
      socket.emit("error_message", { msg: "Rate limit exceeded" });
      return;
    }

    const safeText = sanitize(text).slice(0, 500);
    const safeUsername = sanitize(username ?? "");

    io.to(roomId).emit("chat_message", {
      roomId,
      username: safeUsername || "anon",
      text: safeText,
      ts: Date.now()
    });
  });

  socket.on("make_move", ({ roomId, index }) => {
    if (!roomId || !ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("error_message", { msg: "Invalid roomId" });
      return;
    }
    try {
      const { game, system } = roomManager.makeMove(roomId, socket.id, index);
      emitGame(roomId, game);
      if (system) io.to(roomId).emit("system", { text: system });
    } catch (err) {
      socket.emit("error_message", { msg: (err as Error).message });
    }
  });

  socket.on("reset_game", ({ roomId }) => {
    if (!roomId || !ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("error_message", { msg: "Invalid roomId" });
      return;
    }
    try {
      const { game, system } = roomManager.reset(roomId, socket.id);
      emitGame(roomId, game);
      io.to(roomId).emit("system", { text: system });
    } catch (err) {
      socket.emit("error_message", { msg: (err as Error).message });
    }
  });

  socket.on("disconnect", () => {
    const actions = roomManager.cleanupOnDisconnect(socket.id, (roomId, username, result) => {
      if (result.deleted) return;
      emitMembers(roomId);
      emitGame(roomId, result.game);
      io.to(roomId).emit("system", { text: `${username} disconnected. Slot released.` });
    });

    actions.forEach(({ roomId, username }) => {
      io.to(roomId).emit("system", { text: `${username} disconnected. Holding slot for 30s.` });
    });
  });
});

server.listen(PORT, () => {
  console.log(`Realtime Tic-Tac-Toe server listening on http://localhost:${PORT}`);
});
