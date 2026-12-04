import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Admin from "./Admin";
import { addProduct, getProducts, updateProduct } from "../api/productApi";
import { getOrders } from "../api/orderApi";
import type { Product } from "../types";

jest.mock("../api/productApi", () => ({
  getProducts: jest.fn(),
  addProduct: jest.fn(),
  updateProduct: jest.fn(),
  deleteProduct: jest.fn(),
}));

jest.mock("../api/orderApi", () => ({
  getOrders: jest.fn(),
  updateOrderStatus: jest.fn(),
}));

const existingProduct: Product = {
  id: 42,
  title: "Existing Phone",
  price: 50,
  category: "electronics",
  description: "A test phone",
  image: "https://example.com/phone.jpg",
  thumbnail: "https://example.com/phone.jpg",
  images: ["https://example.com/phone.jpg"],
  colors: ["black"],
  sizes: [],
  stock: 5,
  soldCount: 0,
};

const renderAdmin = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <Admin />
    </QueryClientProvider>,
  );
};

const openProducts = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole("button", { name: "Products" }));
};

describe("Admin product form validation", () => {
  beforeEach(() => {
    jest.mocked(getProducts).mockReset().mockResolvedValue([]);
    jest.mocked(getOrders).mockReset().mockResolvedValue([]);
    jest.mocked(addProduct).mockReset();
    jest.mocked(updateProduct).mockReset();
  });

  it("shows Zod validation messages instead of adding an invalid product", async () => {
    const user = userEvent.setup();

    renderAdmin();

    await openProducts(user);
    await user.click(screen.getAllByRole("button", { name: "Add Product" })[0]);
    await user.type(screen.getByPlaceholderText("Price (NPR)"), "0");
    await user.type(
      screen.getByPlaceholderText("Enter available quantity"),
      "1.5",
    );
    await user.click(screen.getAllByRole("button", { name: "Add Product" })[1]);

    expect(
      await screen.findByText("Price must be greater than zero."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Stock and sold quantity must be whole numbers zero or greater.",
      ),
    ).toBeInTheDocument();
    expect(addProduct).not.toHaveBeenCalled();
  });

  it("submits valid product details when adding a product", async () => {
    const user = userEvent.setup();
    jest.mocked(addProduct).mockResolvedValue({ ...existingProduct, id: 43 });
    renderAdmin();

    await openProducts(user);
    await user.click(screen.getAllByRole("button", { name: "Add Product" })[0]);
    await user.type(screen.getByPlaceholderText("Product title"), "New Phone");
    await user.type(screen.getByPlaceholderText("Price (NPR)"), "49.99");
    await user.type(
      screen.getByPlaceholderText("Enter available quantity"),
      "4",
    );
    await user.type(screen.getByPlaceholderText("Category"), "electronics");
    await user.click(screen.getAllByRole("button", { name: "Add Product" })[1]);

    expect(jest.mocked(addProduct).mock.calls[0][0]).toMatchObject({
      title: "New Phone",
      price: 49.99,
      category: "electronics",
      stock: 4,
      soldCount: 0,
    });
  });

  it("prefills and submits changes when editing a product", async () => {
    const user = userEvent.setup();
    jest.mocked(getProducts).mockResolvedValue([existingProduct]);
    jest.mocked(updateProduct).mockResolvedValue(existingProduct);
    renderAdmin();

    await openProducts(user);
    await user.click(await screen.findByRole("button", { name: "Edit product" }));

    expect(screen.getByRole("heading", { name: "Edit Product" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Price (NPR)")).toHaveValue(50);

    const titleInput = screen.getByPlaceholderText("Product title");
    await user.clear(titleInput);
    await user.type(titleInput, "Updated Phone");
    await user.click(screen.getByRole("button", { name: "Update Product" }));

    expect(updateProduct).toHaveBeenCalledWith(
      42,
      expect.objectContaining({
        title: "Updated Phone",
        price: 50,
        category: "electronics",
        stock: 5,
        soldCount: 0,
      }),
    );
  });
});
