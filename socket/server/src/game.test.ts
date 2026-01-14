import { checkWinner } from "./rooms";
import { Cell } from "./types";

describe("checkWinner", () => {
  test("X wins on a row", () => {
    const board: Cell[] = ["X", "X", "X", null, "O", null, null, "O", null];
    const result = checkWinner(board);
    expect(result.winner).toBe("X");
    expect(result.draw).toBe(false);
  });

  test("O wins on a column", () => {
    const board: Cell[] = ["O", "X", null, "O", "X", null, "O", null, "X"];
    const result = checkWinner(board);
    expect(result.winner).toBe("O");
    expect(result.draw).toBe(false);
  });

  test("X wins on diagonal", () => {
    const board: Cell[] = ["X", "O", null, "O", "X", null, null, null, "X"];
    const result = checkWinner(board);
    expect(result.winner).toBe("X");
    expect(result.draw).toBe(false);
  });

  test("Draw when board full and no winner", () => {
    const board: Cell[] = ["X", "O", "X", "X", "O", "O", "O", "X", "X"];
    const result = checkWinner(board);
    expect(result.winner).toBeNull();
    expect(result.draw).toBe(true);
  });

  test("No winner on partial board", () => {
    const board: Cell[] = ["X", null, "O", null, "X", null, null, "O", null];
    const result = checkWinner(board);
    expect(result.winner).toBeNull();
    expect(result.draw).toBe(false);
  });
});
