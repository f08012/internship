import { Cell, GameState, Player, RoomState, SymbolMark } from "./types";

const BOARD_SIZE = 9;

export const checkWinner = (board: Cell[]): { winner: SymbolMark | null; draw: boolean } => {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  for (const [a, b, c] of lines) {
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, draw: false };
    }
  }

  const draw = board.every(cell => cell !== null);
  return { winner: null, draw };
};

const freshBoard = (): Cell[] => Array<Cell>(BOARD_SIZE).fill(null);

const toGameState = (room: RoomState): GameState => ({
  board: room.board,
  currentTurn: room.currentTurn,
  status: room.status,
  winner: room.winner ?? null
});

export class RoomManager {
  private rooms = new Map<string, RoomState>();
  private disconnectTimers = new Map<string, NodeJS.Timeout>();

  constructor(private readonly disconnectGraceMs: number = 30_000) {}

  createRoom(id: string): RoomState {
    if (!this.rooms.has(id)) {
      this.rooms.set(id, {
        id,
        players: [],
        board: freshBoard(),
        currentTurn: "X",
        status: "waiting",
        winner: null
      });
    }
    return this.rooms.get(id)!;
  }

  join(roomId: string, username: string, socketId: string): { room: RoomState; symbol: SymbolMark; game: GameState } {
    const room = this.createRoom(roomId);

    if (room.players.length >= 2) {
      throw new Error("Room is full");
    }

    if (room.players.some(p => p.username === username)) {
      throw new Error("Username already in room. Use rejoin.");
    }

    const symbol: SymbolMark = room.players.length === 0 ? "X" : "O";
    room.players.push({ socketId, username, symbol });
    room.status = room.players.length === 2 ? "playing" : "waiting";
    room.currentTurn = "X";
    room.winner = null;

    this.clearTimer(roomId, username);

    return { room, symbol, game: toGameState(room) };
  }

  rejoin(roomId: string, username: string, socketId: string): { room: RoomState; symbol: SymbolMark; game: GameState } {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error("Room not found");

    const player = room.players.find(p => p.username === username);
    if (!player) throw new Error("Player not found in room");

    player.socketId = socketId;
    this.clearTimer(roomId, username);

    return { room, symbol: player.symbol, game: toGameState(room) };
  }

  leave(roomId: string, socketId: string): { room?: RoomState; deleted: boolean; game?: GameState } {
    const room = this.rooms.get(roomId);
    if (!room) return { deleted: true };

    const idx = room.players.findIndex(p => p.socketId === socketId);
    if (idx === -1) return { room, deleted: false, game: toGameState(room) };

    const username = room.players[idx].username;
    this.clearTimer(roomId, username);
    room.players.splice(idx, 1);

    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return { deleted: true };
    }

    room.board = freshBoard();
    room.currentTurn = "X";
    room.status = room.players.length >= 2 ? "playing" : "waiting";
    room.winner = null;

    return { room, deleted: false, game: toGameState(room) };
  }

  makeMove(roomId: string, socketId: string, index: number): { room: RoomState; game: GameState; system?: string } {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error("Room not found");

    const player = room.players.find(p => p.socketId === socketId);
    if (!player) throw new Error("You are not in this room");

    if (!Number.isInteger(index) || index < 0 || index >= BOARD_SIZE) {
      throw new Error("Invalid move index");
    }

    if (room.players.length < 2) throw new Error("Waiting for an opponent");
    if (room.status !== "playing") throw new Error("Game is not in progress");
    if (room.currentTurn !== player.symbol) throw new Error("Not your turn");
    if (room.board[index] !== null) throw new Error("Cell already taken");

    room.board[index] = player.symbol;

    const { winner, draw } = checkWinner(room.board);
    if (winner) {
      room.status = "won";
      room.winner = winner;
      return { room, game: toGameState(room), system: `${player.username} wins as ${winner}` };
    }

    if (draw) {
      room.status = "draw";
      room.winner = null;
      return { room, game: toGameState(room), system: "Game ended in a draw" };
    }

    room.currentTurn = player.symbol === "X" ? "O" : "X";
    return { room, game: toGameState(room) };
  }

  reset(roomId: string, socketId: string): { room: RoomState; game: GameState; system: string } {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error("Room not found");
    const player = room.players.find(p => p.socketId === socketId);
    if (!player) throw new Error("You are not in this room");

    room.board = freshBoard();
    room.currentTurn = "X";
    room.status = room.players.length >= 2 ? "playing" : "waiting";
    room.winner = null;

    return { room, game: toGameState(room), system: `${player.username} reset the game` };
  }

  getPublicMembers(roomId: string) {
    const room = this.rooms.get(roomId);
    return room ? room.players.map(p => ({ username: p.username, symbol: p.symbol })) : [];
  }

  getGameState(roomId: string): GameState | null {
    const room = this.rooms.get(roomId);
    return room ? toGameState(room) : null;
  }

  cleanupOnDisconnect(
    socketId: string,
    onExpire: (roomId: string, username: string, payload: { room?: RoomState; deleted: boolean; game?: GameState }) => void
  ): Array<{ roomId: string; username: string }> {
    const actions: Array<{ roomId: string; username: string }> = [];

    for (const room of this.rooms.values()) {
      const player = room.players.find(p => p.socketId === socketId);
      if (!player) continue;

      const key = this.timerKey(room.id, player.username);
      if (this.disconnectTimers.has(key)) continue;

      const timeout = setTimeout(() => {
        this.disconnectTimers.delete(key);
        const result = this.leave(room.id, socketId);
        onExpire(room.id, player.username, result);
      }, this.disconnectGraceMs);

      this.disconnectTimers.set(key, timeout);
      actions.push({ roomId: room.id, username: player.username });
    }

    return actions;
  }

  private clearTimer(roomId: string, username: string) {
    const key = this.timerKey(roomId, username);
    const pending = this.disconnectTimers.get(key);
    if (pending) {
      clearTimeout(pending);
      this.disconnectTimers.delete(key);
    }
  }

  private timerKey(roomId: string, username: string) {
    return `${roomId}:${username}`;
  }
}
