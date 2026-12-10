import "dotenv/config";
import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import mongoose from "mongoose";
import cors from "cors";
import Product from "./models/Product";
import type { ProductRecord } from "./models/Product";
import authRoutes from "./routes/authRoutes";
import userDataRoutes from "./routes/userDataRoutes";
import orderRoutes from "./routes/orderRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import googleOAuthRoutes from "./oauth/googleOAuthRoutes";
import adminRoutes from "./routes/adminRoutes";

interface ProductInput {
  title: string;
  price: number;
  category: string;
  description?: unknown;
  image?: unknown;
  thumbnail?: unknown;
  colors?: unknown;
  sizes?: unknown;
  stock?: unknown;
  soldCount?: unknown;
}

const app = express();
const PORT = process.env.PORT || 5001;
const isUnknownArray = (value: unknown): value is unknown[] =>
  Array.isArray(value);

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/oauth", googleOAuthRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/user-data", userDataRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/orders", orderRoutes);

app.use(((req, _res, next) => {
  console.log(req.method, req.url);
  next();
}) satisfies RequestHandler);

const isValidProduct = (value: unknown): value is ProductInput => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const product = value as Record<string, unknown>;
  return (
    typeof product.title === "string" &&
    product.title.trim().length > 0 &&
    typeof product.price === "number" &&
    Number.isFinite(product.price) &&
    product.price > 0 &&
    typeof product.category === "string" &&
    product.category.trim().length > 0
  );
};

const getNextProductId = async (): Promise<number> => {
  const products = await Product.find({}, { id: 1 }).lean();
  const highestId = products.reduce((maxId, product) => {
    return typeof product.id === "number" &&
      Number.isInteger(product.id) &&
      product.id > 0
      ? Math.max(maxId, product.id)
      : maxId;
  }, 0);

  return highestId + 1;
};

app.get("/", (_req, res) => {
  res.send("Welcome to my E-commerce Backend!");
});

app.post("/api/products/migrate-ids", async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ _id: 1 });
    const highestId = products.reduce((maxId, product) => {
      return typeof product.id === "number" &&
        Number.isInteger(product.id) &&
        product.id > 0
        ? Math.max(maxId, product.id)
        : maxId;
    }, 0);

    let nextId = highestId + 1;
    let updatedCount = 0;

    for (const product of products) {
      if (
        typeof product.id !== "number" ||
        !Number.isInteger(product.id) ||
        product.id < 1
      ) {
        product.set("id", nextId);
        await product.save();
        nextId++;
        updatedCount++;
      }
    }

    res.status(200).json({
      message: "Product ID migration completed successfully!",
      updatedCount,
    });
  } catch (error: unknown) {
    next(error);
  }
});

app.get("/api/products", async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ id: 1 });
    res.status(200).json(products);
  } catch (error: unknown) {
    next(error);
  }
});

const getProduct: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ message: "Product ID must be a positive number." });
      return;
    }

    const product = await Product.findOne({ id });
    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    res.status(200).json(product);
  } catch (error: unknown) {
    next(error);
  }
};

app.get("/api/products/:id", getProduct);

const addProducts: RequestHandler<ParamsDictionary, unknown, unknown> = async (
  req,
  res,
  next,
) => {
  try {
    const data: unknown = req.body;
    const newProducts: unknown[] = isUnknownArray(data) ? data : [data];

    if (newProducts.length === 0 || !newProducts.every(isValidProduct)) {
      res.status(400).json({
        message:
          "Provide products with a valid title, positive numeric price, and category.",
      });
      return;
    }

    let nextId = await getNextProductId();
    const productsToSave: ProductRecord[] = newProducts.map((value) => {
      if (!isValidProduct(value)) {
        throw new Error("Invalid product.");
      }

      const product = value;
      const colors = isUnknownArray(product.colors)
        ? product.colors.filter((color): color is string => typeof color === "string")
        : [];
      const sizes = isUnknownArray(product.sizes)
        ? product.sizes.filter((size): size is string => typeof size === "string")
        : [];
      return {
        id: nextId++,
        title: product.title.trim(),
        price: product.price,
        category: product.category.trim(),
        description:
          typeof product.description === "string" ? product.description : "",
        image:
          typeof product.image === "string"
            ? product.image
            : typeof product.thumbnail === "string"
              ? product.thumbnail
              : "",
        colors,
        sizes,
        stock:
          typeof product.stock === "number" &&
          Number.isInteger(product.stock) &&
          product.stock >= 0
            ? product.stock
            : null,
        soldCount:
          typeof product.soldCount === "number" &&
          Number.isInteger(product.soldCount) &&
          product.soldCount >= 0
            ? product.soldCount
            : 0,
      };
    });

    const addedProducts = await Product.insertMany(productsToSave);
    res.status(201).json({
      message: "Product(s) added successfully!",
      products: addedProducts,
    });
  } catch (error: unknown) {
    next(error);
  }
};

