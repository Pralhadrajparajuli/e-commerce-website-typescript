import { X, Trash2 } from "lucide-react";
import useWishlistStore from "../store/wishlistStore";
import { formatNpr } from "../utils/currency";

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const WishlistDrawer = ({ isOpen, onClose }: WishlistDrawerProps) => {
  const wishlist = useWishlistStore((state) => state.wishlist);
  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  );

  if (!isOpen) return null;

  return (
    <>
      {/* Background overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/30"
        onClick={onClose}
      />

      {/* Wishlist drawer */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[400px] flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-4 sm:px-6 sm:py-5">
          <h2 className="text-xl font-bold">
            My Wishlist
          </h2>

          <button type="button" onClick={onClose} aria-label="Close wishlist">
            <X size={24} />
          </button>
        </div>

        {/* Wishlist items */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {wishlist.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-gray-500">
                Your wishlist is empty.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {wishlist.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 border-b pb-5"
                >
                  {/* Product image */}
                  <div className="h-24 w-24 flex-shrink-0 rounded-xl bg-gray-100 p-3">
                    <img
                      src={
                        item.image ||
                        item.thumbnail ||
                        item.images?.[0]
                      }
                      alt={item.title}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Product information */}
                  <div className="flex flex-1 justify-between">
                    <div>
                      <h3 className="line-clamp-2 text-sm font-semibold">
                        {item.title}
                      </h3>

                      <p className="mt-2 font-bold">
                        {formatNpr(item.price)}
                      </p>
                    </div>

                    {/* Remove button */}
                    <button
                      onClick={() => toggleWishlist(item)}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WishlistDrawer;