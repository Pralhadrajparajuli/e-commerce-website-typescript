import { useState } from "react";
import {
  Search,
  Heart,
  ShoppingCart,
  User,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";
import useAuthStore from "../store/authStore";

import CartDrawer from "./CartDrawer";
import WishlistDrawer from "./WishlistDrawer";
import { useQuery } from "@tanstack/react-query";
import { getProducts } from "../api/productApi";
import type { FormEvent } from "react";

const Header = () => {
  // Cart data from Zustand
  const cart = useCartStore((state) => state.cart);

  // Calculate total cart quantity
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  // Fetch products from MongoDB
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  // Get unique categories from the products
  const categories = [
    ...new Set(products.map((product) => product.category).filter(Boolean)),
  ];

  // Wishlist data from Zustand
  const wishlist = useWishlistStore((state) => state.wishlist);
  const wishlistCount = wishlist.length;

  // Authentication data from Zustand
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // Drawer states
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  // Product dropdown
  const [productsOpen, setProductsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // User dropdown
  const [userOpen, setUserOpen] = useState(false);

  // Search
  const [searchText, setSearchText] = useState("");

  const navigate = useNavigate();

  // Search submit
  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (searchText.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchText.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  // Logout
  const handleLogout = () => {
    logout();
    setUserOpen(false);
    navigate("/");
  };

  return (
    <>
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-8 lg:py-4">
          {/* Logo */}
          <Link to="/" className="order-0 flex shrink-0 items-center gap-2">
            <img
              src="/src/assets/logo.svg"
              alt="TechStore Logo"
              className="h-14 w-24 object-contain lg:h-20 lg:w-30"
            />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
            className="order-1 rounded-lg border p-2 lg:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Navbar */}
          <nav
            aria-label="Main navigation"
            className={`${mobileMenuOpen ? "flex" : "hidden"} order-4 w-full flex-col items-stretch gap-1 border-t pt-2 text-sm font-semibold lg:order-none lg:flex lg:w-auto lg:flex-row lg:items-center lg:gap-7 lg:border-0 lg:pt-0 lg:text-base`}
          >
            {/* Home */}
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap rounded px-2 py-2 hover:text-blue-600 lg:px-0"
            >
              Home
            </Link>

            {/* Products Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProductsOpen(!productsOpen)}
                className="flex w-full items-center gap-1 whitespace-nowrap rounded px-2 py-2 text-left hover:text-blue-600 lg:w-auto lg:px-0"
              >
                Products
                <ChevronDown
                  size={17}
                  className={`transition-transform ${
                    productsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {productsOpen && (
                <div className="absolute left-0 top-full z-50 mt-3 w-56 rounded-lg border bg-white py-2 shadow-lg">
                  {categories.length > 0 ? (
                    categories.map((category) => (
                      <Link
                        key={category}
                        to={`/products/${encodeURIComponent(category)}`}
                        onClick={() => {
                          setProductsOpen(false);
                          setMobileMenuOpen(false);
                        }}
                        className="block px-4 py-3 capitalize hover:bg-gray-100 hover:text-blue-600"
                      >
                        {category}
                      </Link>
                    ))
                  ) : (
                    <p className="px-4 py-3 text-sm text-gray-500">
                      No categories available
                    </p>
                  )}

                  <div className="mt-2 border-t pt-2">
                    <Link
                      to="/products"
                      onClick={() => {
                        setProductsOpen(false);
                        setMobileMenuOpen(false);
                      }}
                      className="block px-4 py-3 font-semibold hover:bg-gray-100 hover:text-blue-600"
                    >
                      View All Products
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Shop */}
            <Link
              to="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap rounded px-2 py-2 hover:text-blue-600 lg:px-0"
            >
              Shop
            </Link>

            {/* Sale */}
            <Link
              to="/sale"
              onClick={() => setMobileMenuOpen(false)}
              className="whitespace-nowrap rounded px-2 py-2 hover:text-blue-600 lg:px-0"
            >
              Sale
            </Link>
          </nav>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            className="order-3 flex w-full items-center rounded-lg border px-3 py-2 lg:order-none lg:ml-auto lg:w-64"
          >
            <Search size={20} />

            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search products..."
              className="ml-2 w-full text-sm outline-none"
            />
          </form>

          {/* Icons */}
          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-none lg:ml-0 lg:gap-3">
            {/* Wishlist */}
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Open wishlist"
              className="relative rounded-lg border p-2 transition hover:bg-gray-100 hover:text-blue-600 sm:p-2.5"
            >
              <Heart size={22} />

              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-semibold text-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="relative rounded-lg border p-2 transition hover:bg-gray-100 hover:text-blue-600 sm:p-2.5"
            >
              <ShoppingCart size={22} />

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-black text-xs font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserOpen(!userOpen)}
                aria-label="Open user menu"
                className="rounded-lg border p-2 transition hover:bg-gray-100 hover:text-blue-600 sm:p-2.5"
              >
                <User size={22} />
              </button>

              {userOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-52 rounded-lg border bg-white py-2 shadow-lg">
                  {user ? (
                    <>
                      <div className="border-b px-4 py-3">
                        <p className="text-xs text-gray-500">Signed in as</p>

                        <p className="font-semibold">{user.name}</p>
                      </div>

                      <Link
                        to="/account"
                        onClick={() => setUserOpen(false)}
                        className="block px-4 py-3 hover:bg-gray-100"
                      >
                        My Account
                      </Link>

                      <Link
                        to="/account/orders"
                        onClick={() => setUserOpen(false)}
                        className="block px-4 py-3 hover:bg-gray-100"
                      >
                        My Orders
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full px-4 py-3 text-left text-red-500 hover:bg-gray-100"
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setUserOpen(false)}
                        className="block px-4 py-3 hover:bg-gray-100 hover:text-blue-600"
                      >
                        Sign In
                      </Link>

                      <Link
                        to="/login"
                        onClick={() => setUserOpen(false)}
                        className="block px-4 py-3 hover:bg-gray-100 hover:text-blue-600"
                      >
                        Register
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Cart Drawer */}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
      />
    </>
  );
};

export default Header;
