import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Workspace from "./Workspace";
import boardReducer from "../store/boardSlice";
import authReducer from "../store/authSlice";
import toastReducer from "../store/toastSlice";

vi.mock("../services/boards", () => ({
  default: {
    getAll: vi.fn(),
  },
}));

vi.mock("../services/socket", () => ({
  default: {
    connect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
    emit: vi.fn(),
  },
}));

vi.mock("./Board", () => ({
  default: ({ boardId }) => (
    <div data-testid="active-board">Board:{boardId}</div>
  ),
}));

vi.mock("./CreateBoard", () => ({
  default: () => <button type="button">New Board</button>,
}));

import boardService from "../services/boards";
import { beforeEach, describe, expect, test, vi } from "vitest";

const renderWorkspace = (initialPath = "/boards/b1") => {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      board: boardReducer,
      toast: toastReducer,
    },
    preloadedState: {
      auth: {
        user: { id: "u1", email: "a@test.com" },
        status: "authenticated",
      },
      board: { allBoards: [], data: null },
      toast: [],
    },
  });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/boards/:id" element={<Workspace />} />
          <Route path="/" element={<Workspace />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
};

describe("Workspace board switching", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("loads boards and switches the active board from the nav", async () => {
    const user = userEvent.setup();
    boardService.getAll.mockResolvedValue([
      { id: "b1", title: "Alpha" },
      { id: "b2", title: "Beta" },
    ]);

    renderWorkspace("/boards/b1");

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      "Board:b1",
    );

    await user.click(screen.getByRole("button", { name: "Beta" }));

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      "Board:b2",
    );
  });
});
