import { useEffect, useState } from "react";

import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";

import {
  LayoutDashboard,
  Package,
  Users,
  ShoppingBag,
  Plus,
  Trash2,
  Edit,
  X,
} from "lucide-react";

import {
  getProducts,
  addProduct,
  updateProduct,
  deleteProduct,
} from "../api/productApi";
import { getRegisteredUsers, type AdminUser } from "../api/adminApi";
import useToastStore from "../store/toastStore";
import { getOrders, updateOrderStatus } from "../api/orderApi";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Order, Product, ProductInput } from "../types";
import { formatNpr } from "../utils/currency";

const productFormSchema = z.object({
  title: z.string().trim().min(1, "Please fill in title, price and category."),
  price: z
    .string()
    .trim()
    .min(1, "Please fill in title, price and category.")
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      "Price must be greater than zero.",
    ),
  category: z.string().trim().min(1, "Please fill in title, price and category."),
  image: z.string().trim(),
  description: z.string().trim(),
  colors: z.string(),
  stock: z
    .string()
    .trim()
    .min(
      1,
      "Stock and sold quantity must be whole numbers zero or greater.",
    )
    .refine(
      (value) => Number.isInteger(Number(value)) && Number(value) >= 0,
      "Stock and sold quantity must be whole numbers zero or greater.",
    ),
  soldCount: z
    .string()
    .trim()
    .refine(
      (value) => Number.isInteger(Number(value)) && Number(value) >= 0,
      "Stock and sold quantity must be whole numbers zero or greater.",
    ),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

const emptyProductForm: ProductFormValues = {
  title: "",
  price: "",
  category: "",
  image: "",
  description: "",
  colors: "",
  stock: "",
  soldCount: "0",
};

const Admin = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((state) => state.showToast);

  // Fetch products from MongoDB using TanStack Query
  const {
    data: products = [],
    isLoading: loading,
    isError,
    error: queryError,
  } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [ordersError, setOrdersError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Active admin section
  const [activeSection, setActiveSection] = useState("dashboard");
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [orderUserFilter, setOrderUserFilter] = useState("All");

  const {
    register: registerField,
    handleSubmit,
    reset: resetProductForm,
    formState: { errors: productFormErrors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: emptyProductForm,
  });

  // Load admin data from MongoDB.
  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch((error: unknown) =>
        setOrdersError(
          error instanceof Error ? error.message : "Unable to load orders.",
        ),
      );
    getRegisteredUsers()
      .then(setUsers)
      .catch((error: unknown) =>
        setUsersError(
          error instanceof Error ? error.message : "Unable to load users.",
        ),
      );
  }, []);

  // Reset form
  const resetForm = () => {
    resetProductForm(emptyProductForm);
    setEditingProduct(null);
    setShowForm(false);
  };

  // Add product mutation
  const addProductMutation = useMutation({
    mutationFn: addProduct,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      resetForm();
      setError("");
      showToast("Product added successfully.");
    },

    onError: (error) => {
      setError(error.message || "Failed to add product.");
    },
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: ({ id, product }: { id: number; product: ProductInput }) =>
      updateProduct(id, product),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      resetForm();
      setError("");
      showToast("Product updated successfully.");
    },

    onError: (error) => {
      setError(error.message || "Failed to update product.");
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: deleteProduct,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      setError("");
      showToast("Product deleted successfully.");
    },

    onError: (error) => {
      setError(error.message || "Failed to delete product.");
    },
  });

  const toProductInput = (values: ProductFormValues): ProductInput => ({
    title: values.title,
    price: Number(values.price),
    category: values.category,
    description: values.description,
    image: values.image,
    thumbnail: values.image,
    images: values.image ? [values.image] : [],
    colors: values.colors.split(",").map((color) => color.trim()).filter(Boolean),
    sizes: [],
    stock: Number(values.stock),
    soldCount: Number(values.soldCount),
  });

  // Add product to MongoDB
  const handleAddProduct = (values: ProductFormValues) => {
    setError("");
    addProductMutation.mutate(toProductInput(values));
  };

  // Start editing a product
  const handleEdit = (product: Product) => {
    setEditingProduct(product);

    resetProductForm({
      title: product.title || "",
      price: String(product.price ?? ""),
      category: product.category || "",
      image: product.image || product.thumbnail || product.images?.[0] || "",
      description: product.description || "",
      colors: (product.colors || []).join(", "),
      stock: product.stock == null ? "" : String(product.stock),
      soldCount: String(product.soldCount ?? 0),
    });

    setShowForm(true);
    setError("");
  };

  // Update product in MongoDB
  const handleUpdateProduct = (values: ProductFormValues) => {
    if (!editingProduct) {
      setError("No product selected for editing.");
      return;
    }

    setError("");

    updateProductMutation.mutate({
      id: editingProduct.id,
      product: toProductInput(values),
    });
  };

  // Delete product from MongoDB
  const handleDelete = (id: number) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product?",
    );

    if (!confirmDelete) {
      return;
    }

    setError("");
    deleteProductMutation.mutate(id);
  };

  const handleUpdateOrderStatus = async (
    orderId: Order["id"],
    newStatus: string,
  ) => {
    try {
      const updatedOrder = await updateOrderStatus(orderId, newStatus);
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? updatedOrder : order)),
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to update order.");
    }
  };

  const orderUsers = [...new Set(orders.map((order) => order.userEmail).filter(Boolean))];
  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      orderStatusFilter === "All" ||
      (order.orderStatus || "Processing") === orderStatusFilter;
    const matchesUser =
      orderUserFilter === "All" || order.userEmail === orderUserFilter;
    return matchesStatus && matchesUser;
  });

  const isSaving =
    addProductMutation.isPending || updateProductMutation.isPending;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 p-3 sm:gap-6 sm:p-6 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 rounded-xl bg-white p-3 shadow-sm sm:p-4 lg:w-64">
          <div className="mb-3 px-2 sm:mb-6 sm:px-3">
            <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>

            <p className="mt-1 text-sm text-gray-500">TechStore</p>
          </div>

          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
            <button
              onClick={() => {
                setActiveSection("dashboard");
                setError("");
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium sm:gap-3 sm:px-4 sm:py-3 sm:text-base ${
                activeSection === "dashboard"
                  ? "bg-black text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <LayoutDashboard size={20} />
              Dashboard
            </button>

            <button
              onClick={() => {
                setActiveSection("products");
                setError("");
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium sm:gap-3 sm:px-4 sm:py-3 sm:text-base ${
                activeSection === "products"
                  ? "bg-black text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Package size={20} />
              Products
            </button>

            <button
              onClick={() => {
                setActiveSection("orders");
                setError("");
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium sm:gap-3 sm:px-4 sm:py-3 sm:text-base ${
                activeSection === "orders"
                  ? "bg-black text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <ShoppingBag size={20} />
              Orders
            </button>

            <button
              onClick={() => {
                setActiveSection("users");
                setError("");
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium sm:gap-3 sm:px-4 sm:py-3 sm:text-base ${
                activeSection === "users"
                  ? "bg-black text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <Users size={20} />
              Users
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 w-full flex-1">
          {/* Dashboard */}
          {activeSection === "dashboard" && (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                  Admin Dashboard
                </h1>

                <p className="mt-1 text-gray-500">
                  Manage your store products, users and orders.
                </p>
              </div>

              {(usersError || ordersError) && (
                <div className="mb-6 space-y-2 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  {usersError && <p role="alert">Users: {usersError}</p>}
                  {ordersError && <p role="alert">Orders: {ordersError}</p>}
                </div>
              )}

              <div className="grid gap-5 md:grid-cols-3">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Products</p>

                      <h2 className="mt-2 text-3xl font-bold">
                        {products.length}
                      </h2>
                    </div>

                    <div className="rounded-lg bg-blue-100 p-3">
                      <Package className="text-blue-600" />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Users</p>

                      <h2 className="mt-2 text-3xl font-bold">
                        {users.length}
                      </h2>
                    </div>

                    <div className="rounded-lg bg-green-100 p-3">
                      <Users className="text-green-600" />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Orders</p>

                      <h2 className="mt-2 text-3xl font-bold">
                        {orders.length}
                      </h2>
                    </div>

                    <div className="rounded-lg bg-purple-100 p-3">
                      <ShoppingBag className="text-purple-600" />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Products */}
          {activeSection === "products" && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Package size={22} />

                  <h2 className="text-xl font-bold">Product Management</h2>
                </div>

                <button
                  onClick={() => {
                    setEditingProduct(null);

                    resetProductForm(emptyProductForm);
                    setShowForm(true);
                    setError("");
                  }}
                  className="flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-white hover:bg-gray-800"
                >
                  <Plus size={18} />
                  Add Product
                </button>
              </div>

              {(error || isError) && (
                <div className="mb-5 rounded-lg bg-red-100 px-4 py-3 text-red-700">
                  {error || queryError?.message || "Unable to load products."}
                </div>
              )}

              {(isSaving || deleteProductMutation.isPending) && (
                <p className="mb-4 text-sm text-gray-500">Saving changes...</p>
              )}

              {/* Add/Edit Form */}
              {showForm && (
                <div className="mb-8 rounded-xl border bg-gray-50 p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-lg font-bold">
                      {editingProduct ? "Edit Product" : "Add New Product"}
                    </h3>

                    <button
                      type="button"
                      onClick={resetForm}
                      aria-label="Close form"
                    >
                      <X size={22} />
                    </button>
                  </div>

                  <form
                    noValidate
                    onSubmit={handleSubmit(
                      editingProduct ? handleUpdateProduct : handleAddProduct,
                    )}
                    className="grid gap-4 md:grid-cols-2"
                  >
                    <input
                      type="text"
                      placeholder="Product title"
                      {...registerField("title")}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />
                    {productFormErrors.title && (
                      <p role="alert" className="text-sm text-red-600">
                        {productFormErrors.title.message}
                      </p>
                    )}

                    <input
                      type="text"
                      placeholder="Colors (comma separated)"
                      {...registerField("colors")}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <label className="flex flex-col gap-2 text-sm font-medium">
                      Quantity Available
                      <input
                        type="number"
                        min="0"
                        placeholder="Enter available quantity"
                        {...registerField("stock")}
                        className="rounded-lg border px-4 py-3 font-normal outline-none focus:border-black"
                      />
                    </label>
                    {productFormErrors.stock && (
                      <p role="alert" className="text-sm text-red-600">
                        {productFormErrors.stock.message}
                      </p>
                    )}

                    <input
                      type="number"
                      placeholder="Price (NPR)"
                      min="0.01"
                      step="0.01"
                      {...registerField("price")}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />
                    {productFormErrors.price && (
                      <p role="alert" className="text-sm text-red-600">
                        {productFormErrors.price.message}
                      </p>
                    )}

                    <input
                      type="text"
                      placeholder="Category"
                      {...registerField("category")}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />
                    {productFormErrors.category && (
                      <p role="alert" className="text-sm text-red-600">
                        {productFormErrors.category.message}
                      </p>
                    )}

                    <input
                      type="text"
                      placeholder="Image URL"
                      {...registerField("image")}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <textarea
                      placeholder="Product description"
                      {...registerField("description")}
                      rows={4}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black md:col-span-2"
                    />

                    <div className="flex gap-3 md:col-span-2">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-lg bg-black px-6 py-3 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSaving
                          ? "Saving..."
                          : editingProduct
                            ? "Update Product"
                            : "Add Product"}
                      </button>

                      <button
                        type="button"
                        onClick={resetForm}
                        className="rounded-lg border px-6 py-3 font-semibold hover:bg-gray-100"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Products Table */}
              {loading ? (
                <p className="py-10 text-center text-gray-500">
                  Loading products...
                </p>
              ) : products.length === 0 ? (
                <p className="py-10 text-center text-gray-500">
                  No products found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead>
                      <tr className="border-b text-left text-sm text-gray-500">
                        <th className="px-4 py-4">Product</th>
                        <th className="px-4 py-4">Category</th>
                        <th className="px-4 py-4">Price</th>
                        <th className="px-4 py-4">Inventory</th>
                        <th className="px-4 py-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {products.map((product) => (
                        <tr
                          key={product.id}
                          className="border-b last:border-b-0"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-4">
                              <div className="h-16 w-16 rounded-lg bg-gray-100 p-2">
                                <img
                                  src={
                                    product.image ||
                                    product.thumbnail ||
                                    product.images?.[0]
                                  }
                                  alt={product.title}
                                  className="h-full w-full object-contain"
                                />
                              </div>

                              <div>
                                <p className="max-w-xs font-semibold">
                                  {product.title}
                                </p>

                                <p className="text-sm text-gray-500">
                                  ID: {product.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 capitalize">
                            {product.category}
                          </td>

                          <td className="px-4 py-4 font-semibold">
                            {formatNpr(product.price)}
                          </td>

                          <td className="px-4 py-4 text-sm">
                            <p>
                              {product.stock ?? "Quantity not recorded"} available
                            </p>
                            <p className="text-gray-500">
                              {product.soldCount ?? 0} sold
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(product)}
                                aria-label="Edit product"
                                className="rounded-lg bg-blue-100 p-2 text-blue-600 hover:bg-blue-200"
                              >
                                <Edit size={18} />
                              </button>

                              <button
                                onClick={() => handleDelete(product.id)}
                                disabled={deleteProductMutation.isPending}
                                aria-label="Delete product"
                                className="rounded-lg bg-red-100 p-2 text-red-600 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Users */}
          {activeSection === "users" && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <Users size={22} />

                <h2 className="text-xl font-bold">Registered Users</h2>
              </div>

              {usersError ? (
                <p role="alert" className="text-red-600">
                  {usersError}
                </p>
              ) : users.length === 0 ? (
                <p className="text-gray-500">No registered users found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b text-left text-sm text-gray-500">
                        <th className="px-4 py-4">Name</th>
                        <th className="px-4 py-4">Email</th>
                        <th className="px-4 py-4">Address</th>
                        <th className="px-4 py-4">Order history</th>
                      </tr>
                    </thead>

                    <tbody>
                      {users.map((user) => {
                        const orderCount = orders.filter(
                          (order) =>
                            order.userEmail.toLowerCase() ===
                            user.email.toLowerCase(),
                        ).length;

                        return (
                          <tr key={user.id} className="border-b">
                            <td className="px-4 py-4 font-semibold">
                              {user.name}
                            </td>
                            <td className="px-4 py-4">{user.email}</td>
                            <td className="px-4 py-4">
                              {user.address || "N/A"}
                            </td>
                            <td className="px-4 py-4">
                              {orderCount > 0 ? (
                                <button
                                  type="button"
                                  className="font-semibold text-blue-700 hover:underline"
                                  aria-label={`View order history for ${user.name}`}
                                  onClick={() => {
                                    setOrderUserFilter(user.email);
                                    setOrderStatusFilter("All");
                                    setActiveSection("orders");
                                  }}
                                >
                                  View {orderCount} order
                                  {orderCount === 1 ? "" : "s"}
                                </button>
                              ) : (
                                <span>0 orders</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Orders */}
          {activeSection === "orders" && (
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <ShoppingBag size={22} />

                <h2 className="text-xl font-bold">Orders</h2>
              </div>

              <div className="mb-6 flex flex-wrap gap-3">
                {["Processing", "Shipped", "Delivered", "Cancelled", "All"].map(
                  (status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                        orderStatusFilter === status
                          ? "bg-black text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {status === "All" ? "History (All)" : status}
                    </button>
                  ),
                )}
                <select
                  value={orderUserFilter}
                  onChange={(event) => setOrderUserFilter(event.target.value)}
                  className="rounded-lg border px-3 py-2 text-sm"
                  aria-label="Filter orders by user"
                >
                  <option value="All">All users</option>
                  {orderUsers.map((email) => (
                    <option key={email} value={email}>
                      {email}
                    </option>
                  ))}
                </select>
              </div>

              {ordersError ? (
                <p role="alert" className="text-red-600">
                  {ordersError}
                </p>
              ) : filteredOrders.length === 0 ? (
                <p className="text-gray-500">No orders found.</p>
              ) : (
                <div className="space-y-6">
                  {filteredOrders.map((order) => (
                    <div key={order.id} className="rounded-xl border p-5">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h3 className="font-bold">Order #{order.id}</h3>

                          <p className="text-sm text-gray-500">
                            {order.userName} · {order.userEmail}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <select
                            value={order.orderStatus || "Processing"}
                            onChange={(e) =>
                              handleUpdateOrderStatus(order.id, e.target.value)
                            }
                            className="rounded-lg border px-4 py-2"
                          >
                            <option value="Processing">Processing</option>

                            <option value="Shipped">Shipped</option>

                            <option value="Delivered">Delivered</option>

                            <option value="Cancelled">Cancelled</option>
                          </select>

                        </div>
                      </div>

                      <div className="grid gap-4 text-sm md:grid-cols-2">
                        <div>
                          <p className="font-semibold">Payment Method</p>

                          <p className="text-gray-600">
                            {order.paymentMethod || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold">Payment Status</p>

                          <p className="text-gray-600">
                            {order.paymentStatus || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold">Shipping Address</p>

                          <p className="text-gray-600">
                            {order.address || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold">Total</p>

                          <p className="text-gray-600">
                            {formatNpr(Number(order.total || 0))}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t pt-5">
                        <h4 className="mb-3 font-semibold">Ordered Products</h4>

                        <div className="space-y-3">
                          {order.items?.map((item, index) => (
                            <div
                              key={item.id ?? index}
                              className="flex items-center gap-4"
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
                                <p className="font-medium">{item.title}</p>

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
                      </div>

                      <div className="mt-5 border-t pt-5 text-sm text-gray-600">
                        <p>
                          Subtotal: {formatNpr(Number(order.subtotal || 0))}
                        </p>

                        <p>
                          Delivery: {formatNpr(Number(order.deliveryCharge || 0))}
                        </p>

                        {order.transactionUuid && (
                          <p className="mt-2">
                            Transaction: {order.transactionUuid}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Admin;
