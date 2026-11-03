import { create } from "zustand";
import useCartStore from "./cartStore";
import useWishlistStore from "./wishlistStore";

const API_URL = "http://localhost:5001/api/auth";

const useAuthStore = create((set) => ({
  // Restore user and token after page refresh
  user: JSON.parse(localStorage.getItem("user") || "null"),
  token: localStorage.getItem("token") || null,

  // Register new user
  register: async (name, email, password, address = "") => {
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          address,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Registration failed.",
        };
      }

      // Save user and JWT token
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);

      set({
        user: data.user,
        token: data.token,
      });
      await Promise.all([
        useCartStore.getState().hydrate(),
        useWishlistStore.getState().hydrate(),
      ]);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: "Unable to connect to the server.",
      };
    }
  },

  updateProfile: async ({ name, address, password }) => {
    try {
      const response = await fetch(`${API_URL}/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({ name, address, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        return { success: false, message: data.message || "Profile update failed." };
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      set({ user: data.user });
      return { success: true };
    } catch (error) {
      return { success: false, message: "Unable to connect to the server." };
    }
  },

  // Login existing user
  login: async (email, password) => {
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Login failed.",
        };
      }

      // Save user and JWT token
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);

      set({
        user: data.user,
        token: data.token,
      });
      await Promise.all([
        useCartStore.getState().hydrate(),
        useWishlistStore.getState().hydrate(),
      ]);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: "Unable to connect to the server.",
      };
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    set({
      user: null,
      token: null,
    });
    useCartStore.getState().clear();
    useWishlistStore.getState().clear();
  },
}));

export default useAuthStore;