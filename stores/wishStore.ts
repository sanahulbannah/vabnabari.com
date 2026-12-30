
import { toast } from "react-toastify";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type WishItem = {
  productId: string;
  variantId: string;
  sellingUnitId?: string;
  name: string;
  variantName: string;
  price: number;
  image: string;
  stock?: string
  category?: string
};

type WishState = {
  wishs: WishItem[];

  addToWish: (item: WishItem) => void;
  removeFromWish: (productId: string, variantId: string) => void;
  clearWish: () => void;
};

export const useWishStore = create<WishState>()(
  persist(
    (set, get) => ({
      wishs: [],

      // Add Wishlist
      addToWish: (item) => {
        const existing = get().wishs.find(
          (wish) =>
            wish.productId === item.productId &&
            wish.variantId === item.variantId
        );

        if (existing) {
          toast.error("পণ্যটি ইতোমধ্যে Wishlist-এ আছে");
          return;
        }

        set((state) => ({
          wishs: [...state.wishs, item],
        }));

        toast.success("Wishlist-এ যোগ হয়েছে");
      },

      removeFromWish: (productId, variantId) => {
        set((state) => ({
          wishs: state.wishs.filter(
            (wish) =>
              !(
                wish.productId === productId &&
                wish.variantId === variantId
              )
          ),
        }));

        toast.success("Wishlist থেকে সরানো হয়েছে");
      },

      clearWish: () => {
        set({ wishs: [] });
        toast.success("Wishlist খালি করা হয়েছে");
      },
    }),
    {
      name: "vabna-bari-wish",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
