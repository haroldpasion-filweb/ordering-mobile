export interface PaginationMeta {
  total: number;
  page_count: number;
  current_page: number;
  per_page: number;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  full_name: string;
  status: number;
  image_url: string | null;
}

export interface AuthTokens {
  token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
}

export interface RegisterPayload {
  username: string;
  email: string;
  fullName: string;
  password: string;
  passwordConfirm: string;
  imageFile?: File | null;
}

export interface ProfileUpdatePayload {
  fullName: string;
  username: string;
  email: string;
  imageFile?: File | null;
}

export interface PasswordChangePayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string;
  category_id: number | null;
  is_featured: boolean | number;
  is_special: boolean | number;
  status: number;
  image_url: string | null;
  category_name?: string;
  rating: { average: number; count: number } | null;
  stock_status: 'in' | 'low' | 'out';
  stock_label: string;
  /** Option groups for drinks; null or missing for items that cannot be customized. */
  customization?: CustomizationGroup[] | null;
}

export interface Category {
  id: number;
  name: string;
}

export interface BestSeller {
  product_id: number;
  product_name: string;
  quantity: number;
  image_url?: string | null;
}

export interface ProductHighlights {
  special_products: Product[];
  featured_products: Product[];
  best_sellers: BestSeller[];
}

/** Drink customization chosen by the customer: one value per group, a list for multi-select groups. */
export type DrinkSelection = Record<string, string | string[]>;

export interface CustomizationChoice {
  value: string;
  label: string;
  /** Price change in pesos as a decimal string; negative for a discount. */
  price: string;
}

export interface CustomizationGroup {
  key: string;
  label: string;
  multiple: boolean;
  default: string | string[];
  choices: CustomizationChoice[];
}

export interface CartLine {
  product: Pick<Product, 'id' | 'name' | 'price'> & { image_url?: string | null };
  quantity: number;
  unit_price?: string;
  subtotal: string;
  options?: DrinkSelection | null;
  options_label?: string;
}

export interface CartSummary {
  lines: CartLine[];
  total: string;
  count: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
  options?: DrinkSelection | null;
  options_label?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'ready_for_pickup' | 'completed' | 'cancelled';

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  total_amount: string;
  created_at: number;
  updated_at: number;
  confirmed_at: number | null;
  processing_at: number | null;
  ready_at: number | null;
  completed_at: number | null;
  items: OrderItem[];
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  ready_for_pickup: 'Ready for pickup',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const ORDER_TONES: Record<OrderStatus, string> = {
  pending: 'pending',
  confirmed: 'confirmed',
  processing: 'processing',
  ready_for_pickup: 'ready',
  completed: 'completed',
  cancelled: 'cancelled',
};

export interface CustomerSummary {
  order_count: number;
  active_order_count?: number;
  total_spent: string;
  favorite_count: number;
  favorite_product: Pick<Product, 'id' | 'name' | 'price'> | null;
}

export interface LoyaltySummary {
  current: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tier: string;
  tier_label: string;
  redeemable_rewards?: number;
}

export interface LoyaltyTransaction {
  id: number;
  order_id: number | null;
  points: number;
  transaction_type: string;
  remarks: string | null;
  created_at: number;
  typeLabel: string;
}

export interface RedeemedReward extends LoyaltyTransaction {
  order_number: string | null;
}

export interface Reward {
  id: number;
  name: string;
  description: string | null;
  point_cost: number;
  product_id: number;
  product_name: string | null;
  product_image_url?: string | null;
  expires_at?: number | null;
}

export interface AppNotification {
  id: number;
  type: string;
  status: string | null;
  message: string;
  target_route: string | null;
  target_id: number | null;
  category: string;
  created_at: number;
  read_at: number | null;
  label: string;
  categoryLabel: string;
  targetUrl: string | null;
}

export interface Favorite {
  id: number;
  product_id: number;
  product: Pick<Product, 'id' | 'name' | 'price' | 'image_url'> | null;
}

export interface Review {
  id: number;
  rating: number;
  review: string;
  created_at: number;
  customer_name?: string;
  order_number?: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
}

export interface EligibleOrder {
  id: number;
  order_number: string;
}

export interface ReviewList {
  product_id: number;
  reviews: Review[];
  summary: ReviewSummary;
  eligible_orders: EligibleOrder[];
}

export interface ReviewInput {
  product_id: number;
  order_id: number;
  rating: number;
  review: string;
}
