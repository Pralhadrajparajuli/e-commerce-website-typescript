import { model, Schema } from "mongoose";

interface UserOrderViewRecord {
  orderId: number;
  userEmail: string;
  hidden: boolean;
}

const userOrderViewSchema = new Schema<UserOrderViewRecord>(
  {
    orderId: { type: Number, required: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    hidden: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userOrderViewSchema.index({ orderId: 1, userEmail: 1 }, { unique: true });

const UserOrderView = model<UserOrderViewRecord>(
  "UserOrderView",
  userOrderViewSchema,
);

export default UserOrderView;
