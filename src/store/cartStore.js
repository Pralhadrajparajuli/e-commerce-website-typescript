import { create } from "zustand";
import { getUserData, saveCart } from "../api/userDataApi";
import useToastStore from "./toastStore";

const persistCart = (cart) => {
  if (!localStorage.getItem("token")) return;

  saveCart(cart).catch((error) => {
    useToastStore.getState().showToast(error.message, "error");
  });
};

const useCartStore = create((set, get) => ({
  cart: [],

  hydrate: async () => {
    if (!localStorage.getItem("token")) return;

    try {
      const data = await getUserData();
      set({ cart: data.cart || [] });
    } catch (error) {
      useToastStore.getState().showToast(error.message, "error");
    }
  },

  clear: () => set({ cart: [] }),

  addToCart: (product, quantity = 1) => {
    let updatedCart;
    set((state) => {
      const existingProduct = state.cart.find(
        (item) =>
          item.id === product.id &&
          (item.selectedSize || "") === (product.selectedSize || "") &&
          (item.selectedColor || "") === (product.selectedColor || "")
      );

      if (existingProduct) {
        updatedCart = state.cart.map((item) =>
          item.id === product.id
            && (item.selectedSize || "") === (product.selectedSize || "")
            && (item.selectedColor || "") === (product.selectedColor || "")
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

  increaseQuantity: (id) => {
    set((state) => ({
      cart: state.cart.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      ),
    }));
    persistCart(get().cart);
  },

  decreaseQuantity: (id) => {
    set((state) => ({
      cart: state.cart
        .map((item) =>
          item.id === id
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

  removeFromCart: (id) => {
    set((state) => ({
      cart: state.cart.filter(
        (item) => item.id !== id
      ),
    }));
    persistCart(get().cart);
  },

  toggleSelection: (id) => {
    set((state) => ({
      cart: state.cart.map((item) =>
        item.id === id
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

  clearCart: () => {
    set({ cart: [] });
    persistCart([]);
  },
}));

export default useCartStore;