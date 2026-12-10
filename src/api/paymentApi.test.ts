import { initiatePayment } from "./paymentApi";

describe("payment requests", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("reports when payment initiation times out", async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new DOMException("Timed out", "TimeoutError"));

    await expect(initiatePayment("esewa", [])).rejects.toThrow(
      "The payment request timed out. Check the backend connection and try again.",
    );
  });
});
