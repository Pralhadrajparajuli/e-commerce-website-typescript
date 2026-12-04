import { useState, useEffect } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";

import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingCart } from "lucide-react";

import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";
import useToastStore from "../store/toastStore";
import useAuthStore from "../store/authStore";

import { getProducts } from "../api/productApi";
import type { Product } from "../types";
import { formatNpr } from "../utils/currency";

interface ProductsProps {
  saleOnly?: boolean;
}

const Products = ({ saleOnly = false }: ProductsProps) => {
  const [currentPage, setCurrentPage] = useState(1);

  const { category } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const searchText = searchParams.get("search") || "";

  // Zustand: Cart
  const addToCart = useCartStore(
    (state) => state.addToCart
  );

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

  const productsPerPage = 9;
  const saleProductIds = [1, 3, 5, 7, 9];

  // Fetch products from the MongoDB backend
  const {
    data: products = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [category, searchText, saleOnly]);

  // Filter products by category
  let filteredProducts = products.filter(
    (product) =>
      Number.isInteger(product.id) && product.id > 0
  );

  if (category) {
    filteredProducts = filteredProducts.filter(
      (product) =>
        product.category?.toLowerCase() ===
        category.toLowerCase()
    );
  }

  // Filter products by search
  if (searchText) {
    filteredProducts = filteredProducts.filter(
      (product) =>
        product.title
          ?.toLowerCase()
          .includes(searchText.toLowerCase())
    );
  }

  // Filter sale products
  if (saleOnly) {
    filteredProducts = filteredProducts.filter(
      (product) => saleProductIds.includes(product.id)
    );
  }

  // Pagination
  const totalPages = Math.ceil(
    filteredProducts.length / productsPerPage
  );

  const startIndex = (currentPage - 1) * productsPerPage;

  const currentProducts = filteredProducts.slice(
    startIndex,
    startIndex + productsPerPage
  );

  // Add to cart
  const handleAddToCart = (product: Product) => {
    if (!user) {
      showToast(
        "Please login to add products to cart",
        "error"
      );

      navigate("/login");
      return;
    }

    addToCart(product);

    showToast("Added to cart", "success");
  };

  // Add or remove wishlist item
  const handleWishlist = (product: Product) => {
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

  // Loading state
  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="py-10 text-center text-gray-500">
          Loading products...
        </p>
      </section>
    );
  }

  // Error state
  if (isError) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="py-10 text-center text-red-500">
          {error.message || "Failed to load products."}
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold text-gray-900 sm:mb-8 sm:text-3xl">
        {category
          ? category.charAt(0).toUpperCase() +
            category.slice(1)
          : saleOnly
          ? "Sale"
          : "All Products"}
      </h1>

      {/* Products */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {currentProducts.map((product) => {
          const isSale = saleProductIds.includes(product.id);

          const salePrice = isSale
            ? product.price * 0.8
            : product.price;

          const productImage =
            product.image ||
            product.thumbnail ||
            product.images?.[0] ||
            "";

          return (
            <div key={product.id} className="group">
              {/* Image */}
              <div className="relative">
                <Link to={`/product/${product.id}`}>
                  <div className="h-56 overflow-hidden rounded-2xl bg-gray-100 p-4 sm:h-72 sm:p-6 lg:h-80">
                    {productImage ? (
                      <img
                        src={productImage}
                        alt={product.title}
                        className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-400">
                        No image available
                      </div>
                    )}
                  </div>
                </Link>

                {/* Wishlist */}
                <button
                  onClick={() => handleWishlist(product)}
                  aria-label={
                    wishlist.some((item) => item.id === product.id)
                      ? "Remove from wishlist"
                      : "Add to wishlist"
                  }
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition hover:bg-gray-100"
                >
                  <Heart
                    size={20}
                    className={
                      wishlist.some((item) => item.id === product.id)
                        ? "fill-red-500 text-red-500"
                        : "text-gray-700"
                    }
                  />
                </button>

                {/* Add to Cart */}
                <button
                  onClick={() => handleAddToCart(product)}
                  className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black px-3 py-2 text-xs font-semibold text-white shadow-lg transition-all duration-300 hover:bg-gray-800 sm:bottom-4 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
                >
                  <ShoppingCart size={17} />
                  Add to Cart
                </button>
              </div>

              {/* Product Information */}
              <Link to={`/product/${product.id}`}>
                <h3 className="mt-4 line-clamp-2 text-base font-semibold text-gray-900 transition group-hover:text-blue-600">
                  {product.title}
                </h3>

                <div className="mt-2">
                  {isSale ? (
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-red-600">
                        {formatNpr(salePrice)}
                      </span>

                      <span className="text-sm text-gray-400 line-through">
                        {formatNpr(product.price)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-lg font-bold text-gray-900">
                      {formatNpr(product.price)}
                    </p>
                  )}
                </div>
              </Link>
            </div>
          );
        })}
      </div>

      {/* No Products */}
      {currentProducts.length === 0 && (
        <p className="py-10 text-center text-gray-500">
          No products found.
        </p>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex justify-center gap-2">
          {Array.from(
            { length: totalPages },
            (_, index) => index + 1
          ).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`rounded-lg px-4 py-2 ${
                currentPage === page
                  ? "bg-black text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default Products;