export interface Product {
  id: number;
  title: string;
  price: number;
  category: string;
  description?: string;
  image?: string;
  thumbnail?: string;
  images?: string[];
  colors?: string[];
  sizes?: string[];
  stock?: number | null;
  soldCount?: number;
}

export interface CartItem extends Product {
  quantity: number;
  selected?: boolean;
  selectedSize?: string;
  selectedColor?: string;
}

export interface User {
  name: string;
  email: string;
  address?: string;
}

export type ProductInput = Omit<Product, "id">;

export interface Order {
  id: string | number;
  userName: string;
  userEmail: string;
  items: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  address: string;
  transactionUuid?: string;
  createdAt?: string;
}

export type OrderInput = Omit<Order, "id"> & { id?: string | number };

export interface AuthResult {
  success: boolean;
  message?: string;
}

export type ToastType = "success" | "error" | "info";
