import { Router, type RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import protect from "../middleware/authMiddleware";

interface SanitizedProduct {
  id: number;
  title: string;
  price: number;
  category: string;
  description: string;
  image: string;
}

interface CartProduct extends SanitizedProduct {
  quantity: number;
  selected: boolean;
  selectedSize?: string;
  selectedColor?: string;
}

type Body = Record<string, unknown>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUnknownArray = (value: unknown): value is unknown[] =>
  Array.isArray(value);

const sanitizeProduct = (value: unknown): SanitizedProduct | null => {
  if (
    !isRecord(value) ||
    !Number.isInteger(value.id) ||
    typeof value.id !== "number" ||
    typeof value.title !== "string" ||
    typeof value.price !== "number" ||
    !Number.isFinite(value.price)
  ) {
    return null;
  }

  return {
    id: value.id,
    title: value.title.trim(),
    price: value.price,
    category: typeof value.category === "string" ? value.category : "",
    description:
      typeof value.description === "string" ? value.description : "",
    image: typeof value.image === "string" ? value.image : "",
  };
};

const sanitizeCart = (value: unknown): CartProduct[] | null => {
  if (!isUnknownArray(value)) return null;

  const cart: CartProduct[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const product = sanitizeProduct(item);
    if (
      !product ||
      !Number.isInteger(item.quantity) ||
      typeof item.quantity !== "number" ||
      item.quantity < 1
    ) {
      continue;
    }

    cart.push({
      ...product,
      quantity: item.quantity,
      selected: Boolean(item.selected),
      ...(typeof item.selectedSize === "string"
        ? { selectedSize: item.selectedSize }
        : {}),
      ...(typeof item.selectedColor === "string"
        ? { selectedColor: item.selectedColor }
        : {}),
    });
  }
  return cart;
};

const sanitizeWishlist = (value: unknown): SanitizedProduct[] | null => {
  if (!isUnknownArray(value)) return null;

  return value
    .map(sanitizeProduct)
    .filter((product): product is SanitizedProduct => product !== null);
};

const router = Router();

router.use(protect);

router.get("/", (req, res) => {
  const user = req.user;
  if (!user) {
    res.status(401).json({ message: "Not authorized." });
    return;
  }

  res.status(200).json({
    cart: user.cart || [],
    wishlist: user.wishlist || [],
  });
});

const updateCart: RequestHandler<ParamsDictionary, unknown, Body> = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const cart = sanitizeCart(req.body.cart);
    if (!cart) {
      res.status(400).json({ message: "Cart must be an array." });
      return;
    }

    user.cart = cart;
    await user.save();
    res.status(200).json({ cart: user.cart });
  } catch (error: unknown) {
    next(error);
  }
};

const updateWishlist: RequestHandler<ParamsDictionary, unknown, Body> = async (
  req,
  res,
  next,
) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const wishlist = sanitizeWishlist(req.body.wishlist);
    if (!wishlist) {
      res.status(400).json({ message: "Wishlist must be an array." });
      return;
    }

    user.wishlist = wishlist;
    await user.save();
    res.status(200).json({ wishlist: user.wishlist });
  } catch (error: unknown) {
    next(error);
  }
};

router.put("/cart", updateCart);
router.put("/wishlist", updateWishlist);

export default router;
