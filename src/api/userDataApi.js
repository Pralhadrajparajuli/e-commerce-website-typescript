const API_URL = "http://localhost:5001/api/user-data";

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

const request = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to sync user data.");
  }

  return data;
};

export const getUserData = () => request("");

export const saveCart = (cart) =>
  request("/cart", {
    method: "PUT",
    body: JSON.stringify({ cart }),
  });

export const saveWishlist = (wishlist) =>
  request("/wishlist", {
    method: "PUT",
    body: JSON.stringify({ wishlist }),
  });
