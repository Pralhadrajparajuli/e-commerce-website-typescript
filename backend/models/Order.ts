import { model, Schema } from "mongoose";

export interface OrderRecord {
  id: number;
  userName: string;
  userEmail: string;
  items: unknown[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  address: string;
  transactionUuid: string;
  createdAt: Date;
  hiddenFromUser: boolean;
}

const orderSchema = new Schema<OrderRecord>(
  {
    id: { type: Number, unique: true, required: true },
    userName: { type: String, required: true, trim: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    items: { type: [Schema.Types.Mixed], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    paymentStatus: { type: String, default: "Paid" },
    orderStatus: { type: String, default: "Processing" },
    address: { type: String, default: "" },
    transactionUuid: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    hiddenFromUser: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const Order = model<OrderRecord>("Order", orderSchema);

export default Order;
