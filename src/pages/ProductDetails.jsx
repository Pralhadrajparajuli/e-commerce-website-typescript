import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingCart } from "lucide-react";

import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";
import useToastStore from "../store/toastStore";
import useAuthStore from "../store/authStore";

import { getProductById } from "../api/productApi";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");

  // Zustand: Cart
  const addToCart = useCartStore(
    (state) => state.addToCart
  );

  // Zustand: Wishlist
  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  );

  const isInWishlist = useWishlistStore(
    (state) => state.isInWishlist
  );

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
    queryFn: () => getProductById(id),
    enabled: /^\d+$/.test(id || "") && Number(id) > 0,
  });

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

    addToCart({
      ...product,
      quantity,
      selectedSize,
    });

    showToast("Added to cart", "success");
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

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
        {/* Product Image */}
        <div className="relative flex min-h-[500px] items-center justify-center rounded-2xl bg-gray-100 p-10">
          {productImage ? (
            <img
              src={productImage}
              alt={product.title}
              className="max-h-[450px] w-full object-contain"
            />
          ) : (
            <p className="text-gray-400">
              No image available
            </p>
          )}

          {/* Wishlist */}
          <button
            onClick={handleWishlist}
            aria-label={
              isInWishlist(product.id)
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            className="absolute right-6 top-6 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md hover:bg-gray-100"
          >
            <Heart
              size={24}
              className={
                isInWishlist(product.id)
                  ? "fill-red-500 text-red-500"
                  : "text-gray-700"
              }
            />
          </button>
        </div>

        {/* Product Information */}
        <div className="flex flex-col justify-center">
          <p className="mb-3 text-sm capitalize text-gray-500">
            {product.category}
          </p>

          <h1 className="text-4xl font-bold text-gray-900">
            {product.title}
          </h1>

          {/* Price */}
          <div className="mt-5">
            {isSale ? (
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold text-red-600">
                  ${salePrice.toFixed(2)}
                </span>

                <span className="text-lg text-gray-400 line-through">
                  ${product.price}
                </span>
              </div>
            ) : (
              <span className="text-3xl font-bold text-gray-900">
                ${product.price}
              </span>
            )}
          </div>

          <p className="mt-6 leading-7 text-gray-600">
            {product.description || "No description available."}
          </p>

          {/* Size */}
          <div className="mt-8">
            <h3 className="mb-3 font-semibold">
              Select Size
            </h3>

            <div className="flex gap-3">
              {["S", "M", "L", "XL"].map((size) => (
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
                  setQuantity((q) => q + 1)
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
            className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-4 font-semibold text-white transition hover:bg-gray-800"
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