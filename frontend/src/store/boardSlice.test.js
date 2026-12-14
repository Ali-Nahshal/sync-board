import { describe, expect, test } from "vitest";
import boardReducer, {
  deleteBoard,
  moveTask,
  replaceBoard,
} from "./boardSlice";

describe("boardSlice", () => {
  test("moveTask moves a task between columns", () => {
    const state = {
      allBoards: [],
      data: {
        id: "b1",
        title: "Board",
        columns: [
          { id: "c1", title: "To Do", tasks: [{ id: "t1", content: "Ship" }] },
          { id: "c2", title: "Done", tasks: [] },
        ],
      },
    };

    const next = boardReducer(
      state,
      moveTask({
        source: { droppableId: "c1", index: 0 },
        destination: { droppableId: "c2", index: 0 },
      }),
    );

    expect(next.data.columns[0].tasks).toHaveLength(0);
    expect(next.data.columns[1].tasks.map((t) => t.id)).toEqual(["t1"]);
  });

  test("deleteBoard removes board and selects the next one", () => {
    const state = {
      allBoards: [
        { id: "b1", title: "One" },
        { id: "b2", title: "Two" },
      ],
      data: { id: "b1", title: "One", columns: [] },
    };

    const next = boardReducer(state, deleteBoard("b1"));

    expect(next.allBoards.map((b) => b.id)).toEqual(["b2"]);
    expect(next.data.id).toBe("b2");
  });

  test("replaceBoard updates the active board and the list entry", () => {
    const state = {
      allBoards: [
        { id: "b1", title: "Old name" },
        { id: "b2", title: "Other" },
      ],
      data: { id: "b1", title: "Old name", columns: [] },
    };

    const next = boardReducer(
      state,
      replaceBoard({ id: "b1", title: "New name", columns: [] }),
    );

    expect(next.data.title).toBe("New name");
    expect(next.allBoards.find((b) => b.id === "b1").title).toBe("New name");
    expect(next.allBoards.find((b) => b.id === "b2").title).toBe("Other");
  });
});
