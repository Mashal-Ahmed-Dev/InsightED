import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/authSlice";

// Configure the Redux store
export const store = configureStore({
  reducer: {
    auth: authReducer, // authentication state
    // Add other reducers here when you create them (e.g., courses, users, etc.)
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // helpful when working with non-serializable data (like cookies, tokens)
    }),
  devTools: process.env.NODE_ENV !== "production", // enables Redux DevTools in development
});
