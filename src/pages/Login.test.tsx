import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "./Login";
import useAuthStore from "../store/authStore";
import type { AuthResult } from "../types";

const originalLogin = useAuthStore.getState().login;
const originalRegister = useAuthStore.getState().register;

const mockLogin = jest.fn<Promise<AuthResult>, [string, string]>();
const mockRegister = jest.fn<
  Promise<AuthResult>,
  [string, string, string, string?]
>();

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("Login registration validation", () => {
  beforeEach(() => {
    mockLogin.mockReset().mockResolvedValue({ success: true });
    mockRegister.mockReset().mockResolvedValue({ success: true });
    useAuthStore.setState({ login: mockLogin, register: mockRegister });
  });

  afterEach(() => {
    useAuthStore.setState({
      login: originalLogin,
      register: originalRegister,
      user: null,
      token: null,
    });
  });

  it("shows an error when the registration passwords do not match", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getAllByRole("button", { name: "Register" })[0]);
    await user.type(screen.getByPlaceholderText("Enter your name"), "Taylor");
    await user.type(
      screen.getByPlaceholderText("Enter your email"),
      "taylor@example.com",
    );
    await user.type(
      screen.getByPlaceholderText("Enter your delivery address"),
      "123 Main Street",
    );
    await user.type(
      screen.getByPlaceholderText("Create a password"),
      "password123",
    );
    await user.type(
      screen.getByPlaceholderText("Confirm your password"),
      "different123",
    );
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
  });

  it("prevents login with an invalid email", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByPlaceholderText("Enter your email"), "not-an-email");
    await user.type(screen.getByPlaceholderText("Enter your password"), "password123");
    await user.click(screen.getAllByRole("button", { name: "Sign In" })[1]);

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("submits valid login details and navigates to the home page", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(
      screen.getByPlaceholderText("Enter your email"),
      "taylor@example.com",
    );
    await user.type(
      screen.getByPlaceholderText("Enter your password"),
      "password123",
    );
    await user.click(screen.getAllByRole("button", { name: "Sign In" })[1]);

    expect(mockLogin).toHaveBeenCalledWith("taylor@example.com", "password123");
    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("provides a link to start Google sign-in", () => {
    renderLogin();

    expect(screen.getByRole("link", { name: "Continue with Google" })).toHaveAttribute(
      "href",
      "http://localhost:5001/api/oauth/google",
    );
  });

  it("submits valid registration details and navigates to the home page", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getAllByRole("button", { name: "Register" })[0]);
    await user.type(screen.getByPlaceholderText("Enter your name"), "Taylor");
    await user.type(
      screen.getByPlaceholderText("Enter your email"),
      "taylor@example.com",
    );
    await user.type(
      screen.getByPlaceholderText("Enter your delivery address"),
      "123 Main Street",
    );
    await user.type(
      screen.getByPlaceholderText("Create a password"),
      "password123",
    );
    await user.type(
      screen.getByPlaceholderText("Confirm your password"),
      "password123",
    );
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    expect(mockRegister).toHaveBeenCalledWith(
      "Taylor",
      "taylor@example.com",
      "password123",
      "123 Main Street",
    );
    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });
});
