export type View =
  | "home"
  | "shop"
  | "product"
  | "login"
  | "checkout"
  | "dashboard"
  | "admin"
  | "tracking";

export type AuthUser = {
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
  tier: string;
};

export type ShippingAddress = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
  country: string;
};

export type OrderLine = {
  productId: string;
  name: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  status: string;
  date: string;
  items: string[];
  total: number;
  progress: number;
  customer?: {
    name: string;
    email: string;
    phone: string;
  };
  shipping?: ShippingAddress;
  cart?: OrderLine[];
  subtotal?: number;
  discount?: number;
  shippingTotal?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  confirmationEmailStatus?: "pending" | "sent" | "not_configured" | "failed";
  confirmationEmailError?: string;
  confirmationEmailSentAt?: string | null;
  createdAt?: string;
};

export type AdminStats = {
  products: number;
  orders: number;
  revenue: number;
  customers: number;
};

export type ProductColor = {
  name: string;
  value: string;
};

export type Product = {
  id: string;
  name: string;
  category: "T-Shirts" | "Hoodies" | "Sweatpants" | "Outerwear" | "Accessories";
  drop: string;
  price: number;
  compareAt?: number;
  rating: number;
  reviews: number;
  tags: string[];
  sizes: string[];
  colors: ProductColor[];
  image: string;
  gallery: string[];
  description: string;
  stock: number;
  isNew?: boolean;
  isSale?: boolean;
};

export type CartItem = {
  productId: string;
  size: string;
  color: string;
  quantity: number;
};

export type SortMode = "newest" | "popular" | "low-high" | "high-low";
