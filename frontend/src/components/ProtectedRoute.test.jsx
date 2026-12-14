import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import authReducer from "../store/authSlice";
import { describe, expect, test } from "vitest";

const renderRoute = (authState) => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: authState },
  });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/secret"]}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/secret" element={<div>Secret page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
};

describe("ProtectedRoute", () => {
  test("shows loading state while session is checked", () => {
    renderRoute({ user: null, status: "loading" });
    expect(screen.getByText(/checking your session/i)).toBeInTheDocument();
  });

  test("redirects anonymous users to login", () => {
    renderRoute({ user: null, status: "anonymous" });
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  test("renders protected content for authenticated users", () => {
    renderRoute({
      user: { id: "u1", email: "a@test.com" },
      status: "authenticated",
    });
    expect(screen.getByText("Secret page")).toBeInTheDocument();
  });
});
