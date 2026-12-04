import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import Order from "../models/Order";
import PaymentSession, {
  type PaymentItem,
  type PaymentProvider,
} from "../models/PaymentSession";
import Product from "../models/Product";
import protect from "../middleware/authMiddleware";

type Body = Record<string, unknown>;
type RecordValue = Record<string, unknown>;

class PaymentError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const amountToMinorUnits = (value: unknown): number | undefined => {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replaceAll(",", ""))
        : Number.NaN;

  return Number.isFinite(parsed) ? Math.round(parsed * 100) : undefined;
};

export const khaltiAmountMatches = (value: unknown, total: number): boolean => {
  const amount =
    typeof value === "number" || typeof value === "string"
      ? Number(value)
      : Number.NaN;
  return (
    Number.isSafeInteger(amount) &&
    amount === Math.round(total * 100)
  );
};

const buildPaymentItems = async (value: unknown): Promise<{
  items: PaymentItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}> => {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    throw new PaymentError("Select products before starting payment.", 400);
  }

  const requestedItems = value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      !Number.isInteger(item.id) ||
      item.id < 1 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      (item.selectedColor !== undefined &&
        typeof item.selectedColor !== "string") ||
      (item.selectedSize !== undefined && typeof item.selectedSize !== "string")
    ) {
      throw new PaymentError("Invalid product or quantity in checkout.", 400);
    }

    return {
      id: item.id,
      quantity: item.quantity,
      selectedColor: item.selectedColor as string | undefined,
      selectedSize: item.selectedSize as string | undefined,
    };
  });

  const ids = [...new Set(requestedItems.map((item) => item.id))];
  const products = await Product.find({ id: { $in: ids } }).lean();
  const productsById = new Map(
    products
      .filter((product) => typeof product.id === "number")
      .map((product) => [product.id as number, product]),
  );

  if (productsById.size !== ids.length) {
    throw new PaymentError("A product in your cart is no longer available.", 409);
  }

  const quantitiesById = new Map<number, number>();
  for (const item of requestedItems) {
    quantitiesById.set(
      item.id,
      (quantitiesById.get(item.id) || 0) + item.quantity,
    );
  }

  for (const [id, quantity] of quantitiesById) {
    const product = productsById.get(id);
    if (!product) {
      throw new PaymentError("A product in your cart is no longer available.", 409);
    }
    if (product.stock !== null && product.stock !== undefined && product.stock < quantity) {
      throw new PaymentError(`${product.title} does not have enough stock.`, 409);
    }
  }

  let subtotalInMinorUnits = 0;
  const items = requestedItems.map((requestedItem): PaymentItem => {
    const product = productsById.get(requestedItem.id);
    if (!product || !Number.isFinite(product.price) || product.price <= 0) {
      throw new PaymentError("A product in your cart has an invalid price.", 409);
    }

    const priceInMinorUnits = Math.round(product.price * 100);
    subtotalInMinorUnits += priceInMinorUnits * requestedItem.quantity;

    return {
      id: requestedItem.id,
      title: product.title,
      price: priceInMinorUnits / 100,
      category: product.category,
      image: product.image,
      quantity: requestedItem.quantity,
      selected: true,
      ...(requestedItem.selectedColor
        ? { selectedColor: requestedItem.selectedColor }
        : {}),
      ...(requestedItem.selectedSize
        ? { selectedSize: requestedItem.selectedSize }
        : {}),
    };
  });

  const deliveryInMinorUnits = subtotalInMinorUnits >= 10_000 ? 0 : 1_000;
  const totalInMinorUnits = subtotalInMinorUnits + deliveryInMinorUnits;

  return {
    items,
    subtotal: subtotalInMinorUnits / 100,
    deliveryCharge: deliveryInMinorUnits / 100,
    total: totalInMinorUnits / 100,
  };
};

const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

const signEsewaFields = (fields: RecordValue, secret: string) => {
  const message = ["total_amount", "transaction_uuid", "product_code"]
    .map((field) => `${field}=${String(fields[field])}`)
    .join(",");

  return createHmac("sha256", secret).update(message).digest("base64");
};

const decodeEsewaResponse = (encodedData: string): RecordValue => {
  try {
    const decoded: unknown = JSON.parse(
      Buffer.from(encodedData, "base64").toString("utf8"),
    );
    if (!isRecord(decoded)) {
      throw new Error("Invalid payment response.");
    }
    return decoded;
  } catch {
    throw new PaymentError("Invalid eSewa payment response.", 400);
  }
};

