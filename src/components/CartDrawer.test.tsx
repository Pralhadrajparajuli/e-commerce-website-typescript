import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import CartDrawer from "./CartDrawer";
import useCartStore from "../store/cartStore";
import type { CartItem } from "../types";

const cartItem: CartItem = {
  id: 1,
  title: "Test product",
  price: 24.99,
  category: "test",
  image: "https://example.com/product.jpg",
  quantity: 1,
  selected: false,
};

describe("CartDrawer", () => {
  beforeEach(() => {
    localStorage.removeItem("token");
    useCartStore.setState({ cart: [] });
  });

  afterEach(() => {
    cleanup();
    useCartStore.setState({ cart: [] });
  });

  it("shows an empty message when the cart has no products", () => {
    render(
      <MemoryRouter>
        <CartDrawer isOpen onClose={jest.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Checkout" })).not.toBeInTheDocument();
  });

  it("requires a selection before navigating to checkout", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    useCartStore.setState({ cart: [cartItem] });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <CartDrawer isOpen onClose={onClose} />
        <Routes>
          <Route path="/checkout" element={<p>Checkout destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Test product")).toBeInTheDocument();
    const checkoutButton = screen.getByRole("button", { name: "Checkout" });
    expect(checkoutButton).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Select All" }));
    expect(checkoutButton).toBeEnabled();

    await user.click(checkoutButton);

    expect(await screen.findByText("Checkout destination")).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
