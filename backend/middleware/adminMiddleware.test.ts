import { once } from "node:events";
import { createServer, type Server } from "node:http";
import express from "express";
import requireAdmin from "./adminMiddleware";

describe("admin authorization", () => {
  let server: Server;
  let baseUrl: string;
  const originalAdminEmail = process.env.ADMIN_EMAIL;

  beforeAll(async () => {
    const app = express();
    app.use((req, _res, next) => {
      Object.assign(req, {
        user: { email: req.header("x-test-email") || "customer@example.com" },
      });
      next();
    });
    app.get("/admin", requireAdmin, (_req, res) => {
      res.sendStatus(204);
    });

    server = createServer(app).listen(0);
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Could not start the admin middleware test server.");
    }
    baseUrl = `http://127.0.0.1:${address.port}/admin`;
  });

  afterAll(async () => {
    if (originalAdminEmail === undefined) {
      delete process.env.ADMIN_EMAIL;
    } else {
      process.env.ADMIN_EMAIL = originalAdminEmail;
    }
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("fails closed when no admin email is configured", async () => {
    delete process.env.ADMIN_EMAIL;

    const response = await fetch(baseUrl);

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      message: "Admin access is not configured. Set ADMIN_EMAIL.",
    });
  });

  it("rejects non-admin users", async () => {
    process.env.ADMIN_EMAIL = "admin@example.com";

    const response = await fetch(baseUrl, {
      headers: { "x-test-email": "customer@example.com" },
    });

    expect(response.status).toBe(403);
  });

  it("allows the configured admin account", async () => {
    process.env.ADMIN_EMAIL = "Admin@Example.com";

    const response = await fetch(baseUrl, {
      headers: { "x-test-email": "admin@example.com" },
    });

    expect(response.status).toBe(204);
  });
});
