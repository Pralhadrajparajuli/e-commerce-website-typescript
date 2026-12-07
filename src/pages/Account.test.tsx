import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { getMyOrders } from "../api/orderApi";
import useAuthStore from "../store/authStore";
import type { AuthResult } from "../types";
import Account from "./Account";

jest.mock("../api/orderApi", () => ({
  cancelMyOrder: jest.fn(),
  deleteMyOrder: jest.fn(),
  getMyOrders: jest.fn(),
}));

const originalUpdateProfile = useAuthStore.getState().updateProfile;
const mockUpdateProfile = jest.fn<
  Promise<AuthResult>,
  [{ name: string; address: string; password?: string }]
>();

describe("account profile validation", () => {
  beforeEach(() => {
    mockUpdateProfile.mockReset().mockResolvedValue({ success: true });
    jest.mocked(getMyOrders).mockReset().mockResolvedValue([]);
    useAuthStore.setState({
      user: {
        name: "Taylor",
        email: "taylor@example.com",
        address: "123 Main Street",
      },
      updateProfile: mockUpdateProfile,
    });
  });

  afterEach(() => {
    act(() => {
      useAuthStore.setState({
        user: null,
        updateProfile: originalUpdateProfile,
      });
    });
  });

  it("does not save when no profile details have changed", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Account />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Edit Profile" }));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(
      await screen.findByText("Make at least one change before saving."),
    ).toBeInTheDocument();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("does not save the profile when the address is blank", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Account />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Edit Profile" }));
    await user.clear(screen.getByPlaceholderText("Enter your delivery address"));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("Address is required.")).toBeInTheDocument();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("validates optional password changes", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Account />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Edit Profile" }));
    await user.type(screen.getByLabelText("New Password"), "short");
    await user.type(screen.getByLabelText("Confirm New Password"), "short");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(
      await screen.findByText("Password must be at least 8 characters."),
    ).toBeInTheDocument();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("submits valid profile changes", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Account />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Edit Profile" }));
    const addressInput = screen.getByLabelText("Address");
    await user.clear(addressInput);
    await user.type(addressInput, "456 Oak Road");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockUpdateProfile).toHaveBeenCalledWith({
      name: "Taylor",
      address: "456 Oak Road",
    });
    expect(
      await screen.findByText("Profile updated successfully."),
    ).toBeInTheDocument();
  });
});
