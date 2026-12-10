import useAuthStore from "./authStore";
import useCartStore from "./cartStore";
import useWishlistStore from "./wishlistStore";

describe("OAuth login completion", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null });
    jest.spyOn(useCartStore.getState(), "hydrate").mockResolvedValue();
    jest.spyOn(useWishlistStore.getState(), "hydrate").mockResolvedValue();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("validates the token and persists the server profile", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          name: "Taylor",
          email: "taylor@example.com",
          address: "",
        },
      }),
    }) as jest.MockedFunction<typeof fetch>;

    await expect(
      useAuthStore.getState().completeOAuthLogin("verified-token"),
    ).resolves.toEqual({ success: true });

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:5001/api/auth/me",
      { headers: { Authorization: "Bearer verified-token" } },
    );
    expect(localStorage.getItem("token")).toBe("verified-token");
    expect(JSON.parse(localStorage.getItem("user") || "null")).toEqual({
      name: "Taylor",
      email: "taylor@example.com",
      address: "",
    });
  });

  it("does not persist a token rejected by the backend", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: "Invalid or expired token." }),
    }) as jest.MockedFunction<typeof fetch>;

    await expect(
      useAuthStore.getState().completeOAuthLogin("invalid-token"),
    ).resolves.toEqual({
      success: false,
      message: "Invalid or expired token.",
    });

    expect(localStorage.getItem("token")).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
