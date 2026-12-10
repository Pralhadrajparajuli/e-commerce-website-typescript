import { useEffect, useRef } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import CategoryProducts from "./pages/CategoryProducts";
import Login from "./pages/Login";
import Account, { AccountOrders } from "./pages/Account";
import Checkout from "./pages/Checkout";
import PaymentReturn from "./pages/PaymentReturn";
import Admin from "./pages/Admin";
import Toast from "./components/Toast";

import useAuthStore from "./store/authStore";
import useCartStore from "./store/cartStore";
import useWishlistStore from "./store/wishlistStore";
import useToastStore from "./store/toastStore";
import {
  getGoogleOAuthErrorMessage,
  readGoogleOAuthCallback,
} from "./utils/googleOAuth";

const App = () => {
  const token = useAuthStore((state) => state.token);
  const completeOAuthLogin = useAuthStore((state) => state.completeOAuthLogin);
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.showToast);
  const hydrateCart = useCartStore((state) => state.hydrate);
  const hydrateWishlist = useWishlistStore((state) => state.hydrate);
  const processedOAuthHash = useRef<string | null>(null);

  useEffect(() => {
    const callbackHash = location.hash;
    if (!callbackHash || processedOAuthHash.current === callbackHash) return;

    const callback = readGoogleOAuthCallback(callbackHash);
    if (!callback) return;

    processedOAuthHash.current = callbackHash;
    window.history.replaceState(
      window.history.state,
      "",
      `${location.pathname}${location.search}`,
    );

    if ("error" in callback) {
      showToast(getGoogleOAuthErrorMessage(callback.error), "error");
      return;
    }

    void completeOAuthLogin(callback.token).then((result) => {
      if (!result.success) {
        showToast(result.message || "Google sign-in failed.", "error");
        return;
      }

      navigate("/", { replace: true });
      showToast("Signed in with Google.");
    });
  }, [
    completeOAuthLogin,
    location.hash,
    location.pathname,
    location.search,
    navigate,
    showToast,
  ]);

  useEffect(() => {
    if (!token) {
      useCartStore.getState().clear();
      useWishlistStore.getState().clear();
      return;
    }

    if (location.pathname === "/payment/return") return;

    Promise.all([hydrateCart(), hydrateWishlist()]);
  }, [token, hydrateCart, hydrateWishlist, location.pathname]);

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
        <Route path="/payment/return" element={<PaymentReturn />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/payment" element={<Navigate to="/checkout" replace />} />
      </Routes>

      <Footer />
      <Toast />
    </>
  );
};

export default App;
