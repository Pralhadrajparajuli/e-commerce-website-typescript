import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { getProducts } from "../api/productApi";

import type { Product } from "../types";

const Footer = () => {
  // Fetch products from MongoDB using TanStack Query
  const {
    data: products = [],
    isError,
  } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  // Get unique categories from products
  const categories = [
    ...new Set(
      products
        .map((product) => product.category)
        .filter(Boolean)
    ),
  ];

  // Format category names for display
  const formatCategory = (category: Product["category"]) => {
    return category
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  return (
    <footer className="mt-16 bg-gray-900 text-white">
      {/* Main Footer */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:grid-cols-2 lg:grid-cols-4">
        {/* About */}
        <div>
          <h2 className="text-2xl font-bold">TechStore</h2>

          <p className="mt-4 max-w-xs text-sm leading-6 text-gray-400">
            Your one-stop online store for quality products at great prices.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-lg font-semibold">Quick Links</h3>

          <div className="mt-4 flex flex-col gap-3 text-sm text-gray-400">
            <Link to="/" className="hover:text-white">
              Home
            </Link>

            <Link to="/products" className="hover:text-white">
              Shop
            </Link>

            <Link to="/sale" className="hover:text-white">
              Sale
            </Link>
          </div>
        </div>

        {/* Dynamic Categories */}
        <div>
          <h3 className="text-lg font-semibold">Categories</h3>

          <div className="mt-4 flex flex-col gap-3 text-sm text-gray-400">
            {isError ? (
              <p>Unable to load categories.</p>
            ) : categories.length > 0 ? (
              categories.map((category) => (
                <Link
                  key={category}
                  to={`/products/${encodeURIComponent(category)}`}
                  className="hover:text-white"
                >
                  {formatCategory(category)}
                </Link>
              ))
            ) : (
              <p>Loading categories...</p>
            )}
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="text-lg font-semibold">Contact Us</h3>

          <div className="mt-4 space-y-4 text-sm text-gray-400">
            <p>Kathmandu, Nepal</p>

            <p>+977 9800000000</p>

            <p>support@techstore.com</p>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="border-t border-gray-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-5 text-sm text-gray-500 md:flex-row">
          <p>© 2026 TechStore. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;