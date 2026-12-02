import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";

describe("Login registration validation", () => {
  it("shows an error when the registration passwords do not match", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Register" })[0]);
    fireEvent.change(screen.getByPlaceholderText("Enter your name"), {
      target: { value: "Taylor" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "taylor@example.com" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Enter your delivery address"),
      { target: { value: "123 Main Street" } },
    );
    fireEvent.change(screen.getByPlaceholderText("Create a password"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm your password"), {
      target: { value: "different123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
  });
});
