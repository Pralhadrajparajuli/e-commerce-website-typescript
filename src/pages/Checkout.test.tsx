import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Checkout from "./Checkout";
import useAuthStore from "../store/authStore";
import useCartStore from "../store/cartStore";
import { initiatePayment } from "../api/paymentApi";
import { redirectToPaymentProvider } from "../utils/paymentRedirect";
import type { CartItem, User } from "../types";

jest.mock("../api/paymentApi", () => ({
  initiatePayment: jest.fn(),
}));
jest.mock("../utils/paymentRedirect", () => ({
  redirectToPaymentProvider: jest.fn(),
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
    jest.mocked(initiatePayment).mockReset();
    jest.mocked(redirectToPaymentProvider).mockReset();
  });

  afterEach(() => {
    cleanup();
    useCartStore.setState({ cart: [] });
    useAuthStore.setState({ user: null, token: null });
  });

  it("shows a prompt when there are no selected products", () => {
    renderCheckout();

    expect(
      screen.getByRole("heading", { name: "No Products Selected" }),
    ).toBeInTheDocument();
    expect(initiatePayment).not.toHaveBeenCalled();
  });

  it("sends unauthenticated customers to login", async () => {
    const user = userEvent.setup();
    useCartStore.setState({ cart: [cartItem] });
    renderCheckout();

    await user.click(screen.getByRole("button", { name: "Proceed to Payment" }));

    expect(await screen.findByText("Login page")).toBeInTheDocument();
  });

  it("starts eSewa and submits its signed payment form", async () => {
    const user = userEvent.setup();
    const submit = jest
      .spyOn(HTMLFormElement.prototype, "submit")
      .mockImplementation(() => {});
    useCartStore.setState({ cart: [cartItem] });
    useAuthStore.setState({ user: checkoutUser });
    jest.mocked(initiatePayment).mockResolvedValue({
      provider: "esewa",
      formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
      fields: {
        transaction_uuid: "payment-reference",
        signature: "signed-value",
      },
    });

    renderCheckout();
    await user.click(screen.getByRole("button", { name: "Proceed to Payment" }));
    await user.click(
      screen.getByRole("button", { name: /Pay using eSewa wallet/ }),
    );
    await user.click(screen.getByRole("button", { name: /Pay NPR/ }));

    expect(initiatePayment).toHaveBeenCalledWith("esewa", [
      { id: cartItem.id, quantity: cartItem.quantity },
    ]);
    expect(submit).toHaveBeenCalled();
    expect(
      document.querySelector(
        'form[action="https://rc-epay.esewa.com.np/api/epay/main/v2/form"] input[name="signature"]',
      ),
    ).toHaveValue("signed-value");
    expect(useCartStore.getState().cart).toEqual([cartItem]);

    document.querySelector("form")?.remove();
    submit.mockRestore();
  });

  it("starts Khalti without creating an order on the client", async () => {
    const user = userEvent.setup();
    useCartStore.setState({ cart: [cartItem] });
    useAuthStore.setState({ user: checkoutUser });
    jest.mocked(initiatePayment).mockResolvedValue({
      provider: "khalti",
      reference: "payment-reference",
      paymentUrl: "https://dev.khalti.com/payment",
    });

    renderCheckout();
    await user.click(screen.getByRole("button", { name: "Proceed to Payment" }));
    await user.click(
      screen.getByRole("button", { name: /Pay using Khalti wallet/ }),
    );
    await user.click(screen.getByRole("button", { name: /Pay NPR/ }));

    expect(initiatePayment).toHaveBeenCalledWith("khalti", [
      { id: cartItem.id, quantity: cartItem.quantity },
    ]);
    expect(redirectToPaymentProvider).toHaveBeenCalledWith(
      "https://dev.khalti.com/payment",
    );
    expect(useCartStore.getState().cart).toEqual([cartItem]);
  });
});
