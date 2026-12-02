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
import useToastStore from "../store/toastStore";
import { getOrders, updateOrderStatus } from "../api/orderApi";
import type { ChangeEvent, FormEvent } from "react";
import type { Order, Product, ProductInput, User } from "../types";

interface ProductForm {
  title: string;
  price: string;
  category: string;
  image: string;
  description: string;
  colors: string;
  stock: string;
  soldCount: string;
}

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
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Active admin section
  const [activeSection, setActiveSection] = useState("dashboard");
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [orderUserFilter, setOrderUserFilter] = useState("All");

  const [form, setForm] = useState<ProductForm>({
    title: "",
    price: "",
    category: "",
    image: "",
    description: "",
    colors: "",
    stock: "",
    soldCount: "0",
  });

  // Load orders from MongoDB and users from localStorage.
  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch((error) => setError(error.message));

    try {
      const savedUser = localStorage.getItem("registeredUser");

      if (savedUser) {
        setUsers([JSON.parse(savedUser) as User]);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error("Error loading admin data:", error);
      setError("Unable to load users.");
    }
  }, []);

  // Reset form
  const resetForm = () => {
    setForm({
      title: "",
      price: "",
      category: "",
      image: "",
      description: "",
      colors: "",
      stock: "",
      soldCount: "0",
    });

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

  // Update form fields
  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // Validate product form
  const validateForm = () => {
    if (!form.title.trim() || !form.price || !form.category.trim()) {
      setError("Please fill in title, price and category.");
      return false;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) {
      setError("Price must be greater than zero.");
      return false;
    }

    if (
      !form.stock.trim() ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0 ||
      !Number.isInteger(Number(form.soldCount)) ||
      Number(form.soldCount) < 0
    ) {
      setError("Stock and sold quantity must be whole numbers zero or greater.");
      return false;
    }

    return true;
  };

  // Add product to MongoDB
  const handleAddProduct = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const newProduct: ProductInput = {
      title: form.title.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      thumbnail: form.image.trim(),
      images: form.image.trim() ? [form.image.trim()] : [],
      colors: form.colors.split(",").map((color) => color.trim()).filter(Boolean),
      sizes: [],
      stock: Number(form.stock),
      soldCount: Number(form.soldCount),
    };

    setError("");
    addProductMutation.mutate(newProduct);
  };

  // Start editing a product
  const handleEdit = (product: Product) => {
    setEditingProduct(product);

    setForm({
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
  const handleUpdateProduct = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (!editingProduct) {
      setError("No product selected for editing.");
      return;
    }

    const updatedProduct: ProductInput = {
      title: form.title.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      thumbnail: form.image.trim(),
      images: form.image.trim() ? [form.image.trim()] : [],
      colors: form.colors.split(",").map((color) => color.trim()).filter(Boolean),
      sizes: [],
      stock: Number(form.stock),
      soldCount: Number(form.soldCount),
    };

    setError("");

    updateProductMutation.mutate({
      id: editingProduct.id,
      product: updatedProduct,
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
      <div className="mx-auto flex max-w-7xl gap-6 p-6">
        {/* Sidebar */}
        <aside className="w-64 shrink-0 rounded-xl bg-white p-4 shadow-sm">
          <div className="mb-6 px-3">
            <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>

            <p className="mt-1 text-sm text-gray-500">TechStore</p>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => {
                setActiveSection("dashboard");
                setError("");
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium ${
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
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium ${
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
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium ${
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
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium ${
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
        <main className="min-w-0 flex-1">
          {/* Dashboard */}
          {activeSection === "dashboard" && (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                  Admin Dashboard
                </h1>

                <p className="mt-1 text-gray-500">
                  Manage your store products, users and orders.
                </p>
              </div>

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

                    setForm({
                      title: "",
                      price: "",
                      category: "",
                      image: "",
                      description: "",
                      colors: "",
                      stock: "",
                      soldCount: "0",
                    });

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
                    onSubmit={
                      editingProduct ? handleUpdateProduct : handleAddProduct
                    }
                    className="grid gap-4 md:grid-cols-2"
                  >
                    <input
                      type="text"
                      name="title"
                      placeholder="Product title"
                      value={form.title}
                      onChange={handleChange}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <input
                      type="text"
                      name="colors"
                      placeholder="Colors (comma separated)"
                      value={form.colors}
                      onChange={handleChange}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <label className="flex flex-col gap-2 text-sm font-medium">
                      Quantity Available
                      <input
                        type="number"
                        name="stock"
                        min="0"
                        placeholder="Enter available quantity"
                        value={form.stock}
                        onChange={handleChange}
                        className="rounded-lg border px-4 py-3 font-normal outline-none focus:border-black"
                      />
                    </label>

                    <input
                      type="number"
                      name="price"
                      placeholder="Price"
                      min="0.01"
                      step="0.01"
                      value={form.price}
                      onChange={handleChange}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <input
                      type="text"
                      name="category"
                      placeholder="Category"
                      value={form.category}
                      onChange={handleChange}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <input
                      type="text"
                      name="image"
                      placeholder="Image URL"
                      value={form.image}
                      onChange={handleChange}
                      className="rounded-lg border px-4 py-3 outline-none focus:border-black"
                    />

                    <textarea
                      name="description"
                      placeholder="Product description"
                      value={form.description}
                      onChange={handleChange}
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
                            ${product.price}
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

              {users.length === 0 ? (
                <p className="text-gray-500">No registered users found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b text-left text-sm text-gray-500">
                        <th className="px-4 py-4">Name</th>
                        <th className="px-4 py-4">Email</th>
                      </tr>
                    </thead>

                    <tbody>
                      {users.map((user, index) => (
                        <tr key={index} className="border-b">
                          <td className="px-4 py-4 font-semibold">
                            {user.name}
                          </td>

                          <td className="px-4 py-4">{user.email}</td>
                        </tr>
                      ))}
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

              {filteredOrders.length === 0 ? (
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
                            ${Number(order.total || 0).toFixed(2)}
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
                                $
                                {(
                                  Number(item.price) * Number(item.quantity)
                                ).toFixed(2)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 border-t pt-5 text-sm text-gray-600">
                        <p>
                          Subtotal: ${Number(order.subtotal || 0).toFixed(2)}
                        </p>

                        <p>
                          Delivery: $
                          {Number(order.deliveryCharge || 0).toFixed(2)}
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