app.post("/api/products", addProducts);

const updateProduct: RequestHandler<ParamsDictionary, unknown, unknown> = async (
  req,
  res,
  next,
) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ message: "Product ID must be a positive number." });
      return;
    }

    if (!isValidProduct(req.body)) {
      res.status(400).json({
        message: "Valid title, positive numeric price, and category are required.",
      });
      return;
    }

    const product = req.body;
    const updatedProduct = await Product.findOneAndUpdate(
      { id },
      {
        title: product.title.trim(),
        price: product.price,
        category: product.category.trim(),
        description:
          typeof product.description === "string" ? product.description : "",
        image:
          typeof product.image === "string"
            ? product.image
            : typeof product.thumbnail === "string"
              ? product.thumbnail
              : "",
        colors: isUnknownArray(product.colors)
          ? product.colors.filter((color): color is string => typeof color === "string")
          : [],
        sizes: isUnknownArray(product.sizes)
          ? product.sizes.filter((size): size is string => typeof size === "string")
          : [],
        stock:
          typeof product.stock === "number" &&
          Number.isInteger(product.stock) &&
          product.stock >= 0
            ? product.stock
            : null,
        soldCount:
          typeof product.soldCount === "number" &&
          Number.isInteger(product.soldCount) &&
          product.soldCount >= 0
            ? product.soldCount
            : 0,
      },
      { new: true, runValidators: true },
    );

    if (!updatedProduct) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    res.status(200).json({
      message: "Product updated successfully!",
      product: updatedProduct,
    });
  } catch (error: unknown) {
    next(error);
  }
};

app.put("/api/products/:id", updateProduct);

const deleteProduct: RequestHandler = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "Invalid product ID" });
      return;
    }

    const deletedProduct = await Product.findOneAndDelete({ id });
    if (!deletedProduct) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    res.status(200).json({
      message: "Product deleted successfully",
      product: deletedProduct,
    });
  } catch (error: unknown) {
    res.status(500).json({
      message:
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
          ? error.message
          : undefined,
    });
  }
};

app.delete("/api/products/:id", deleteProduct);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found." });
});

const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  void _next;
  console.error(error);
  const errorRecord =
    typeof error === "object" && error !== null
      ? (error as Record<string, unknown>)
      : {};

  if (
    error instanceof SyntaxError &&
    errorRecord.status === 400 &&
    "body" in errorRecord
  ) {
    res.status(400).json({ message: "Invalid JSON in request body." });
    return;
  }

  if (errorRecord.name === "ValidationError") {
    res.status(400).json({
      message:
        typeof errorRecord.message === "string"
          ? errorRecord.message
          : "Validation failed.",
    });
    return;
  }

  if (errorRecord.code === 11000) {
    res.status(409).json({
      message: "A product with this ID already exists.",
    });
    return;
  }

  res.status(500).json({ message: "Something went wrong on the server." });
};

app.use(handleError);

mongoose
  .connect(process.env.MONGODB_URI!)
  .then(() => {
    console.log("MongoDB connected successfully!");
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((error: unknown) => {
    console.error(
      "MongoDB connection failed:",
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  });
