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
  role: "customer" | "admin";
  tier: string;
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
