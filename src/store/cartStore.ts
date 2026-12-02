import { create } from "zustand";
import { getUserData, saveCart } from "../api/userDataApi";
import useToastStore from "./toastStore";
import type { CartItem, Product } from "../types";

type CartProduct = Product &
  Partial<Pick<CartItem, "selectedSize" | "selectedColor">>;

const persistCart = (cart: CartItem[]) => {
  if (!localStorage.getItem("token")) return;

  saveCart(cart).catch((error) => {
    useToastStore
      .getState()
      .showToast(
        error instanceof Error ? error.message : "Failed to save cart.",
        "error",
      );
  });
};

const sameCartItem = (item: CartItem, product: CartProduct | CartItem) =>
  String(item.id) === String(product.id) &&
  (item.selectedSize || "") === (product.selectedSize || "") &&
  (item.selectedColor || "") === (product.selectedColor || "");

const mergeCartItems = (cart: CartItem[]) =>
  cart.reduce<CartItem[]>((merged, item) => {
    const existing = merged.find((candidate) => sameCartItem(candidate, item));
    if (existing) {
      existing.quantity += Number(item.quantity) || 0;
      existing.selected = existing.selected || item.selected;
    } else {
      merged.push({ ...item, quantity: Number(item.quantity) || 1 });
    }
    return merged;
  }, []);

interface CartState {
  cart: CartItem[];
  hydrate: () => Promise<void>;
  clear: () => void;
  addToCart: (product: CartProduct, quantity?: number) => void;
  increaseQuantity: (cartItem: CartItem) => void;
  decreaseQuantity: (cartItem: CartItem) => void;
  removeFromCart: (cartItem: CartItem) => void;
  toggleSelection: (cartItem: CartItem) => void;
  selectAll: () => void;
  deselectAll: () => void;
  removeSelectedItems: () => void;
  updateCartItem: (
    originalItem: CartItem,
    product: CartProduct,
    quantity: number,
  ) => void;
  clearCart: () => void;
}

const useCartStore = create<CartState>((set, get) => ({
  cart: [],

  hydrate: async () => {
    if (!localStorage.getItem("token")) return;

    try {
      const data = await getUserData();
      set({ cart: mergeCartItems(data.cart || []) });
    } catch (error) {
      useToastStore
        .getState()
        .showToast(
          error instanceof Error ? error.message : "Failed to load cart.",
          "error",
        );
    }
  },

  clear: () => set({ cart: [] }),

  addToCart: (product, quantity = 1) => {
    let updatedCart: CartItem[] | undefined;
    set((state) => {
      const existingProduct = state.cart.find(
        (item) => sameCartItem(item, product)
      );

      if (existingProduct) {
        updatedCart = state.cart.map((item) =>
          sameCartItem(item, product)
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
        return {
          cart: updatedCart,
        };
      }

      updatedCart = [
        ...state.cart,
        {
          ...product,
          quantity,
          selected: false,
        },
      ];
      return {
        cart: updatedCart,
      };
    });
    persistCart(updatedCart || get().cart);
  },

  increaseQuantity: (cartItem) => {
    set((state) => ({
      cart: state.cart.map((item) =>
        sameCartItem(item, cartItem)
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      ),
    }));
    persistCart(get().cart);
  },

  decreaseQuantity: (cartItem) => {
    set((state) => ({
      cart: state.cart
        .map((item) =>
          sameCartItem(item, cartItem)
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item
        )
        .filter((item) => item.quantity > 0),
    }));
    persistCart(get().cart);
  },

  removeFromCart: (cartItem) => {
    set((state) => ({
      cart: state.cart.filter(
        (item) => !sameCartItem(item, cartItem)
      ),
    }));
    persistCart(get().cart);
  },

  toggleSelection: (cartItem) => {
    set((state) => ({
      cart: state.cart.map((item) =>
        sameCartItem(item, cartItem)
          ? {
              ...item,
              selected: !item.selected,
            }
          : item
      ),
    }));
    persistCart(get().cart);
  },

  selectAll: () => {
    set((state) => ({
      cart: state.cart.map((item) => ({
        ...item,
        selected: true,
      })),
    }));
    persistCart(get().cart);
  },

  deselectAll: () => {
    set((state) => ({
      cart: state.cart.map((item) => ({
        ...item,
        selected: false,
      })),
    }));
    persistCart(get().cart);
  },

  removeSelectedItems: () => {
    set((state) => ({
      cart: state.cart.filter(
        (item) => !item.selected
      ),
    }));
    persistCart(get().cart);
  },

  updateCartItem: (originalItem, product, quantity) => {
    let updatedCart: CartItem[] | undefined;
    set((state) => {
      const withoutOriginal = state.cart.filter(
        (item) => !sameCartItem(item, originalItem),
      );
      const existing = withoutOriginal.find((item) => sameCartItem(item, product));
      updatedCart = existing
        ? withoutOriginal.map((item) =>
            sameCartItem(item, product)
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [...withoutOriginal, { ...product, quantity, selected: originalItem.selected }];
      return { cart: updatedCart };
    });
    persistCart(updatedCart || get().cart);
  },

  clearCart: () => {
    set({ cart: [] });
    persistCart([]);
  },
}));

export default useCartStore;