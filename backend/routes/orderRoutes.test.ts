import { once } from "node:events";
import { createServer, type Server } from "node:http";
import express from "express";
import orderRoutes from "./orderRoutes";

jest.mock("../middleware/authMiddleware", () => ({
  __esModule: true,
  default: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

describe("order creation route", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.use("/api/orders", orderRoutes);
    server = createServer(app).listen(0);
    await once(server, "listening");

    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Could not start the order route test server.");
    }
    baseUrl = `http://127.0.0.1:${address.port}/api/orders`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("rejects client-created orders before payment verification", async () => {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [],
        total: 0,
        paymentStatus: "Paid",
      }),
    });

    expect(response.status).toBe(405);
    await expect(response.json()).resolves.toEqual({
      message: "Orders can only be created after payment is verified.",
    });
  });
});
