const API_URL = "http://localhost:5001/api/orders";

const request = async (path = "", options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(localStorage.getItem("token")
        ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
        : {}),
      ...options.headers,
    },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Order request failed.");
  return data;
};

export const getOrders = () => request();
export const getMyOrders = () => request("/mine");
export const saveOrder = (order) =>
  request("", { method: "POST", body: JSON.stringify(order) });
export const updateOrderStatus = (id, orderStatus) =>
  request(`/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ orderStatus }),
  });
export const deleteOrder = (id) => request(`/${id}`, { method: "DELETE" });
export const deleteMyOrder = (id) =>
  request(`/mine/${id}`, { method: "DELETE" });
export const cancelMyOrder = (id) =>
  request(`/mine/${id}/cancel`, { method: "PUT" });
