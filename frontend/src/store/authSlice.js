import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import authService from "../services/auth";
import { clearBoards } from "./boardSlice";

const messageOf = (error) =>
  error.response?.data?.error ?? error.message ?? "Something went wrong";

export const fetchMe = createAsyncThunk("auth/fetchMe", async () => {
  return authService.me();
});

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { dispatch, rejectWithValue }) => {
    try {
      const user = await authService.login(credentials);
      dispatch(clearBoards());
      return user;
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

export const register = createAsyncThunk(
  "auth/register",
  async (payload, { dispatch, rejectWithValue }) => {
    try {
      const user = await authService.register(payload);
      dispatch(clearBoards());
      return user;
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { dispatch }) => {
    try {
      await authService.logout();
    } catch {
      // already logged out — clearing local state is enough
    }
    dispatch(clearBoards());
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, status: "loading" },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.status = "anonymous";
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
      })
      .addCase(login.rejected, (state) => {
        state.user = null;
        state.status = "anonymous";
      })
      .addCase(register.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
      })
      .addCase(register.rejected, (state) => {
        state.user = null;
        state.status = "anonymous";
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.status = "anonymous";
      });
  },
});

export default authSlice.reducer;
