import { create } from "zustand";
import useCartStore from "./cartStore";
import useWishlistStore from "./wishlistStore";
import type { AuthResult, User } from "../types";

const API_URL = "http://localhost:5001/api/auth";

interface AuthenticatedUserResponse {
  user?: unknown;
  message?: unknown;
}

interface UpdateProfileInput {
  name: string;
  address: string;
  password?: string;
}

interface AuthApiResponse {
  user: User;
  token: string;
  message?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  register: (
    name: string,
    email: string,
    password: string,
    address?: string,
  ) => Promise<AuthResult>;
  updateProfile: (input: UpdateProfileInput) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  completeOAuthLogin: (token: string) => Promise<AuthResult>;
  logout: () => void;
}

const isUser = (value: unknown): value is User =>
  typeof value === "object" &&
  value !== null &&
  "name" in value &&
  typeof value.name === "string" &&
  "email" in value &&
  typeof value.email === "string" &&
  (!("address" in value) ||
    value.address === undefined ||
    typeof value.address === "string");

const getResponseMessage = (data: unknown, fallback: string): string =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : fallback;

const useAuthStore = create<AuthState>((set) => ({
  // Restore user and token after page refresh
  user: JSON.parse(localStorage.getItem("user") || "null") as User | null,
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

      const data = (await response.json()) as AuthApiResponse;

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
    } catch {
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
      const data = (await response.json()) as AuthApiResponse;

      if (!response.ok) {
        return { success: false, message: data.message || "Profile update failed." };
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      set({ user: data.user });
      return { success: true };
    } catch {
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

      const data = (await response.json()) as AuthApiResponse;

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
    } catch {
      return {
        success: false,
        message: "Unable to connect to the server.",
      };
    }
  },

  completeOAuthLogin: async (token) => {
    try {
      const response = await fetch(`${API_URL}/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data: AuthenticatedUserResponse = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: getResponseMessage(data, "Google sign-in failed."),
        };
      }

      if (!isUser(data.user)) {
        return {
          success: false,
          message: "The server returned an invalid user profile.",
        };
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", token);
      set({ user: data.user, token });

      await Promise.all([
        useCartStore.getState().hydrate(),
        useWishlistStore.getState().hydrate(),
      ]);

      return { success: true };
    } catch {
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