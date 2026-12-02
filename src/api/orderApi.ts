import type { Order, OrderInput } from "../types";

const API_URL = "http://localhost:5001/api/orders";

const getErrorMessage = (data: unknown): string | undefined =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : undefined;

const request = async <T>(
  path = "",
  options: RequestInit = {},
): Promise<T> => {
  const headers = new Headers({
    "Content-Type": "application/json",
    ...(localStorage.getItem("token")
      ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
      : {}),
  });
  new Headers(options.headers).forEach((value, key) => headers.set(key, value));

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(getErrorMessage(data) || "Order request failed.");
  }
  return data as T;
};

export const getOrders = () => request<Order[]>();
export const getMyOrders = () => request<Order[]>("/mine");
export const saveOrder = (order: OrderInput) =>
  request<Order>("", { method: "POST", body: JSON.stringify(order) });
export const updateOrderStatus = (id: string | number, orderStatus: string) =>
  request<Order>(`/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ orderStatus }),
  });
export const deleteOrder = (id: string | number) =>
  request(`/${id}`, { method: "DELETE" });
export const deleteMyOrder = (id: string | number) =>
  request(`/mine/${id}`, { method: "DELETE" });
export const cancelMyOrder = (id: string | number) =>
  request(`/mine/${id}/cancel`, { method: "PUT" });
