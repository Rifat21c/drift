import { create } from "zustand";
import type { AuthUser, CartItem, SortMode, View } from "../types";

type Filters = {
  category: string;
  size: string;
  color: string;
  maxPrice: number;
  sort: SortMode;
};

type DriftState = {
  view: View;
  user: AuthUser | null;
  loginError: string | null;
  selectedProductId: string;
  quickViewId: string | null;
  cartOpen: boolean;
  theme: "dark" | "light";
  search: string;
  filters: Filters;
  wishlist: string[];
  cart: CartItem[];
  recentlyViewed: string[];
  coupon: string;
  setView: (view: View) => void;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  selectProduct: (productId: string) => void;
  openQuickView: (productId: string) => void;
  closeQuickView: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleTheme: () => void;
  setSearch: (search: string) => void;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  toggleWishlist: (productId: string) => void;
  addToCart: (item: CartItem) => void;
  updateCartItem: (productId: string, size: string, color: string, quantity: number) => void;
  removeCartItem: (productId: string, size: string, color: string) => void;
  addRecentlyViewed: (productId: string) => void;
  setCoupon: (coupon: string) => void;
};

const cartKey = (item: Pick<CartItem, "productId" | "size" | "color">) =>
  `${item.productId}-${item.size}-${item.color}`;

const demoUsers: Array<AuthUser & { password: string }> = [
  {
    name: "Ari Studio",
    email: "user@drift.shop",
    password: "drift123",
    role: "customer",
    tier: "Static Gold",
  },
  {
    name: "Drop Manager",
    email: "admin@drift.shop",
    password: "driftadmin",
    role: "admin",
    tier: "Control Room",
  },
];

const getStoredUser = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return JSON.parse(window.localStorage.getItem("drift-user") ?? "null") as AuthUser | null;
  } catch {
    return null;
  }
};

export const useDriftStore = create<DriftState>((set) => ({
  view: "home",
  user: getStoredUser(),
  loginError: null,
  selectedProductId: "signal-oversized-tee",
  quickViewId: null,
  cartOpen: false,
  theme: "dark",
  search: "",
  filters: {
    category: "All",
    size: "All",
    color: "All",
    maxPrice: 220,
    sort: "newest",
  },
  wishlist: ["night-runner-hoodie"],
  cart: [],
  recentlyViewed: [],
  coupon: "",
  setView: (view) =>
    set((state) => {
      if (view === "dashboard" && !state.user) {
        return { view: "login", loginError: null };
      }

      if (view === "admin" && state.user?.role !== "admin") {
        return {
          view: "login",
          loginError: "Sign in with the admin demo account to open the control room.",
        };
      }

      return { view, loginError: null };
    }),
  login: (email, password) => {
    const account = demoUsers.find(
      (user) => user.email.toLowerCase() === email.trim().toLowerCase() && user.password === password,
    );

    if (!account) {
      set({ loginError: "Use a demo account below or check the email and password." });
      return false;
    }

    const { password: _password, ...user } = account;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("drift-user", JSON.stringify(user));
    }

    set({ user, loginError: null, view: "dashboard" });
    return true;
  },
  logout: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("drift-user");
    }

    set({ user: null, loginError: null, view: "home" });
  },
  selectProduct: (productId) =>
    set((state) => ({
      selectedProductId: productId,
      view: "product",
      recentlyViewed: [productId, ...state.recentlyViewed.filter((id) => id !== productId)].slice(0, 5),
    })),
  openQuickView: (productId) => set({ quickViewId: productId }),
  closeQuickView: () => set({ quickViewId: null }),
  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),
  toggleTheme: () => set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
  setSearch: (search) => set({ search, view: "shop" }),
  setFilter: (key, value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        [key]: value,
      },
      view: "shop",
    })),
  toggleWishlist: (productId) =>
    set((state) => ({
      wishlist: state.wishlist.includes(productId)
        ? state.wishlist.filter((id) => id !== productId)
        : [...state.wishlist, productId],
    })),
  addToCart: (item) =>
    set((state) => {
      const exists = state.cart.find((cartItem) => cartKey(cartItem) === cartKey(item));
      return {
        cartOpen: true,
        cart: exists
          ? state.cart.map((cartItem) =>
              cartKey(cartItem) === cartKey(item)
                ? { ...cartItem, quantity: cartItem.quantity + item.quantity }
                : cartItem,
            )
          : [...state.cart, item],
      };
    }),
  updateCartItem: (productId, size, color, quantity) =>
    set((state) => ({
      cart: state.cart
        .map((item) => (cartKey(item) === cartKey({ productId, size, color }) ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0),
    })),
  removeCartItem: (productId, size, color) =>
    set((state) => ({
      cart: state.cart.filter((item) => cartKey(item) !== cartKey({ productId, size, color })),
    })),
  addRecentlyViewed: (productId) =>
    set((state) => ({
      recentlyViewed: [productId, ...state.recentlyViewed.filter((id) => id !== productId)].slice(0, 5),
    })),
  setCoupon: (coupon) => set({ coupon }),
}));
