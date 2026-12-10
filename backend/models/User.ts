import { model, Schema } from "mongoose";

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  googleId?: string;
  address: string;
  cart: unknown[];
  wishlist: unknown[];
}

const userSchema = new Schema<UserRecord>(
  {
    id: { type: Number, unique: true, required: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    googleId: { type: String, unique: true, sparse: true, select: false },
    address: { type: String, default: "" },
    cart: { type: [Schema.Types.Mixed], default: [] },
    wishlist: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

const User = model<UserRecord>("User", userSchema);

export default User;
