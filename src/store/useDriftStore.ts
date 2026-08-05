import { create } from "zustand";
import {
  createOrder,
  fetchAdminOrders,
  fetchAdminStats,
  fetchOrders,
  fetchProducts,
  loginWithBackend,
  logoutFromBackend,
  registerWithBackend,
} from "../api";
import { products as fallbackProducts } from "../data/products";
import type { AdminStats, AuthUser, CartItem, Order, Product, ShippingAddress, SortMode, View } from "../types";

type Filters = {
  category: string;
  size: string;
  color: string;
  maxPrice: number;
  sort: SortMode;
};

type BackendStatus = "idle" | "loading" | "ready" | "offline";

const emptyStats: AdminStats = {
  products: 0,
  orders: 0,
  revenue: 0,
  customers: 0,
};

type DriftState = {
  view: View;
  user: AuthUser | null;
  loginError: string | null;
  checkoutError: string | null;
  isProcessing: boolean;
  backendStatus: BackendStatus;
  backendError: string | null;
  products: Product[];
  orders: Order[];
  adminOrders: Order[];
  adminStats: AdminStats;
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
  loadBackend: () => Promise<void>;
  setView: (view: View) => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, phone: string) => Promise<boolean>;
  logout: () => void;
  placeOrder: (shipping: ShippingAddress, paymentMethod: string) => Promise<boolean>;
  refreshAdmin: () => Promise<void>;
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

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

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

const loadAdminData = async () => {
  const [adminOrders, adminStats] = await Promise.all([fetchAdminOrders(), fetchAdminStats()]);
  return { adminOrders, adminStats };
};

export const useDriftStore = create<DriftState>((set, get) => ({
  view: "home",
  user: getStoredUser(),
  loginError: null,
  checkoutError: null,
  isProcessing: false,
  backendStatus: "idle",
  backendError: null,
  products: fallbackProducts,
  orders: [],
  adminOrders: [],
  adminStats: emptyStats,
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
  wishlist: [],
  cart: [],
  recentlyViewed: [],
  coupon: "",
  loadBackend: async () => {
    set({ backendStatus: "loading", backendError: null });

    try {
      const user = get().user;
      const products = await fetchProducts();
      const orders = user?.email ? await fetchOrders(user.email).catch(() => []) : [];
      const adminData =
        user?.role === "admin"
          ? await loadAdminData().catch(() => ({ adminOrders: [], adminStats: emptyStats }))
          : { adminOrders: [], adminStats: emptyStats };

      set({
        products: products.length ? products : fallbackProducts,
        orders,
        ...adminData,
        backendStatus: "ready",
        backendError: null,
      });
    } catch (error) {
      set({
        products: fallbackProducts,
        orders: [],
        adminOrders: [],
        adminStats: emptyStats,
        backendStatus: "offline",
        backendError: getErrorMessage(error),
      });
    }
  },
  setView: (view) =>
    set((state) => {
      if (view === "checkout" && !state.user) {
        return {
          view: "login",
          loginError: "Sign in or create a customer account before checkout.",
        };
      }

      if (view === "dashboard" && !state.user) {
        return { view: "login", loginError: null };
      }

      if (view === "admin" && state.user?.role !== "admin") {
        return {
          view: "login",
          loginError: "Sign in with the store owner account to open order management.",
        };
      }

      return { view, loginError: null };
    }),
  login: async (email, password) => {
    set({ isProcessing: true });
    try {
      const user = await loginWithBackend(email, password);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("drift-user", JSON.stringify(user));
      }

      const orders = await fetchOrders(user.email).catch(() => []);
      const adminData = user.role === "admin" ? await loadAdminData().catch(() => ({ adminOrders: [], adminStats: emptyStats })) : {};
      set({ user, orders, ...adminData, loginError: null, view: "dashboard", isProcessing: false });
      return true;
    } catch (error) {
      set({ loginError: getErrorMessage(error) || "Invalid email or password.", isProcessing: false });
      return false;
    }
  },
  register: async (name, email, password, phone) => {
    set({ isProcessing: true });
    try {
      const user = await registerWithBackend(name, email, password, phone);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("drift-user", JSON.stringify(user));
      }

      set({ user, orders: [], loginError: null, view: "dashboard", isProcessing: false });
      return true;
    } catch (error) {
      set({ loginError: getErrorMessage(error), isProcessing: false });
      return false;
    }
  },
  logout: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("drift-user");
    }

    void logoutFromBackend().catch(() => undefined);
    set({ user: null, loginError: null, view: "home", orders: [], adminOrders: [], adminStats: emptyStats });
  },
  placeOrder: async (shipping, paymentMethod) => {
    const { cart, coupon, user } = get();
    if (cart.length === 0) {
      set({ checkoutError: "Add at least one item before placing an order." });
      return false;
    }

    if (!user) {
      set({
        checkoutError: "Sign in or create a customer account before checkout.",
        loginError: "Sign in or create a customer account before checkout.",
        view: "login",
      });
      return false;
    }

    set({ isProcessing: true, checkoutError: null });

    try {
      const registeredShipping = {
        ...shipping,
        email: user.email,
        phone: shipping.phone || user.phone || "",
      };
      const order = await createOrder({ cart, coupon, customer: user, shipping: registeredShipping, paymentMethod });
      const products = await fetchProducts().catch(() => get().products);
      const orders = await fetchOrders(user.email).catch(() => [order]);
      const adminData =
        user?.role === "admin" ? await loadAdminData().catch(() => ({ adminOrders: get().adminOrders, adminStats: get().adminStats })) : {};

      set({
        orders,
        products,
        ...adminData,
        cart: [],
        coupon: "",
        cartOpen: false,
        checkoutError: null,
        isProcessing: false,
        view: "tracking",
      });
      return true;
    } catch (error) {
      set({ checkoutError: getErrorMessage(error), isProcessing: false });
      return false;
    }
  },
  refreshAdmin: async () => {
    const adminData = await loadAdminData();
    set(adminData);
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
