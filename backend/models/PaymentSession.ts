import { model, Schema } from "mongoose";

export type PaymentProvider = "esewa" | "khalti";

export interface PaymentItem {
  id: number;
  title: string;
  price: number;
  category: string;
  image: string;
  quantity: number;
  selected: boolean;
  selectedColor?: string;
  selectedSize?: string;
}

export interface PaymentSessionRecord {
  reference: string;
  userId: string;
  provider: PaymentProvider;
  items: PaymentItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status: "pending" | "processing" | "completed" | "failed";
  providerPaymentId?: string;
  orderId?: number;
}

const paymentItemSchema = new Schema<PaymentItem>({
  id: { type: Number, required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  image: { type: String, required: true },
  quantity: { type: Number, required: true },
  selected: { type: Boolean, required: true },
  selectedColor: { type: String },
  selectedSize: { type: String },
});

const paymentSessionSchema = new Schema<PaymentSessionRecord>(
  {
    reference: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    provider: { type: String, enum: ["esewa", "khalti"], required: true },
    items: { type: [paymentItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
      required: true,
    },
    providerPaymentId: { type: String, sparse: true, unique: true },
    orderId: { type: Number },
  },
  { timestamps: true },
);

const PaymentSession = model<PaymentSessionRecord>(
  "PaymentSession",
  paymentSessionSchema,
);

export default PaymentSession;
