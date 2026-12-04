import { khaltiAmountMatches } from "./paymentRoutes";

describe("Khalti payment amount verification", () => {
  it("compares the provider's integer paisa amount to the server total", () => {
    expect(khaltiAmountMatches(3499, 34.99)).toBe(true);
    expect(khaltiAmountMatches("3499", 34.99)).toBe(true);
  });

  it("rejects rupee amounts, fractional paisa, and mismatched totals", () => {
    expect(khaltiAmountMatches(34.99, 34.99)).toBe(false);
    expect(khaltiAmountMatches(3498, 34.99)).toBe(false);
    expect(khaltiAmountMatches(3499.5, 34.99)).toBe(false);
  });
});
