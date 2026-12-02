import {
  Router,
  type RequestHandler,
} from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import Order from "../models/Order";
import Product from "../models/Product";
import UserOrderView from "../models/UserOrderView";
import protect from "../middleware/authMiddleware";

type Body = Record<string, unknown>;

interface OrderItemInput extends Record<string, unknown> {
  id: number;
  quantity: unknown;
}

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUnknownArray = (value: unknown): value is unknown[] =>
  Array.isArray(value);

const isOrderItem = (value: unknown): value is OrderItemInput =>
  isRecord(value) && typeof value.id === "number";

const normalizeCreatedAt = (value: unknown): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value);
  }
  throw new HttpError("Invalid order date.", 400);
};

const getNextOrderId = async (): Promise<number> => {
  const lastOrder = await Order.findOne().sort({ id: -1 }).select("id").lean();
  return lastOrder ? lastOrder.id + 1 : 1;
};

const router = Router();

const createOrder: RequestHandler<ParamsDictionary, unknown, Body> = async (
  req,
  res,
  next,
) => {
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
    const user = req.user;

    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    if (
      !isUnknownArray(items) ||
      items.length === 0 ||
      typeof subtotal !== "number" ||
      typeof deliveryCharge !== "number" ||
      typeof total !== "number" ||
      typeof paymentMethod !== "string" ||
      !paymentMethod.trim()
    ) {
      res.status(400).json({ message: "Invalid order details." });
      return;
    }

    for (const rawItem of items) {
      if (!isOrderItem(rawItem)) {
        throw new HttpError("Invalid order item.", 400);
      }
      const quantity = Number(rawItem.quantity);
      if (!Number.isInteger(rawItem.id) || !Number.isInteger(quantity) || quantity < 1) {
        throw new HttpError("Invalid order item.", 400);
      }

      const product = await Product.findOne({ id: rawItem.id });
      if (!product) {
        throw new HttpError(`Product ${rawItem.id} was not found.`, 404);
      }

      if (product.stock !== null && product.stock < quantity) {
        throw new HttpError(`${product.title} does not have enough stock.`, 409);
      }

      await Product.updateOne(
        { _id: product._id },
        {
          $inc: {
            soldCount: quantity,
            ...(product.stock !== null ? { stock: -quantity } : {}),
          },
        },
      );
    }

    const order = await Order.create({
      id: await getNextOrderId(),
      userName: user.name,
      userEmail: user.email,
      items,
      subtotal,
      deliveryCharge,
      total,
      paymentMethod: paymentMethod.trim(),
      paymentStatus: paymentStatus ? String(paymentStatus) : "Paid",
      orderStatus: orderStatus ? String(orderStatus) : "Processing",
      address: typeof address === "string" ? address : user.address,
      transactionUuid: transactionUuid
        ? String(transactionUuid)
        : `TXN-${Date.now()}`,
      createdAt: normalizeCreatedAt(createdAt),
      hiddenFromUser: false,
    });

    res.status(201).json(order);
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    next(error);
  }
};

const listOrders: RequestHandler = async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    res.status(200).json(orders);
  } catch (error: unknown) {
    next(error);
  }
};

const listMyOrders: RequestHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const hiddenOrders = await UserOrderView.find({
      userEmail: user.email,
      hidden: true,
    })
      .select("orderId -_id")
      .lean();
    const hiddenOrderIds = hiddenOrders.map((entry) => entry.orderId);
    const orders = await Order.find({
      userEmail: user.email,
      id: { $nin: hiddenOrderIds },
      hiddenFromUser: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json(orders);
  } catch (error: unknown) {
    next(error);
  }
};

const cancelMyOrder: RequestHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const order = await Order.findOne({
      id: Number(req.params.id),
      userEmail: user.email,
    });

    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    if (order.orderStatus !== "Processing") {
      res.status(409).json({ message: "Only processing orders can be cancelled." });
      return;
    }

    order.orderStatus = "Cancelled";
    await order.save();

    for (const rawItem of order.items) {
      if (!isOrderItem(rawItem)) continue;
      const quantity = Number(rawItem.quantity);
      if (Number.isInteger(quantity) && quantity > 0) {
        const product = await Product.findOne({ id: rawItem.id });
        if (product) {
          await Product.updateOne(
            { _id: product._id },
            {
              $inc: {
                soldCount: -quantity,
                ...(product.stock !== null ? { stock: quantity } : {}),
              },
            },
          );
        }
      }
    }

    res.status(200).json(order);
  } catch (error: unknown) {
    next(error);
  }
};

const orderStatuses = [
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
type OrderStatus = (typeof orderStatuses)[number];
const isOrderStatus = (value: unknown): value is OrderStatus =>
  typeof value === "string" &&
  orderStatuses.some((status) => status === value);

const updateOrderStatus: RequestHandler<ParamsDictionary, unknown, Body> = async (
  req,
  res,
  next,
) => {
  try {
    const newStatus = req.body.orderStatus;
    if (!isOrderStatus(newStatus)) {
      res.status(400).json({ message: "Invalid order status." });
      return;
    }

    const existingOrder = await Order.findOne({ id: Number(req.params.id) });
    if (!existingOrder) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    const invalidTransition =
      (existingOrder.orderStatus === "Shipped" &&
        (newStatus === "Processing" || newStatus === "Cancelled")) ||
      existingOrder.orderStatus === "Delivered" ||
      existingOrder.orderStatus === "Cancelled";
    if (invalidTransition) {
      res.status(409).json({
        message: `Order cannot change from ${existingOrder.orderStatus}.`,
      });
      return;
    }

    existingOrder.orderStatus = newStatus;
    const order = await existingOrder.save();
    res.status(200).json(order);
  } catch (error: unknown) {
    next(error);
  }
};

const hideMyOrder: RequestHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const order = await Order.findOne({
      id: Number(req.params.id),
      userEmail: user.email,
    });

    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    await UserOrderView.updateOne(
      { orderId: order.id, userEmail: user.email },
      { $set: { hidden: true } },
      { upsert: true },
    );
    res.status(200).json({ message: "Order removed from your order history." });
  } catch (error: unknown) {
    next(error);
  }
};

router.post("/", protect, createOrder);
router.get("/", listOrders);
router.get("/mine", protect, listMyOrders);
router.put("/mine/:id/cancel", protect, cancelMyOrder);
router.put("/:id/status", updateOrderStatus);
router.delete("/mine/:id", protect, hideMyOrder);

export default router;