const verifyEsewaResponseSignature = (
  data: RecordValue,
  secret: string,
) => {
  const signedFieldNames = asString(data.signed_field_names);
  const signature = asString(data.signature);
  if (!signedFieldNames || !signature) {
    throw new PaymentError("eSewa response signature is missing.", 400);
  }

  const signedFields = signedFieldNames.split(",");
  const requiredFields = [
    "transaction_code",
    "status",
    "total_amount",
    "transaction_uuid",
    "product_code",
    "signed_field_names",
  ];
  if (
    requiredFields.some((field) => !signedFields.includes(field)) ||
    signedFields.includes("signature") ||
    signedFields.some(
      (field) =>
        !Object.prototype.hasOwnProperty.call(data, field) ||
        (typeof data[field] !== "string" && typeof data[field] !== "number"),
    )
  ) {
    throw new PaymentError("Invalid eSewa response signature fields.", 400);
  }

  const message = signedFields
    .map((field) => `${field}=${String(data[field])}`)
    .join(",");
  const expected = createHmac("sha256", secret).update(message).digest();
  const received = Buffer.from(signature, "base64");

  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw new PaymentError("eSewa payment signature did not match.", 400);
  }
};

const readProviderJson = async (
  response: Response,
  providerName: string,
): Promise<RecordValue> => {
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new PaymentError(`${providerName} returned an invalid response.`, 502);
  }

  if (!response.ok) {
    const detail = isRecord(data)
      ? asString(data.message) || asString(data.detail)
      : undefined;
    throw new PaymentError(
      detail
        ? `${providerName} request failed: ${detail}`
        : `${providerName} request failed.`,
      502,
    );
  }

  if (!isRecord(data)) {
    throw new PaymentError(`${providerName} returned an invalid response.`, 502);
  }

  return data;
};

const getEsewaStatus = async (
  reference: string,
  total: number,
  productCode: string,
) => {
  const url = new URL(
    "https://rc.esewa.com.np/api/epay/transaction/status/",
  );
  url.searchParams.set("product_code", productCode);
  url.searchParams.set("total_amount", total.toFixed(2));
  url.searchParams.set("transaction_uuid", reference);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
  });
  return readProviderJson(response, "eSewa");
};

