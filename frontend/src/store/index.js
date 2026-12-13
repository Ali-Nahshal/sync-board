import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import boardReducer from "./boardSlice";
import toastReducer from "./toastSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    board: boardReducer,
    toast: toastReducer,
  },
});

export default store;
