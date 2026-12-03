import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Checkout from "./Checkout";
import useAuthStore from "../store/authStore";
import useCartStore from "../store/cartStore";
import { saveOrder } from "../api/orderApi";
import type { CartItem, Order, User } from "../types";

jest.mock("../api/orderApi", () => ({
  saveOrder: jest.fn(),
}));

const cartItem: CartItem = {
  id: 1,
  title: "Test product",
  price: 24.99,
  category: "test",
  image: "https://example.com/product.jpg",
  quantity: 1,
  selected: true,
};

const checkoutUser: User = {
  name: "Taylor",
  email: "taylor@example.com",
  address: "123 Main Street",
};

const savedOrder: Order = {
  id: 900,
  userName: checkoutUser.name,
  userEmail: checkoutUser.email,
  items: [cartItem],
  subtotal: 24.99,
  deliveryCharge: 10,
  total: 34.99,
  paymentMethod: "eSewa",
  paymentStatus: "Paid",
  orderStatus: "Processing",
  address: checkoutUser.address || "",
};

const renderCheckout = () =>
  render(
    <MemoryRouter initialEntries={["/checkout"]}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("Checkout", () => {
  beforeEach(() => {
    localStorage.removeItem("token");
    useCartStore.setState({ cart: [] });
    useAuthStore.setState({ user: null, token: null });
    jest.mocked(saveOrder).mockReset();
  });

  afterEach(() => {
    cleanup();
    jest.useRealTimers();
    useCartStore.setState({ cart: [] });
    useAuthStore.setState({ user: null, token: null });
  });

  it("shows a prompt when there are no selected products", () => {
    renderCheckout();

    expect(
      screen.getByRole("heading", { name: "No Products Selected" }),
    ).toBeInTheDocument();
    expect(saveOrder).not.toHaveBeenCalled();
  });

  it("sends unauthenticated customers to login", async () => {
    const user = userEvent.setup();
    useCartStore.setState({ cart: [cartItem] });
    renderCheckout();

    await user.click(screen.getByRole("button", { name: "Proceed to Payment" }));

    expect(await screen.findByText("Login page")).toBeInTheDocument();
  });

  it.each(["eSewa", "Khalti"])(
    "places an order after a signed-in customer selects %s",
    async (paymentMethod) => {
      jest.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      useCartStore.setState({ cart: [cartItem] });
      useAuthStore.setState({ user: checkoutUser });
      jest.mocked(saveOrder).mockResolvedValue({
        ...savedOrder,
        paymentMethod,
      });
      renderCheckout();

      await user.click(screen.getByRole("button", { name: "Proceed to Payment" }));
      await user.click(
        screen.getByRole("button", {
          name: new RegExp(`Pay using ${paymentMethod} wallet`),
        }),
      );
      await user.click(screen.getByRole("button", { name: "Pay $34.99" }));

      await act(async () => {
        await jest.advanceTimersByTimeAsync(1500);
      });

      expect(saveOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          userName: checkoutUser.name,
          userEmail: checkoutUser.email,
          items: [cartItem],
          subtotal: 24.99,
          deliveryCharge: 10,
          total: 34.99,
          paymentMethod,
          address: checkoutUser.address,
        }),
      );
      expect(
        screen.getByRole("heading", { name: "Order placed successfully" }),
      ).toBeInTheDocument();
      expect(useCartStore.getState().cart).toEqual([]);
    },
  );
});
