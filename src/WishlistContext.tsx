import { createContext, useContext, useState } from "react";
import type { PropsWithChildren } from "react";
import { useToast } from "./ToastContext";
import type { Product } from "./types";

interface WishlistContextValue {
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (id: Product["id"]) => boolean;
  wishlistCount: number;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export const WishlistProvider = ({ children }: PropsWithChildren) => {
  const [wishlist, setWishlist] = useState<Product[]>([]);

  const { showToast } = useToast();

  // Add or remove from wishlist
  const toggleWishlist = (product: Product) => {
    setWishlist((currentWishlist) => {
      const alreadyLiked = currentWishlist.some(
        (item) => item.id === product.id,
      );

      // Remove from wishlist
      if (alreadyLiked) {
        showToast("Removed from wishlist", "error");

        return currentWishlist.filter((item) => item.id !== product.id);
      }

      // Add to wishlist
      showToast("Added to wishlist ");

      return [...currentWishlist, product];
    });
  };

  // Check if product is in wishlist
  const isInWishlist = (id: Product["id"]) => {
    return wishlist.some((item) => item.id === id);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        toggleWishlist,
        isInWishlist,
        wishlistCount: wishlist.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext)!;
