export type Menu = {
  id: string;
  name: string;
  description: string;
  currency: string;
  is_active: boolean;
  updated_at: string;
  created_at: string;
};
export type Category = {
  id: string;
  name: string;
  description: string;
  is_visible: boolean;
  sort_order: number;
  updated_at: string;
  created_at: string;
  product_count?: number;
};
export type Product = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price_minor: number;
  image_key: string;
  ingredients: string;
  allergens: string[];
  tags: string[];
  is_visible: boolean;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  updated_at: string;
  created_at: string;
};
export type OptionGroup = {
  id: string;
  name: string;
  kind: string;
  min_selections: number;
  max_selections: number;
  sort_order: number;
  options: {
    id: string;
    name: string;
    price_minor: number;
    is_available: boolean;
    sort_order: number;
  }[];
};
export type PageResult<T> = { items: T[]; count: number; page: number; pageSize: number };
