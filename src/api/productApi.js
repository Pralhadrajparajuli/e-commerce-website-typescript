const API_URL = "http://localhost:5001/api/products";

// Fetch all products from your backend
export const getProducts = async () => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch products from the backend");
  }

  const products = await response.json();

  return products;
};

// Fetch one product by numeric ID
export const getProductById = async (id) => {
  const response = await fetch(`${API_URL}/${id}`);

  if (!response.ok) {
    throw new Error("Failed to fetch product");
  }

  return response.json();
};

// Add a new product
export const addProduct = async (product) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to add product");
  }

  return response.json();
};

// Update an existing product
export const updateProduct = async (id, product) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update product");
  }

  return response.json();
};

export const deleteProduct = async (id) => {

  const response = await fetch(`${API_URL}/${id}`, {

    method: "DELETE",

  });

  const data = await response.json();

  if (!response.ok) {

    throw new Error(data.message || "Failed to delete product");

  }

  return data;

};