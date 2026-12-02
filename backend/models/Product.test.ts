import Product from "./Product";

describe("Product model", () => {
  it("applies defaults to a valid product", async () => {
    const product = new Product({
      title: "Test product",
      price: 12.5,
      category: "electronics",
    });

    await expect(product.validate()).resolves.toBeUndefined();
    expect(product.stock).toBeNull();
    expect(product.soldCount).toBe(0);
    expect(product.colors).toEqual([]);
    expect(product.sizes).toEqual([]);
  });

  it("rejects a missing title and non-positive price", async () => {
    const product = new Product({
      title: "",
      price: 0,
      category: "electronics",
    });

    await expect(product.validate()).rejects.toThrow("Product validation failed");
  });
});
