import { create } from "zustand";
import type { ToastType } from "../types";

let toastTimer: ReturnType<typeof setTimeout> | undefined;

interface ToastState {
  message: string;
  type: ToastType;
  showToast: (text: string, toastType?: ToastType) => void;
  hideToast: () => void;
}

const useToastStore = create<ToastState>((set) => ({
  message: "",
  type: "success",

  showToast: (text, toastType = "success") => {
    clearTimeout(toastTimer);

    set({
      message: text,
      type: toastType,
    });

    toastTimer = setTimeout(() => {
      set({ message: "" });
    }, 2000);
  },

  hideToast: () => {
    clearTimeout(toastTimer);
    set({ message: "" });
  },
}));

export default useToastStore;