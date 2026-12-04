import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingCart } from "lucide-react";

import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";
import useToastStore from "../store/toastStore";
import useAuthStore from "../store/authStore";

import { getProductById } from "../api/productApi";
import type { CartItem } from "../types";
import { formatNpr } from "../utils/currency";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const editCartItem = (
    location.state as { editCartItem?: CartItem } | null
  )?.editCartItem;

  const [quantity, setQuantity] = useState(editCartItem?.quantity || 1);
  const [selectedSize, setSelectedSize] = useState(editCartItem?.selectedSize || "");
  const [selectedColor, setSelectedColor] = useState(editCartItem?.selectedColor || "");

  // Zustand: Cart
  const addToCart = useCartStore(
    (state) => state.addToCart
  );
  const updateCartItem = useCartStore((state) => state.updateCartItem);

  // Zustand: Wishlist
  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  );

  const wishlist = useWishlistStore((state) => state.wishlist);

  // Zustand: Toast
  const showToast = useToastStore(
    (state) => state.showToast
  );

  // Zustand: Authentication
  const user = useAuthStore(
    (state) => state.user
  );

  const saleProductIds = [1, 3, 5, 7, 9];

  // Fetch product by numeric ID from MongoDB
  const {
    data: product,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["products", Number(id)],
    queryFn: () => getProductById(id ?? ""),
    enabled: /^\d+$/.test(id || "") && Number(id) > 0,
  });

  const isInWishlist = wishlist.some((item) => item.id === product?.id);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p>Loading product...</p>
      </div>
    );
  }

  // Product not found or request failed
  if (isError || !product) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-gray-500">
          Product not found.
        </p>
      </div>
    );
  }

  const isSale = saleProductIds.includes(product.id);

  const salePrice = isSale
    ? product.price * 0.8
    : product.price;

  const productImage =
    product.image ||
    product.thumbnail ||
    product.images?.[0] ||
    "";

  // Add to cart
  const handleAddToCart = () => {
    if (!user) {
      showToast(
        "Please login to add products to cart",
        "error"
      );

      navigate("/login");
      return;
    }

    if (hasStockData && quantity > stock) {
      showToast("Requested quantity exceeds available inventory.", "error");
      return;
    }

    const updatedProduct = { ...product, selectedSize, selectedColor };
    if (editCartItem) {
      updateCartItem(editCartItem, updatedProduct, quantity);
    } else {
      addToCart(updatedProduct, quantity);
    }

    showToast(editCartItem ? "Cart item updated" : "Added to cart", "success");
  };

  // Add or remove wishlist item
  const handleWishlist = () => {
    if (!user) {
      showToast(
        "Please login to add products to wishlist",
        "error"
      );

      navigate("/login");
      return;
    }

  toggleWishlist(product);
  };

  const clothingCategory = product.category?.toLowerCase();
  const availableSizes =
    (product.sizes?.length ?? 0) > 0
      ? product.sizes ?? []
      : ["men's clothing", "women's clothing"].includes(clothingCategory)
        ? ["S", "M", "L", "XL"]
        : [];
  const availableColors = product.colors || [];
  const hasStockData =
    product.stock !== null && Number.isFinite(product.stock);
  const stock = hasStockData ? Number(product.stock) : Infinity;
  const isAvailable = !hasStockData || stock > 0;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
        {/* Product Image */}
        <div>
          <div className="relative flex min-h-[300px] items-center justify-center rounded-2xl bg-gray-100 p-5 sm:min-h-[400px] sm:p-8 lg:min-h-[500px] lg:p-10">
            {productImage ? (
              <img
                src={productImage}
                alt={product.title}
                className="max-h-[450px] w-full object-contain"
              />
            ) : (
              <p className="text-gray-400">No image available</p>
            )}

            {/* Wishlist */}
            <button
              onClick={handleWishlist}
              aria-label={
                isInWishlist
                  ? "Remove from wishlist"
                  : "Add to wishlist"
              }
              className="absolute right-6 top-6 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md hover:bg-gray-100"
            >
              <Heart
                size={24}
                className={
                  isInWishlist
                    ? "fill-red-500 text-red-500"
                    : "text-gray-700"
                }
              />
            </button>
          </div>

          {availableColors.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-3 font-semibold">Available Colors</h3>
              <div className="flex flex-wrap gap-4">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    aria-label={`Select ${color} color`}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                      selectedColor === color
                        ? "border-black ring-2 ring-black"
                        : "border-gray-300"
                    }`}
                  >
                    <span
                      className="h-6 w-6 rounded-full border border-gray-300"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm">{color}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-col justify-center">
          <p className="mb-3 text-sm capitalize text-gray-500">
            {product.category}
          </p>

          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            {product.title}
          </h1>

          {/* Price */}
          <div className="mt-5">
            {isSale ? (
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold text-red-600">
                  {formatNpr(salePrice)}
                </span>

                <span className="text-lg text-gray-400 line-through">
                  {formatNpr(product.price)}
                </span>
              </div>
            ) : (
              <span className="text-3xl font-bold text-gray-900">
                {formatNpr(product.price)}
              </span>
            )}
          </div>

          {product.description && (
            <p className="mt-6 leading-7 text-gray-600">
              {product.description}
            </p>
          )}

          {/* Options */}
          {availableSizes.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-3 font-semibold">Select Size</h3>

              <div className="flex flex-wrap gap-3">
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-lg border px-5 py-2 ${
                      selectedSize === size
                        ? "border-black bg-black text-white"
                        : "border-gray-300 hover:border-black"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex gap-5 text-sm">
            <span
              className={
                isAvailable
                  ? "font-semibold text-green-600"
                  : "font-semibold text-red-600"
              }
            >
              {isAvailable ? "Available" : "Unavailable"}
            </span>
          </div>

          {/* Quantity */}
          <div className="mt-8">
            <h3 className="mb-3 font-semibold">
              Quantity
            </h3>

            <div className="flex w-fit items-center rounded-lg border">
              <button
                onClick={() =>
                  setQuantity((q) => Math.max(1, q - 1))
                }
                className="px-4 py-2 text-lg"
              >
                −
              </button>

              <span className="px-4">
                {quantity}
              </span>

              <button
                onClick={() =>
                  setQuantity((q) => {
                    const nextQuantity = q + 1;

                    if (hasStockData && nextQuantity > stock) {
                      showToast(
                        "Requested quantity exceeds available inventory.",
                        "error",
                      );
                      return q;
                    }

                    return nextQuantity;
                  })
                }
                className="px-4 py-2 text-lg"
              >
                +
              </button>
            </div>
          </div>

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            disabled={hasStockData && (stock === 0 || quantity > stock)}
            className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-4 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            <ShoppingCart size={20} />
            Add to Cart
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProductDetails;