import { createContext, useContext, useState } from "react";
import type { PropsWithChildren } from "react";
import type { ToastType } from "./types";

interface ToastContextValue {
  showToast: (text: string, toastType?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider = ({ children }: PropsWithChildren) => {
  const [message, setMessage] = useState("");
  const [type, setType] = useState<ToastType>("success");

  const showToast = (text: string, toastType: ToastType = "success") => {
    setMessage(text);
    setType(toastType);

    setTimeout(() => {
      setMessage("");
    }, 2000);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast Message - Bottom Right */}
      {message && (
            <div
      className={`fixed left-4 right-4 top-4 z-[100] rounded-lg px-4 py-3 text-white shadow-lg sm:left-auto sm:right-6 sm:top-6 sm:w-fit sm:px-6 ${
        type === "success"
          ? "bg-green-500"
          : type === "error"
          ? "bg-red-500"
          : "bg-gray-800"
      }`}
    >
      {message}
    </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext)!;