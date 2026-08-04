import type { AdminStats, AuthUser, CartItem, Order, Product, ShippingAddress } from "./types";

const rawBase = import.meta.env.VITE_API_BASE_URL ?? "";
const API_BASE = rawBase.replace(/\/$/, "");

type ApiErrorPayload = {
  detail?: string;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = (await response.json().catch(() => ({}))) as T & ApiErrorPayload;

  if (!response.ok) {
    throw new Error(data.detail ?? "The backend request failed.");
  }

  return data;
}

export async function fetchProducts(): Promise<Product[]> {
  const data = await request<{ products: Product[] }>("/api/products/");
  return data.products;
}

export async function fetchOrders(email?: string): Promise<Order[]> {
  const query = email ? `?email=${encodeURIComponent(email)}` : "";
  const data = await request<{ orders: Order[] }>(`/api/orders/${query}`);
  return data.orders;
}

export async function fetchAdminOrders(): Promise<Order[]> {
  const data = await request<{ orders: Order[] }>("/api/admin/orders/");
  return data.orders;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return request<AdminStats>("/api/admin/stats/");
}

export async function registerWithBackend(name: string, email: string, password: string, phone: string): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>("/api/auth/register/", {
    method: "POST",
    body: JSON.stringify({ name, email, password, phone }),
  });
  return data.user;
}

export async function loginWithBackend(email: string, password: string): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function logoutFromBackend(): Promise<void> {
  await request<{ status: string }>("/api/auth/logout/", { method: "POST" });
}

export async function createOrder(payload: {
  cart: CartItem[];
  coupon: string;
  customer: AuthUser | null;
  shipping: ShippingAddress;
  paymentMethod: string;
}): Promise<Order> {
  const data = await request<{ order: Order }>("/api/orders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.order;
}
