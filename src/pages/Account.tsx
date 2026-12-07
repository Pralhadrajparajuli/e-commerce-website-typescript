import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import useAuthStore from "../store/authStore";
import { cancelMyOrder, deleteMyOrder, getMyOrders } from "../api/orderApi";
import type { Order } from "../types";
import { formatNpr } from "../utils/currency";

const profileFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required."),
    address: z.string().trim().min(1, "Address is required."),
    password: z.string(),
    confirmPassword: z.string(),
  })
  .superRefine(({ password, confirmPassword }, context) => {
    if (password && password.length < 8) {
      context.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 8 characters.",
      });
    } else if (password && password !== confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

type ProfileFormValues = z.infer<typeof profileFormSchema>;

interface AccountProps {
  showOrders?: boolean;
}

const Account = ({ showOrders = false }: AccountProps) => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const navigate = useNavigate();
  const location = useLocation();

  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const {
    register: registerField,
    handleSubmit,
    reset,
    formState: { errors: profileErrors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name || "",
      address: user?.address || "",
      password: "",
      confirmPassword: "",
    },
  });

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const orderView = location.pathname.endsWith("/cancelled")
    ? "cancelled"
    : location.pathname.endsWith("/completed") ||
        location.pathname.endsWith("/history")
      ? "completed"
      : "active";
  const displayedOrders = orders.filter((order) => {
    if (orderView === "cancelled") return order.orderStatus === "Cancelled";
    if (orderView === "completed") {
      return ["Delivered", "Completed"].includes(order.orderStatus);
    }
    return !["Delivered", "Completed", "Cancelled"].includes(
      order.orderStatus,
    );
  });

  // Keep the edit form in sync with the authenticated profile.
  useEffect(() => {
    reset({
      name: user?.name || "",
      address: user?.address || "",
      password: "",
      confirmPassword: "",
    });
  }, [reset, user]);

  // Load orders belonging to the logged-in user from MongoDB.
  const loadOrders = async () => {
    if (!user?.email) {
      setOrders([]);
      return;
    }

    try {
      setOrders(await getMyOrders());
    } catch (error) {
      console.error("Error loading orders:", error);
      setError(error instanceof Error ? error.message : "Unable to load orders.");
      setOrders([]);
    }
  };

  useEffect(() => {
    loadOrders();

    // Also refresh orders when returning to this tab
    const handleFocus = () => {
      loadOrders();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [user?.email]);

  const handleDeleteOrder = async (orderId: Order["id"]) => {
    if (!window.confirm("Are you sure you want to delete this order?")) {
      return;
    }

    try {
      await deleteMyOrder(orderId);
      setOrders((currentOrders) =>
        currentOrders.filter((order) => order.id !== orderId),
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to delete order.");
    }
  };

  const handleCancelOrder = async (orderId: Order["id"]) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      await cancelMyOrder(orderId);
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, orderStatus: "Cancelled" }
            : order,
        ),
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to cancel order.");
    }
  };

  // Edit profile
  const handleEdit = () => {
    reset({
      name: user?.name || "",
      address: user?.address || "",
      password: "",
      confirmPassword: "",
    });
    setMessage("");
    setError("");
    setIsEditing(true);
  };

  // Cancel editing
  const handleCancel = () => {
    reset({
      name: user?.name || "",
      address: user?.address || "",
      password: "",
      confirmPassword: "",
    });
    setError("");
    setMessage("");
    setIsEditing(false);
  };

  // Save profile changes
  const handleValidSubmit = async (values: ProfileFormValues) => {
    setError("");
    setMessage("");

    if (!user?.email) {
      setError("User information not found.");
      return;
    }

    const hasChanges =
      values.name !== user.name.trim() ||
      values.address !== (user.address || "").trim() ||
      Boolean(values.password);

    if (!hasChanges) {
      setError("Make at least one change before saving.");
      return;
    }

    // Update profile through Zustand
    const result = await updateProfile({
      name: values.name,
      address: values.address,
      ...(values.password ? { password: values.password } : {}),
    });

    if (!result?.success) {
      setError(result?.message || "Unable to update profile.");
      return;
    }

    reset({
      name: values.name,
      address: values.address,
      password: "",
      confirmPassword: "",
    });
    setMessage("Profile updated successfully.");
    setIsEditing(false);
  };

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Prevent account access when logged out
  if (!user) {
    return (
      <section className="min-h-[80vh] bg-gray-50 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-5 text-center shadow-sm sm:p-8">
          <h1 className="mb-3 text-2xl font-bold">
            Please log in
          </h1>

          <p className="mb-6 text-gray-500">
            You need to log in to view your account and orders.
          </p>

          <button
            onClick={() => navigate("/login")}
            className="rounded-lg bg-black px-6 py-3 font-semibold text-white hover:bg-gray-800"
          >
            Go to Login
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[80vh] bg-gray-50 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-6 text-2xl font-bold sm:mb-8 sm:text-3xl">
          My Account
        </h1>

        {!showOrders && <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Account Information
            </h2>

            {!isEditing && (
              <button
                onClick={handleEdit}
                className="rounded-lg bg-blue-500 px-5 py-2 font-semibold text-white hover:bg-blue-600"
              >
                Edit Profile
              </button>
            )}
          </div>

          {error && (
            <div className="mb-5 rounded-lg bg-red-100 px-4 py-3 text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-lg bg-green-100 px-4 py-3 text-green-700">
              {message}
            </div>
          )}

          {isEditing ? (
            <form
              noValidate
              onSubmit={handleSubmit(handleValidSubmit)}
            >
              {/* Name */}
              <div className="mb-5">
                <label htmlFor="profile-name" className="mb-2 block text-sm font-medium">
                  Name
                </label>

                <input
                  id="profile-name"
                  type="text"
                  {...registerField("name")}
                  aria-invalid={Boolean(profileErrors.name)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                />
                {profileErrors.name && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {profileErrors.name.message}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="mb-5">
                <label htmlFor="profile-email" className="mb-2 block text-sm font-medium">
                  Email
                </label>

                <input
                  id="profile-email"
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 text-gray-500"
                />
              </div>

              {/* Address */}
              <div className="mb-5">
                <label htmlFor="profile-address" className="mb-2 block text-sm font-medium">
                  Address
                </label>

                <input
                  id="profile-address"
                  type="text"
                  {...registerField("address")}
                  aria-invalid={Boolean(profileErrors.address)}
                  placeholder="Enter your delivery address"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                />
                {profileErrors.address && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {profileErrors.address.message}
                  </p>
                )}
              </div>

              {/* New Password */}
              <div className="mb-5">
                <label htmlFor="profile-password" className="mb-2 block text-sm font-medium">
                  New Password
                </label>

                <div className="relative">
                  <input
                    id="profile-password"
                    type={showPassword ? "text" : "password"}
                    {...registerField("password")}
                    aria-invalid={Boolean(profileErrors.password)}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {profileErrors.password && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {profileErrors.password.message}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="mb-8">
                <label htmlFor="profile-confirm-password" className="mb-2 block text-sm font-medium">
                  Confirm New Password
                </label>

                <div className="relative">
                  <input
                    id="profile-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    {...registerField("confirmPassword")}
                    aria-invalid={Boolean(profileErrors.confirmPassword)}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 outline-none focus:border-blue-500"
                    placeholder="Confirm new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {profileErrors.confirmPassword && (
                  <p role="alert" className="mt-1 text-sm text-red-600">
                    {profileErrors.confirmPassword.message}
                  </p>
                )}
              </div>

              {/* Buttons */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-green-500 px-6 py-3 font-semibold text-white hover:bg-green-600"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg bg-gray-200 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div>
              {/* Name */}
              <div className="mb-5">
                <p className="text-sm text-gray-500">Name</p>

                <p className="mt-1 text-lg font-semibold">
                  {user.name || "No name available"}
                </p>
              </div>

              {/* Email */}
              <div className="mb-5">
                <p className="text-sm text-gray-500">Email</p>

                <p className="mt-1 text-lg font-semibold">
                  {user.email || "No email available"}
                </p>
              </div>

              {/* Address */}
              <div className="mb-8">
                <p className="text-sm text-gray-500">Address</p>

                <p className="mt-1 text-lg font-semibold">
                  {user.address || "No address available"}
                </p>
              </div>

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="rounded-lg bg-red-500 px-6 py-3 font-semibold text-white hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          )}
        </div>}

        {/* ORDERS SECTION */}
        {showOrders && <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm sm:mt-8 sm:p-8">
          <h2 className="mb-6 text-2xl font-bold sm:text-3xl">My Orders</h2>

          {error && (
            <div className="mb-5 rounded-lg bg-red-100 px-4 py-3 text-red-700">
              {error}
            </div>
          )}

          <nav className="mb-8 flex flex-wrap gap-2 border-b pb-4" aria-label="Order views">
            {[
              ["active", "Active Orders"],
              ["cancelled", "Cancelled Orders"],
              ["completed", "Completed / History"],
            ].map(([view, label]) => (
              <Link
                key={view}
                to={`/account/orders${
                  view === "active"
                    ? ""
                    : view === "completed"
                      ? "/history"
                      : `/${view}`
                }`}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  orderView === view
                    ? "bg-black text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {displayedOrders.length === 0 ? (
            <p className="text-gray-500">
              {orderView === "active"
                ? "You have no active orders."
                : orderView === "cancelled"
                  ? "You have no cancelled orders."
                  : "You have no completed orders yet."}
            </p>
          ) : (
            <div className="space-y-6">
              {displayedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border p-5"
                >
                  {/* Order Header */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold">
                        Order #{order.id}
                      </h3>

                      <p className="text-sm text-gray-500">
                        {order.createdAt
                          ? new Date(
                              order.createdAt
                            ).toLocaleDateString()
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      {/* Status */}
                      <span
                        className={`rounded-full px-4 py-2 text-sm font-semibold ${
                        order.orderStatus === "Delivered"
                          ? "bg-green-100 text-green-700"
                          : order.orderStatus === "Shipped"
                          ? "bg-blue-100 text-blue-700"
                          : order.orderStatus === "Cancelled"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                          {order.orderStatus || "Processing"}
                      </span>
                      {order.orderStatus === "Processing" && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id)}
                          className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                          Cancel Order
                        </button>
                      )}
                      {orderView !== "active" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          aria-label={`Delete order ${order.id}`}
                          className="rounded-lg bg-red-100 p-2 text-red-600 hover:bg-red-200"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-3">
                    {order.items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 border-b pb-3 last:border-b-0 sm:items-center sm:gap-4"
                      >
                        <div className="h-14 w-14 rounded-lg bg-gray-100 p-2">
                          <img
                            src={
                              item.image ||
                              item.thumbnail ||
                              item.images?.[0]
                            }
                            alt={item.title}
                            className="h-full w-full object-contain"
                          />
                        </div>

                        <div className="flex-1">
                          <p className="font-medium">
                            {item.title}
                          </p>

                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity}
                          </p>
                          {(item.selectedSize || item.selectedColor) && (
                            <div className="text-sm text-gray-500">
                              {item.selectedSize && <p>Size: {item.selectedSize}</p>}
                              {item.selectedColor && <p>Color: {item.selectedColor}</p>}
                            </div>
                          )}
                        </div>

                        <p className="font-semibold">
                          {formatNpr(
                            Number(item.price) * Number(item.quantity),
                          )}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Order Details */}
                  <div className="mt-5 border-t pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">
                        Payment
                      </span>

                      <span className="font-medium">
                        {order.paymentMethod || "N/A"} -{" "}
                        {order.paymentStatus || "N/A"}
                      </span>
                    </div>

                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-gray-500">
                        Delivery
                      </span>

                      <span>
                        {formatNpr(Number(order.deliveryCharge || 0))}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between border-t pt-3 font-bold">
                      <span>Total</span>

                      <span>
                        {formatNpr(Number(order.total || 0))}
                      </span>
                    </div>
                  </div>

                  {/* Order Status Message */}
                  <div className="mt-5 rounded-lg bg-gray-50 p-4">
                    <p className="text-sm text-gray-500">
                      Order Status
                    </p>

                    <p className="mt-1 font-bold">
                      {order.orderStatus || "Processing"}
                    </p>

                    {order.orderStatus === "Processing" && (
                      <p className="mt-1 text-sm text-gray-500">
                        Your order is being processed.
                      </p>
                    )}

                    {order.orderStatus === "Shipped" && (
                      <p className="mt-1 text-sm text-gray-500">
                        Your order has been shipped.
                      </p>
                    )}

                    {order.orderStatus === "Delivered" && (
                      <p className="mt-1 text-sm text-green-600">
                        Your order has been delivered.
                      </p>
                    )}

                    {order.orderStatus === "Cancelled" && (
                      <p className="mt-1 text-sm text-red-600">
                        Your order has been cancelled.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>}
      </div>
    </section>
  );
};

export default Account;

export const AccountOrders = () => <Account showOrders />;