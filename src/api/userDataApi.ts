import type { CartItem, Product } from "../types";

const API_URL = "http://localhost:5001/api/user-data";

interface UserData {
  cart?: CartItem[];
  wishlist?: Product[];
}

const request = async <T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> => {
  const headers = new Headers({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
  });
  new Headers(options.headers).forEach((value, key) => headers.set(key, value));

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const data: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "Failed to sync user data.";
    throw new Error(message);
  }

  return data as T;
};

export const getUserData = () => request<UserData>("");

export const saveCart = (cart: CartItem[]) =>
  request("/cart", {
    method: "PUT",
    body: JSON.stringify({ cart }),
  });

export const saveWishlist = (wishlist: Product[]) =>
  request("/wishlist", {
    method: "PUT",
    body: JSON.stringify({ wishlist }),
  });
