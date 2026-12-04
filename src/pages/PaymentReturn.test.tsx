import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PaymentReturn from "./PaymentReturn";
import { verifyPayment } from "../api/paymentApi";
import useCartStore from "../store/cartStore";
import type { CartItem, Order } from "../types";

jest.mock("../api/paymentApi", () => ({
  verifyPayment: jest.fn(),
}));

const item: CartItem = {
  id: 2,
  title: "Purchased product",
  price: 250,
  category: "test",
  image: "/product.jpg",
  quantity: 1,
  selected: true,
};

const order: Order = {
  id: 901,
  userName: "Taylor",
  userEmail: "taylor@example.com",
  items: [item],
  subtotal: 250,
  deliveryCharge: 10,
  total: 260,
  paymentMethod: "Khalti",
  paymentStatus: "Paid",
  orderStatus: "Processing",
  address: "123 Main Street",
};

const renderReturn = (query: string) =>
  render(
    <MemoryRouter initialEntries={[`/payment/return${query}`]}>
      <Routes>
        <Route path="/payment/return" element={<PaymentReturn />} />
      </Routes>
    </MemoryRouter>,
  );

describe("PaymentReturn", () => {
  const hydrate = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.mocked(verifyPayment).mockReset();
    useCartStore.setState({ cart: [item], hydrate });
  });

  afterEach(() => {
    cleanup();
    useCartStore.setState({ cart: [], hydrate: jest.fn() });
  });

  it("verifies the provider payment before removing selected items", async () => {
    jest.mocked(verifyPayment).mockResolvedValue(order);

    renderReturn(
      "?provider=khalti&status=Completed&pidx=provider-id&purchase_order_id=reference",
    );

    expect(
      await screen.findByText("Payment verified and your order has been placed."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Order #901")).not.toBeInTheDocument();
    expect(verifyPayment).toHaveBeenCalledWith("khalti", {
      pidx: "provider-id",
      reference: "reference",
    });
    expect(useCartStore.getState().cart).toEqual([]);
  });

  it("recognizes eSewa callbacks from their data parameter", async () => {
    jest.mocked(verifyPayment).mockResolvedValue(order);

    renderReturn("?data=encoded-esewa-response");

    expect(
      await screen.findByText("Payment verified and your order has been placed."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Order #901")).not.toBeInTheDocument();
    expect(verifyPayment).toHaveBeenCalledWith("esewa", {
      data: "encoded-esewa-response",
      reference: undefined,
    });
  });

  it("keeps the cart when the server cannot verify payment", async () => {
    jest.mocked(verifyPayment).mockRejectedValue(new Error("Payment not verified."));

    renderReturn(
      "?provider=khalti&status=Completed&pidx=provider-id&purchase_order_id=reference",
    );

    expect(await screen.findByText("Payment not verified.")).toBeInTheDocument();
    expect(useCartStore.getState().cart).toEqual([item]);
  });
});
