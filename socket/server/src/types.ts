export type SymbolMark = "X" | "O";
export type Cell = SymbolMark | null;

export interface Player {
  socketId: string;
  username: string;
  symbol: SymbolMark;
}

export type GameStatus = "waiting" | "playing" | "won" | "draw";

export interface GameState {
  board: Cell[];
  currentTurn: SymbolMark;
  status: GameStatus;
  winner: SymbolMark | null;
}

export interface RoomState extends GameState {
  id: string;
  players: Player[];
}
