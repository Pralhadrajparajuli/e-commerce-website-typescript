import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyPayment, type PaymentProvider } from "../api/paymentApi";
import useCartStore from "../store/cartStore";
import type { Order } from "../types";

const PaymentReturn = () => {
  const [searchParams] = useSearchParams();
  const removeSelectedItems = useCartStore((state) => state.removeSelectedItems);
  const [verification, setVerification] = useState<{
    query: string;
    order?: Order;
    message: string;
  } | null>(null);
  const requestStarted = useRef<string | null>(null);
  const query = searchParams.toString();
  const providerQuery = searchParams.get("provider");
  const esewaData =
    searchParams.get("data") ||
    providerQuery?.match(/^esewa\?data=(.+)$/)?.[1] ||
    undefined;
  const provider =
    providerQuery === "khalti"
      ? "khalti"
      : providerQuery === "esewa" || esewaData
        ? "esewa"
        : null;
  const paymentProvider: PaymentProvider | null =
    provider === "esewa" || provider === "khalti" ? provider : null;
  const reference =
    searchParams.get("reference") ||
    searchParams.get("purchase_order_id") ||
    undefined;
  const preflightMessage =
    searchParams.get("result") === "failure"
      ? "Payment was cancelled or not completed."
      : !paymentProvider
        ? "The payment provider could not be identified."
        : provider === "khalti" && searchParams.get("status") !== "Completed"
          ? "Payment was cancelled or not completed."
          : "";
  const shouldVerify = !preflightMessage;
  const currentVerification =
    verification?.query === query ? verification : null;

  useEffect(() => {
    if (
      !shouldVerify ||
      !paymentProvider ||
      requestStarted.current === query
    ) {
      return;
    }
    requestStarted.current = query;

    const verify = async () => {
      try {
        await useCartStore.getState().hydrate();
        const verifiedOrder = await verifyPayment(
          paymentProvider,
          provider === "esewa"
            ? {
                data: esewaData,
                reference,
              }
            : {
                pidx: searchParams.get("pidx") || undefined,
                reference,
              },
        );
        removeSelectedItems();
        setVerification({
          query,
          order: verifiedOrder,
          message: "Payment verified and your order has been placed.",
        });
      } catch (error) {
        setVerification({
          query,
          message:
            error instanceof Error
              ? error.message
              : "We could not verify your payment.",
        });
      }
    };

    void verify();
  }, [
    paymentProvider,
    provider,
    query,
    reference,
    removeSelectedItems,
    shouldVerify,
    searchParams,
  ]);

  const loading = shouldVerify && !currentVerification;
  const order = currentVerification?.order || null;
  const message = currentVerification?.message || preflightMessage;

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-3xl font-bold">
        {loading ? "Verifying payment" : order ? "Order placed" : "Payment update"}
      </h1>
      <p className="mt-4 text-gray-600">
        {loading ? "Please wait while we confirm your payment with the provider." : message}
      </p>
      {!loading && (
        <Link
          to={order ? "/account/orders" : "/checkout"}
          className="mt-6 inline-block rounded-lg bg-black px-5 py-3 font-semibold text-white"
        >
          {order ? "View your orders" : "Return to checkout"}
        </Link>
      )}
    </main>
  );
};

export default PaymentReturn;
