import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import AddTask from "./AddTask";
import boardReducer from "../store/boardSlice";
import toastReducer from "../store/toastSlice";

vi.mock("../services/boards", () => ({
  default: {
    addTask: vi.fn(),
  },
}));

import boardService from "../services/boards";
import { beforeEach, describe, expect, test, vi } from "vitest";

const renderAddTask = () => {
  const store = configureStore({
    reducer: { board: boardReducer, toast: toastReducer },
    preloadedState: {
      board: { allBoards: [], data: null },
      toast: [],
    },
  });

  render(
    <Provider store={store}>
      <AddTask boardId="b1" columnId="c1" />
    </Provider>,
  );

  return { store };
};

describe("AddTask", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("adds a task and sends content + priority", async () => {
    const user = userEvent.setup();
    boardService.addTask.mockResolvedValue({
      id: "b1",
      title: "Board",
      columns: [
        {
          id: "c1",
          title: "To Do",
          tasks: [{ id: "t1", content: "Ship it", priority: "high" }],
        },
      ],
    });

    renderAddTask();

    await user.click(screen.getByRole("button", { name: "+ Add a card" }));
    await user.type(
      screen.getByPlaceholderText("Enter a title for this card..."),
      "Ship it",
    );
    await user.selectOptions(screen.getByTitle("Priority"), "high");
    await user.click(screen.getByRole("button", { name: "Add card" }));

    expect(boardService.addTask).toHaveBeenCalledWith("b1", "c1", {
      content: "Ship it",
      priority: "high",
    });
    expect(
      screen.getByRole("button", { name: "+ Add a card" }),
    ).toBeInTheDocument();
  });
});
