
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type CartItem = {
  productId: string;
  variantId: string;
  sellingUnitId: string;

  name: string;
  variantName: string;
  price: number;
  image: string;
  quantity: number;
};

type CartState = {
  carts: CartItem[];

  addToCart: (item: CartItem) => boolean;

  increaseQuantity: (
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) => void;

  decreaseQuantity: (
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) => void;

  removeItem: (
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) => void;

  clearCart: () => void;

  getTotalQuantity: () => number;
  getSubtotal: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      carts: [],

      addToCart: (item) => {
        const existing = get().carts.find(
          (cart) =>
            cart.productId === item.productId &&
            cart.variantId === item.variantId &&
            cart.sellingUnitId === item.sellingUnitId
        );

        if (existing) {
          set((state) => ({
            carts: state.carts.map((cart) =>
              cart.productId === item.productId &&
              cart.variantId === item.variantId &&
              cart.sellingUnitId === item.sellingUnitId
                ? {
                    ...cart,
                    quantity: cart.quantity + item.quantity,
                  }
                : cart
            ),
          }));
        } else {
          set((state) => ({
            carts: [...state.carts, item],
          }));
        }

        return true;
      },

      increaseQuantity: (variantId, productId, sellingUnitId) => {
        set((state) => ({
          carts: state.carts.map((item) =>
            item.variantId === variantId &&
            item.productId === productId &&
            item.sellingUnitId === sellingUnitId
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        }));
      },

      decreaseQuantity: (variantId, productId, sellingUnitId) => {
        set((state) => ({
          carts: state.carts
            .map((item) =>
              item.variantId === variantId &&
              item.productId === productId &&
              item.sellingUnitId === sellingUnitId
                ? { ...item, quantity: item.quantity - 1 }
                : item
            )
            .filter((item) => item.quantity > 0),
        }));
      },

      removeItem: (variantId, productId, sellingUnitId) => {
        set((state) => ({
          carts: state.carts.filter(
            (item) =>
              !(
                item.variantId === variantId &&
                item.productId === productId &&
                item.sellingUnitId === sellingUnitId
              )
          ),
        }));
      },

      clearCart: () => set({ carts: [] }),

      getTotalQuantity: () =>
        get().carts.reduce(
          (total, item) => total + item.quantity,
          0
        ),

      getSubtotal: () =>
        get().carts.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        ),
    }),
    {
      name: "vabna-bari-cart",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
