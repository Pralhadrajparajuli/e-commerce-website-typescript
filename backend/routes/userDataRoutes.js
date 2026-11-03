const express = require("express");
const User = require("../models/User");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

const sanitizeProduct = (product) => {
  if (
    !product ||
    !Number.isInteger(product.id) ||
    typeof product.title !== "string" ||
    typeof product.price !== "number" ||
    !Number.isFinite(product.price)
  ) {
    return null;
  }

  return {
    id: product.id,
    title: product.title.trim(),
    price: product.price,
    category: typeof product.category === "string" ? product.category : "",
    description:
      typeof product.description === "string" ? product.description : "",
    image: typeof product.image === "string" ? product.image : "",
  };
};

const sanitizeCart = (cart) => {
  if (!Array.isArray(cart)) return null;

  return cart
    .map((item) => {
      const product = sanitizeProduct(item);
      if (!product || !Number.isInteger(item.quantity) || item.quantity < 1) {
        return null;
      }

      return {
        ...product,
        quantity: item.quantity,
        selected: Boolean(item.selected),
        ...(typeof item.selectedSize === "string"
          ? { selectedSize: item.selectedSize }
          : {}),
        ...(typeof item.selectedColor === "string"
          ? { selectedColor: item.selectedColor }
          : {}),
      };
    })
    .filter(Boolean);
};

const sanitizeWishlist = (wishlist) => {
  if (!Array.isArray(wishlist)) return null;
  return wishlist.map(sanitizeProduct).filter(Boolean);
};

router.use(protect);

router.get("/", (req, res) => {
  res.status(200).json({
    cart: req.user.cart || [],
    wishlist: req.user.wishlist || [],
  });
});

router.put("/cart", async (req, res, next) => {
  try {
    const cart = sanitizeCart(req.body.cart);
    if (!cart) {
      return res.status(400).json({ message: "Cart must be an array." });
    }

    req.user.cart = cart;
    await req.user.save();
    res.status(200).json({ cart: req.user.cart });
  } catch (error) {
    next(error);
  }
});

router.put("/wishlist", async (req, res, next) => {
  try {
    const wishlist = sanitizeWishlist(req.body.wishlist);
    if (!wishlist) {
      return res.status(400).json({ message: "Wishlist must be an array." });
    }

    req.user.wishlist = wishlist;
    await req.user.save();
    res.status(200).json({ wishlist: req.user.wishlist });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
