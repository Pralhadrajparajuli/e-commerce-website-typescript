import type { Product, ProductInput } from "../types";

const API_URL = "http://localhost:5001/api/products";

const errorMessage = (data: unknown, fallback: string) => {
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }
  return fallback;
};

// Fetch all products from your backend
export const getProducts = async (): Promise<Product[]> => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch products from the backend");
  }

  return (await response.json()) as Product[];
};

// Fetch one product by numeric ID
export const getProductById = async (id: string | number): Promise<Product> => {
  const response = await fetch(`${API_URL}/${id}`);

  if (!response.ok) {
    throw new Error("Failed to fetch product");
  }

  return (await response.json()) as Product;
};

// Add a new product
export const addProduct = async (product: ProductInput): Promise<Product> => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!response.ok) {
    const error: unknown = await response.json();
    throw new Error(errorMessage(error, "Failed to add product"));
  }

  return (await response.json()) as Product;
};

// Update an existing product
export const updateProduct = async (
  id: number,
  product: ProductInput,
): Promise<Product> => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!response.ok) {
    const error: unknown = await response.json();
    throw new Error(errorMessage(error, "Failed to update product"));
  }

  return (await response.json()) as Product;
};

export const deleteProduct = async (id: number): Promise<unknown> => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(errorMessage(data, "Failed to delete product"));
  }

  return data;
};