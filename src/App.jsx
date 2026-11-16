import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import Payment from "./components/Payment";

import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import CategoryProducts from "./pages/CategoryProducts";
import Login from "./pages/Login";
import Account, { AccountOrders } from "./pages/Account";
import Checkout from "./pages/Checkout";
import Admin from "./pages/Admin";
import Toast from "./components/Toast";

import useAuthStore from "./store/authStore";
import useCartStore from "./store/cartStore";
import useWishlistStore from "./store/wishlistStore";

const App = () => {
  const token = useAuthStore((state) => state.token);
  const hydrateCart = useCartStore((state) => state.hydrate);
  const hydrateWishlist = useWishlistStore((state) => state.hydrate);

  useEffect(() => {
    if (!token) {
      useCartStore.getState().clear();
      useWishlistStore.getState().clear();
      return;
    }

    Promise.all([hydrateCart(), hydrateWishlist()]);
  }, [token, hydrateCart, hydrateWishlist]);

  return (
    <>
      <Header />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/category/:category" element={<CategoryProducts />} />
        <Route path="/sale" element={<Products saleOnly={true} />} />
        <Route path="/products/:category" element={<Products />} />
        <Route path="/login" element={<Login />} />
        <Route path="/account" element={<Account />} />
        <Route path="/account/orders" element={<AccountOrders />} />
        <Route path="/account/orders/cancelled" element={<AccountOrders />} />
        <Route path="/account/orders/completed" element={<AccountOrders />} />
        <Route path="/account/orders/history" element={<AccountOrders />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/payment" element={<Payment />} />
      </Routes>

      <Footer />
      <Toast />
    </>
  );
};

export default App;
