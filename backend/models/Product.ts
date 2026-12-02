import { model, Schema } from "mongoose";

export interface ProductRecord {
  id?: number;
  title: string;
  price: number;
  category: string;
  description: string;
  image: string;
  colors: string[];
  sizes: string[];
  stock: number | null;
  soldCount: number;
}

const productSchema = new Schema<ProductRecord>(
  {
    id: { type: Number, unique: true },
    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    colors: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    stock: { type: Number, min: 0, default: null },
    soldCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

const Product = model<ProductRecord>("Product", productSchema);

export default Product;