const verifyKhaltiPayment = async (pidx: string) => {
  const secret = asString(process.env.KHALTI_SECRET_KEY);
  if (!secret) {
    throw new PaymentError("Khalti sandbox credentials are not configured.", 503);
  }

  const response = await fetch(
    "https://dev.khalti.com/api/v2/epayment/lookup/",
    {
      method: "POST",
      headers: {
        Authorization: `Key ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pidx }),
      signal: AbortSignal.timeout(10_000),
    },
  );

  return readProviderJson(response, "Khalti");
};

const getNextOrderId = async () => {
  const lastOrder = await Order.findOne().sort({ id: -1 }).select("id").lean();
  return lastOrder ? lastOrder.id + 1 : 1;
};

const router = Router();

const initiatePayment: RequestHandler<
  ParamsDictionary,
  unknown,
  Body
> = async (req, res, next) => {
  try {
    const providerName = req.params.provider;
    if (providerName !== "esewa" && providerName !== "khalti") {
      throw new PaymentError("Unsupported payment provider.", 400);
    }
    const provider: PaymentProvider = providerName;

    if (!req.user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }
    if (
      (provider === "esewa" && !asString(process.env.ESEWA_SECRET_KEY)) ||
      (provider === "khalti" && !asString(process.env.KHALTI_SECRET_KEY))
    ) {
      throw new PaymentError(
        `${provider === "esewa" ? "eSewa" : "Khalti"} sandbox credentials are not configured.`,
        503,
      );
    }

    const order = await buildPaymentItems(req.body.items);
    const reference = randomUUID().replaceAll("-", "");
    const session = await PaymentSession.create({
      reference,
      userId: req.user._id.toString(),
      provider,
      ...order,
      status: "pending",
    });

    if (provider === "esewa") {
      const productCode = asString(process.env.ESEWA_PRODUCT_CODE) || "EPAYTEST";
      const fields: RecordValue = {
        amount: order.subtotal.toFixed(2),
        tax_amount: "0",
        total_amount: order.total.toFixed(2),
        transaction_uuid: reference,
        product_code: productCode,
        product_service_charge: "0",
        product_delivery_charge: order.deliveryCharge.toFixed(2),
        success_url: `${getFrontendUrl()}/payment/return`,
        failure_url: `${getFrontendUrl()}/payment/return?provider=esewa&result=failure&reference=${reference}`,
        signed_field_names: "total_amount,transaction_uuid,product_code",
      };
      fields.signature = signEsewaFields(
        fields,
        process.env.ESEWA_SECRET_KEY!,
      );

      res.status(201).json({
        provider,
        formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
        fields,
      });
      return;
    }

    try {
      const response = await fetch(
        "https://dev.khalti.com/api/v2/epayment/initiate/",
        {
          method: "POST",
          headers: {
            Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            return_url: `${getFrontendUrl()}/payment/return?provider=khalti`,
            website_url: getFrontendUrl(),
            amount: Math.round(order.total * 100),
            purchase_order_id: reference,
            purchase_order_name: `TechStore ${reference.slice(0, 10)}`,
            customer_info: {
              name: req.user.name,
              email: req.user.email,
            },
          }),
          signal: AbortSignal.timeout(10_000),
        },
      );
      const data = await readProviderJson(response, "Khalti");
      const pidx = asString(data.pidx);
      const paymentUrl = asString(data.payment_url);
      if (!pidx || !paymentUrl) {
        throw new PaymentError("Khalti did not return a payment link.", 502);
      }

      await PaymentSession.updateOne(
        { _id: session._id },
        { $set: { providerPaymentId: pidx } },
      );
      res.status(201).json({ provider, reference, paymentUrl });
    } catch (error: unknown) {
      await PaymentSession.updateOne(
        { _id: session._id, status: "pending" },
        { $set: { status: "failed" } },
      );
      throw error;
    }
  } catch (error: unknown) {
    if (error instanceof PaymentError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    next(error);
  }
};

const verifyPayment: RequestHandler<
  ParamsDictionary,
  unknown,
  Body
> = async (req, res, next) => {
  let sessionId: unknown;

  try {
    const providerName = req.params.provider;
    if (providerName !== "esewa" && providerName !== "khalti") {
      throw new PaymentError("Unsupported payment provider.", 400);
    }
    const provider: PaymentProvider = providerName;
    if (!req.user) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    let reference = asString(req.body.reference);
    let esewaData: RecordValue | undefined;
    let pidx: string | undefined;

    if (provider === "esewa") {
      const encodedData = asString(req.body.data);
      const secret = asString(process.env.ESEWA_SECRET_KEY);
      if (!secret) {
        throw new PaymentError("eSewa sandbox credentials are not configured.", 503);
      }
      if (!encodedData) {
        throw new PaymentError("eSewa payment response is missing.", 400);
      }
      esewaData = decodeEsewaResponse(encodedData);
      verifyEsewaResponseSignature(esewaData, secret);
      reference = asString(esewaData.transaction_uuid);
    } else {
      pidx = asString(req.body.pidx);
      if (!reference || !pidx) {
        throw new PaymentError("Khalti payment reference is missing.", 400);
      }
    }

    if (!reference) {
      throw new PaymentError("Payment reference is missing.", 400);
    }

    const session = await PaymentSession.findOne({
      reference,
      userId: req.user._id.toString(),
      provider,
    });
    if (!session) {
      throw new PaymentError("Payment session was not found.", 404);
    }
    sessionId = session._id;

    if (
      provider === "esewa" &&
      esewaData &&
      (asString(esewaData.status) !== "COMPLETE" ||
        asString(esewaData.product_code) !==
          (asString(process.env.ESEWA_PRODUCT_CODE) || "EPAYTEST") ||
        amountToMinorUnits(esewaData.total_amount) !==
          Math.round(session.total * 100))
    ) {
      throw new PaymentError("eSewa payment details do not match the order.", 402);
    }
    if (provider === "khalti" && session.providerPaymentId !== pidx) {
      throw new PaymentError("Khalti payment reference does not match.", 400);
    }

    let providerTransactionId: string | undefined;
    if (provider === "esewa") {
      const status = await getEsewaStatus(
        reference,
        session.total,
        asString(process.env.ESEWA_PRODUCT_CODE) || "EPAYTEST",
      );
      if (
        asString(status.status) !== "COMPLETE" ||
        asString(status.transaction_uuid) !== reference ||
        asString(status.product_code) !==
          (asString(process.env.ESEWA_PRODUCT_CODE) || "EPAYTEST") ||
        amountToMinorUnits(status.total_amount) !==
          Math.round(session.total * 100)
      ) {
        throw new PaymentError("eSewa could not verify this payment.", 402);
      }
      providerTransactionId =
        asString(status.ref_id) || asString(esewaData?.transaction_code);
    } else if (pidx) {
      const status = await verifyKhaltiPayment(pidx);
      if (
        asString(status.status) !== "Completed" ||
        asString(status.pidx) !== pidx ||
        !khaltiAmountMatches(status.total_amount, session.total)
      ) {
        throw new PaymentError("Khalti could not verify this payment.", 402);
      }
      providerTransactionId = asString(status.transaction_id);
    }

    const existingOrder = await Order.findOne({
      transactionUuid: reference,
      userEmail: req.user.email,
    });
    if (existingOrder) {
      await PaymentSession.updateOne(
        { _id: session._id },
        { $set: { status: "completed", orderId: existingOrder.id } },
      );
      res.status(200).json(existingOrder);
      return;
    }

    const lockedSession = await PaymentSession.findOneAndUpdate(
      { _id: session._id, status: "pending" },
      { $set: { status: "processing" } },
      { new: true },
    );
    if (!lockedSession) {
      throw new PaymentError("This payment is already being processed.", 409);
    }

    const quantitiesById = new Map<number, number>();
    for (const item of lockedSession.items) {
      quantitiesById.set(
        item.id,
        (quantitiesById.get(item.id) || 0) + item.quantity,
      );
    }

    const productIds = [...quantitiesById.keys()];
    const products = await Product.find({ id: { $in: productIds } }).lean();
    const productsById = new Map(
      products
        .filter((product) => typeof product.id === "number")
        .map((product) => [product.id as number, product]),
    );
    for (const [id, quantity] of quantitiesById) {
      const product = productsById.get(id);
      if (!product) {
        throw new PaymentError("A paid product is no longer available.", 409);
      }
      if (product.stock !== null && product.stock !== undefined && product.stock < quantity) {
        throw new PaymentError(`${product.title} no longer has enough stock.`, 409);
      }
    }

    const changedProducts: Array<{
      id: number;
      quantity: number;
      trackStock: boolean;
    }> = [];
    try {
      for (const [id, quantity] of quantitiesById) {
        const product = productsById.get(id);
        if (!product) continue;
        const trackStock =
          product.stock !== null && product.stock !== undefined;
        const result = await Product.updateOne(
          {
            id,
            ...(trackStock ? { stock: { $gte: quantity } } : {}),
          },
          {
            $inc: {
              soldCount: quantity,
              ...(trackStock ? { stock: -quantity } : {}),
            },
          },
        );
        if (result.matchedCount !== 1) {
          throw new PaymentError(`${product.title} no longer has enough stock.`, 409);
        }
        changedProducts.push({ id, quantity, trackStock });
      }

      const order = await Order.create({
        id: await getNextOrderId(),
        userName: req.user.name,
        userEmail: req.user.email,
        items: lockedSession.items,
        subtotal: lockedSession.subtotal,
        deliveryCharge: lockedSession.deliveryCharge,
        total: lockedSession.total,
        paymentMethod: provider === "esewa" ? "eSewa" : "Khalti",
        paymentStatus: "Paid",
        orderStatus: "Processing",
        address: req.user.address || "",
        transactionUuid: reference,
        createdAt: new Date(),
        hiddenFromUser: false,
      });

      await PaymentSession.updateOne(
        { _id: lockedSession._id, status: "processing" },
        {
          $set: {
            status: "completed",
            orderId: order.id,
            ...(providerTransactionId ? { providerPaymentId: providerTransactionId } : {}),
          },
        },
      );
      res.status(201).json(order);
    } catch (error: unknown) {
      for (const changed of changedProducts.reverse()) {
        await Product.updateOne(
          { id: changed.id },
          {
            $inc: {
              soldCount: -changed.quantity,
              ...(changed.trackStock ? { stock: changed.quantity } : {}),
            },
          },
        );
      }
      await PaymentSession.updateOne(
        { _id: lockedSession._id, status: "processing" },
        { $set: { status: "pending" } },
      );
      throw error;
    }
  } catch (error: unknown) {
    if (error instanceof PaymentError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    if (sessionId) {
      await PaymentSession.updateOne(
        { _id: sessionId, status: "processing" },
        { $set: { status: "pending" } },
      );
    }
    next(error);
  }
};

router.post("/:provider/initiate", protect, initiatePayment);
router.post("/:provider/verify", protect, verifyPayment);

export default router;
