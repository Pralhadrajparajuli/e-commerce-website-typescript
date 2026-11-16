const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const UserOrderView = require("../models/UserOrderView");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

const getNextOrderId = async () => {
  const lastOrder = await Order.findOne().sort({ id: -1 }).select("id").lean();
  return lastOrder ? lastOrder.id + 1 : 1;
};

router.post("/", protect, async (req, res, next) => {
  try {
    const {
      items,
      subtotal,
      deliveryCharge,
      total,
      paymentMethod,
      paymentStatus,
      orderStatus,
      address,
      transactionUuid,
      createdAt,
    } = req.body;

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      typeof subtotal !== "number" ||
      typeof deliveryCharge !== "number" ||
      typeof total !== "number" ||
      typeof paymentMethod !== "string" ||
      !paymentMethod.trim()
    ) {
      return res.status(400).json({ message: "Invalid order details." });
    }

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(item.id) || !Number.isInteger(quantity) || quantity < 1) {
        throw Object.assign(new Error("Invalid order item."), { status: 400 });
      }

      const product = await Product.findOne({ id: item.id });
      if (!product) {
        throw Object.assign(new Error(`Product ${item.id} was not found.`), {
          status: 404,
        });
      }

      if (product.stock !== null && product.stock < quantity) {
        throw Object.assign(
          new Error(`${product.title} does not have enough stock.`),
          { status: 409 },
        );
      }

      const update = { $inc: { soldCount: quantity } };
      if (product.stock !== null) update.$inc.stock = -quantity;
      await Product.updateOne({ _id: product._id }, update);
    }

    const order = await Order.create({
      id: await getNextOrderId(),
      userName: req.user.name,
      userEmail: req.user.email,
      items,
      subtotal,
      deliveryCharge,
      total,
      paymentMethod: paymentMethod.trim(),
      paymentStatus: paymentStatus || "Paid",
      orderStatus: orderStatus || "Processing",
      address: typeof address === "string" ? address : req.user.address,
      transactionUuid: transactionUuid || `TXN-${Date.now()}`,
      createdAt: createdAt || new Date(),
    });

    res.status(201).json(order);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const hiddenOrders = await UserOrderView.find({
      userEmail: req.user.email,
      hidden: true,
    }).select("orderId -_id").lean();
    const hiddenOrderIds = hiddenOrders.map((entry) => entry.orderId);
    const orders = await Order.find({
      userEmail: req.user.email,
      id: { $nin: hiddenOrderIds },
      hiddenFromUser: { $ne: true },
    }).sort({ createdAt: -1 }).lean();
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
});

router.put("/mine/:id/cancel", protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({
      id: Number(req.params.id),
      userEmail: req.user.email,
    });

    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.orderStatus !== "Processing") {
      return res.status(409).json({
        message: "Only processing orders can be cancelled.",
      });
    }

    order.orderStatus = "Cancelled";
    await order.save();

    for (const item of order.items) {
      const quantity = Number(item.quantity);
      if (Number.isInteger(quantity) && quantity > 0) {
        const update = { $inc: { soldCount: -quantity } };
        const product = await Product.findOne({ id: item.id });
        if (product?.stock !== null && product) update.$inc.stock = quantity;
        if (product) await Product.updateOne({ _id: product._id }, update);
      }
    }

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
});

router.put("/:id/status", async (req, res, next) => {
  try {
    const allowedStatuses = ["Processing", "Shipped", "Delivered", "Cancelled"];
    if (!allowedStatuses.includes(req.body.orderStatus)) {
      return res.status(400).json({ message: "Invalid order status." });
    }

    const existingOrder = await Order.findOne({ id: Number(req.params.id) });
    if (!existingOrder) {
      return res.status(404).json({ message: "Order not found." });
    }
    const invalidTransition =
      (existingOrder.orderStatus === "Shipped" &&
        ["Processing", "Cancelled"].includes(req.body.orderStatus)) ||
      ["Delivered", "Cancelled"].includes(existingOrder.orderStatus);
    if (invalidTransition) {
      return res.status(409).json({
        message: `Order cannot change from ${existingOrder.orderStatus}.`,
      });
    }

    existingOrder.orderStatus = req.body.orderStatus;
    const order = await existingOrder.save();

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
});

router.delete("/mine/:id", protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({
      id: Number(req.params.id),
      userEmail: req.user.email,
    });

    if (!order) return res.status(404).json({ message: "Order not found." });
    await UserOrderView.updateOne(
      { orderId: order.id, userEmail: req.user.email },
      { $set: { hidden: true } },
      { upsert: true },
    );
    res.status(200).json({ message: "Order removed from your order history." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
