// ============================================================================
// 覆盖前请备份原有 App.tsx
// ============================================================================

import { FormEvent, useEffect, useMemo, useState } from "react";
import { io, Socket } from "socket.io-client";

type SymbolMark = "X" | "O";
type Cell = SymbolMark | null;
type GameStatus = "waiting" | "playing" | "won" | "draw";

type Member = { username: string; symbol: SymbolMark };
type Message = {
  id: string;
  username: string;
  text: string;
  kind: "chat" | "system" | "error";
  ts?: number;
};

const ROOM_KEY = "tictactoe_room";
const USER_KEY = "tictactoe_user";

export default function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [symbol, setSymbol] = useState<SymbolMark | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState<SymbolMark>("X");
  const [status, setStatus] = useState<GameStatus>("waiting");
  const [winner, setWinner] = useState<SymbolMark | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");

  const canPlay = useMemo(() => {
    return joined && status === "playing" && symbol !== null && currentTurn === symbol;
  }, [joined, status, symbol, currentTurn]);

  // Socket initialization and event wiring
  useEffect(() => {
    console.log("[TTC] initializing socket...");
    const serverUrl = import.meta.env.DEV ? "http://localhost:3000" : undefined;
    console.log("[TTC] serverUrl =", serverUrl);

    const s = io(serverUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelayMax: 5000,
    });

    setSocket(s);

    s.on("connect", () => {
      console.log("[TTC] socket connected", s.id);
      setConnected(true);
      // Attempt rejoin from localStorage
      const savedRoom = localStorage.getItem(ROOM_KEY);
      const savedUser = localStorage.getItem(USER_KEY);
      console.log("[TTC] savedRoom, savedUser:", savedRoom, savedUser);
      if (savedRoom && savedUser) {
        console.log("[TTC] emitting rejoin_room");
        s.emit("rejoin_room", { roomId: savedRoom, username: savedUser });
      }
    });

    s.on("connect_error", (err: any) => {
      console.error("[TTC] connect_error", err);
    });
    s.on("reconnect_attempt", (n: number) => {
      console.log("[TTC] reconnect_attempt", n);
    });
    s.on("reconnect_failed", () => {
      console.warn("[TTC] reconnect_failed");
    });
    s.on("reconnect_error", (err: any) => {
      console.error("[TTC] reconnect_error", err);
    });
    s.on("disconnect", (reason: string) => {
      console.log("[TTC] socket disconnected", reason);
      setConnected(false);
    });

    // Game event handlers
    s.on("joined", (p: any) => {
      console.log("[TTC] joined payload:", p);
      setJoined(true);
      if (p.symbol) setSymbol(p.symbol);
      // Persist for rejoin
      const currentRoom = sessionStorage.getItem("_pendingRoom");
      const currentUser = sessionStorage.getItem("_pendingUser");
      if (currentRoom && currentUser) {
        localStorage.setItem(ROOM_KEY, currentRoom);
        localStorage.setItem(USER_KEY, currentUser);
        sessionStorage.removeItem("_pendingRoom");
        sessionStorage.removeItem("_pendingUser");
      }
    });

    s.on("members_update", (p: any) => {
      console.log("[TTC] members_update", p);
      setMembers(p.members || []);
    });

    s.on("game_state", (p: any) => {
      console.log("[TTC] game_state", p);
      setBoard(p.board || Array(9).fill(null));
      setCurrentTurn(p.currentTurn || "X");
      setStatus(p.status || "waiting");
      setWinner(p.winner ?? null);
    });

    s.on("chat_message", (p: any) => {
      console.log("[TTC] chat_message", p);
      const msg: Message = {
        id: `chat-${p.ts}-${Math.random()}`,
        username: p.username || "anon",
        text: p.text || "",
        kind: "chat",
        ts: p.ts,
      };
      setMessages(m => [...m, msg]);
    });

    s.on("system", (p: any) => {
      console.log("[TTC] system", p);
      const msg: Message = {
        id: `sys-${Date.now()}-${Math.random()}`,
        username: "SYSTEM",
        text: p.text || "",
        kind: "system",
      };
      setMessages(m => [...m, msg]);
    });

    s.on("error_message", (p: any) => {
      console.warn("[TTC] error_message", p);
      const msg: Message = {
        id: `err-${Date.now()}-${Math.random()}`,
        username: "ERROR",
        text: p.msg || "",
        kind: "error",
      };
      setMessages(m => [...m, msg]);
    });

    return () => {
      console.log("[TTC] disconnecting socket (cleanup)");
      s.disconnect();
    };
  }, []);

  const submitJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!roomId || !username) return;
    if (!socket) {
      console.error("[TTC] socket not initialized");
      return;
    }
    console.log("[TTC] emitting join_room", { roomId, username });
    // Store in session for joined event to pick up
    sessionStorage.setItem("_pendingRoom", roomId);
    sessionStorage.setItem("_pendingUser", username);
    socket.emit("join_room", { roomId, username });
    setMessages([]);
  };

  const makeMove = (index: number) => {
    if (!canPlay || !socket || board[index] !== null) return;
    console.log("[TTC] emitting make_move", { roomId, index });
    socket.emit("make_move", { roomId, index });
  };

  const resetGame = () => {
    if (!roomId || !socket) return;
    console.log("[TTC] emitting reset_game", { roomId });
    socket.emit("reset_game", { roomId });
  };

  const sendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !roomId || !socket) return;
    console.log("[TTC] emitting chat_message");
    socket.emit("chat_message", { roomId, username, text: chatInput.trim() });
    setChatInput("");
  };

  const connectionLabel = connected ? "Online" : "Reconnecting...";

  return (
    <div className="app">
      <header className="header">
        <h1>Realtime Tic-Tac-Toe</h1>
        <span className={`pill ${connected ? "ok" : "warn"}`}>{connectionLabel}</span>
      </header>

      {!joined ? (
        <form className="card" onSubmit={submitJoin}>
          <h2>Join a Room</h2>
          <label className="field">
            <span>Room ID</span>
            <input
              value={roomId}
              onChange={e => setRoomId(e.target.value)}
              placeholder="abc123"
              required
            />
          </label>
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="player"
              required
            />
          </label>
          <button type="submit">Join</button>
        </form>
      ) : (
        <div className="layout">
          <div className="left">
            <section className="card info">
              <div className="row space">
                <div>
                  <div className="label">Room</div>
                  <div className="value">{roomId}</div>
                </div>
                <div>
                  <div className="label">You</div>
                  <div className="value">{username}</div>
                </div>
                <div>
                  <div className="label">Symbol</div>
                  <div className="value">{symbol ?? "-"}</div>
                </div>
              </div>

              <div className="label">Players</div>
              <ul className="members">
                {members.map(m => (
                  <li key={m.username} className="row space">
                    <span>{m.username}</span>
                    <span className="pill muted">{m.symbol}</span>
                  </li>
                ))}
              </ul>

              <div className="label">Status</div>
              <div className="value">
                {status}
                {status === "playing" && symbol && currentTurn === symbol ? " · Your turn" : ""}
                {status === "won" && winner ? ` · Winner: ${winner}` : ""}
              </div>
            </section>

            <section className="card board-card">
              <div className="board">
                {board.map((cell, idx) => (
                  <button
                    key={idx}
                    className="cell"
                    onClick={() => makeMove(idx)}
                    disabled={!canPlay || cell !== null}
                  >
                    {cell ?? ""}
                  </button>
                ))}
              </div>
              <div className="row space">
                <div>Turn: {currentTurn}</div>
                <button type="button" onClick={resetGame}>
                  Reset
                </button>
              </div>
            </section>
          </div>

          <section className="card chat">
            <div className="chat-header">Chat</div>
            <div className="chat-log">
              {messages.map(msg => (
                <div key={msg.id} className={`chat-line ${msg.kind}`}>
                  <strong>{msg.username}:</strong> <span>{msg.text}</span>
                </div>
              ))}
            </div>
            <form className="chat-input" onSubmit={sendChat}>
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Say something"
              />
              <button type="submit">Send</button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
