import { create } from "zustand";
import useToastStore from "./toastStore";
import { getUserData, saveWishlist } from "../api/userDataApi";
import type { Product } from "../types";

const persistWishlist = (wishlist: Product[]) => {
  if (!localStorage.getItem("token")) return;

  saveWishlist(wishlist).catch((error) => {
    useToastStore
      .getState()
      .showToast(
        error instanceof Error ? error.message : "Failed to save wishlist.",
        "error",
      );
  });
};

interface WishlistState {
  wishlist: Product[];
  hydrate: () => Promise<void>;
  clear: () => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (id: Product["id"]) => boolean;
  clearWishlist: () => void;
}

const useWishlistStore = create<WishlistState>((set, get) => ({
  wishlist: [],

  hydrate: async () => {
    if (!localStorage.getItem("token")) return;

    try {
      const data = await getUserData();
      set({ wishlist: data.wishlist || [] });
    } catch (error) {
      useToastStore
        .getState()
        .showToast(
          error instanceof Error ? error.message : "Failed to load wishlist.",
          "error",
        );
    }
  },

  clear: () => set({ wishlist: [] }),

  // Add or remove a product from the wishlist
  toggleWishlist: (product) => {
    const currentWishlist = get().wishlist;

    const alreadyLiked = currentWishlist.some(
      (item) => item.id === product.id
    );

    if (alreadyLiked) {
      const updatedWishlist = currentWishlist.filter(
        (item) => item.id !== product.id
      );
      set({
        wishlist: updatedWishlist,
      });
      persistWishlist(updatedWishlist);

      useToastStore
        .getState()
        .showToast("Removed from wishlist", "error");

      return;
    }

    set({
      wishlist: [...currentWishlist, product],
    });
    persistWishlist([...currentWishlist, product]);

    useToastStore
      .getState()
      .showToast("Added to wishlist");
  },

  // Check whether a product is in the wishlist
  isInWishlist: (id) => {
    return get().wishlist.some(
      (item) => item.id === id
    );
  },

  // Remove all wishlist products
  clearWishlist: () => {
    set({ wishlist: [] });
    persistWishlist([]);
  },
}));

export default useWishlistStore;