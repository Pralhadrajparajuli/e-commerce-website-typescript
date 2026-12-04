import type { Order } from "../types";

export interface PaymentItemInput {
  id: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

export type PaymentProvider = "esewa" | "khalti";

export type PaymentInitiation =
  | {
      provider: "esewa";
      formUrl: string;
      fields: Record<string, string>;
    }
  | {
      provider: "khalti";
      reference: string;
      paymentUrl: string;
    };

const API_URL = "http://localhost:5001/api/payments";

const getErrorMessage = (data: unknown): string | undefined =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : undefined;

const post = async <T>(path: string, body: unknown): Promise<T> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(getErrorMessage(data) || "Payment request failed.");
  }

  return data as T;
};

export const initiatePayment = (
  provider: PaymentProvider,
  items: PaymentItemInput[],
) => post<PaymentInitiation>(`/${provider}/initiate`, { items });

export const verifyPayment = (
  provider: PaymentProvider,
  body: { reference?: string; data?: string; pidx?: string },
) => post<Order>(`/${provider}/verify`, body);

