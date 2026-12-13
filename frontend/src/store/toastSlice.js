import { createSlice, nanoid } from "@reduxjs/toolkit";

const toastSlice = createSlice({
  name: "toast",
  initialState: [],
  reducers: {
    addToast: {
      reducer: (state, action) => {
        state.push(action.payload);
        if (state.length > 5) state.shift();
      },
      prepare: (message, type = "info") => ({
        payload: { id: nanoid(), message, type },
      }),
    },
    removeToast: (state, action) =>
      state.filter((toast) => toast.id !== action.payload),
  },
});

export const { addToast, removeToast } = toastSlice.actions;
export default toastSlice.reducer;
