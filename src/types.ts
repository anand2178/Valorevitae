export type ProductCategory = 'men' | 'women';

export interface ProductColor {
  name: string;
  hex: string;
  images?: string[];
}

export type SizeChartKey = 'shirts' | 'trousers' | 'denim';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  subcategory: string;
  price: number;
  discountPrice?: number;
  description: string;
  fabric: string;
  fit: string;
  fitNote?: string;
  care: string;
  careInstructions?: string;
  modelHeight?: string;
  modelSize?: string;
  detailImages?: string[];
  matchingProductIds?: string[];
  sizeChartKey?: SizeChartKey;
  images: string[];
  colors: ProductColor[];
  sizes: string[];
  stock: number;
  sizeStock?: Record<string, number>;
  isNewArrival: boolean;
  isFeatured: boolean;
  isEarlyAccess: boolean;
  isLimitedStock?: boolean;
  isDemo: boolean;
  membershipEligible: boolean;
  memberOnly?: boolean;
  videoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SizeChartRow {
  size: string;
  chest?: string;
  shoulder?: string;
  length?: string;
  sleeve?: string;
  waist?: string;
  hip?: string;
}

export interface SizeChartConfig {
  label: string;
  type: 'tops' | 'bottoms';
  howToMeasure: string;
  /** Rows stored in inches (converted dynamically to cm when user toggles cm) */
  rows: SizeChartRow[];
}

export interface PinDeliveryRule {
  prefix: string;
  region: string;
  minDays: number;
  maxDays: number;
}

export interface BundleRule {
  enabled: boolean;
  categoryMatch: string;
  minQty: number;
  discountPerItem: number;
  label: string;
}

export interface UserBirthday {
  birthDay: number;
  birthMonth: number;
  updatedAt?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  whatsappNumber: string;
  whatsappConsent: boolean;
  addresses: SavedAddress[];
  wishlist: string[];
  role: 'customer' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  membershipEligible: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
}

export type PaymentMethod =
  | 'upi'
  | 'debit_card'
  | 'credit_card'
  | 'netbanking'
  | 'wallets'
  | 'cod'
  | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus = 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  userId: string;
  isGuest?: boolean;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  deliveryInstructions?: string;
  items: OrderItem[];
  subtotal: number;
  membershipDiscount: number;
  bundleDiscount?: number;
  couponCode?: string;
  couponDiscount: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentReference?: string;
  courierName?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  stockDeducted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderLookup {
  lookupKey: string;
  orderId: string;
  userId: string;
  customerFirstName: string;
  city: string;
  state: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  total: number;
  items: OrderItem[];
  courierName?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  createdAt: string;
  updatedAt: string;
}

export type FitFeedback = 'Runs Small' | 'True to Size' | 'Runs Large';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  fitRating: FitFeedback;
  comment: string;
  status?: ReviewStatus;
  verifiedBuyer?: boolean;
  orderId?: string;
  photos?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface RestockAlert {
  id: string;
  productId: string;
  productName: string;
  size: string;
  color: string;
  email?: string;
  whatsappNumber?: string;
  consent: boolean;
  createdAt: string;
}

export interface Membership {
  id: string;
  membershipId: string;
  memberNumber?: number;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  whatsappConsent: boolean;
  pricePaid: number;
  paymentMethod?: PaymentMethod;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  paymentReference?: string;
  status: 'active' | 'expired' | 'cancelled' | 'pending';
  activatedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
  stackableWithMembership: boolean;
  singleUseGlobal?: boolean;
  newsletterEmailHash?: string;
  createdAt: string;
}

export interface ActiveMembership {
  userId: string;
  membershipId: string;
  memberNumber?: number;
  status: 'active' | 'expired' | 'cancelled';
  activatedAt?: string;
  expiresAt?: string;
  expiresAtMs: number;
  updatedAt?: string;
}

export interface CouponRedemption {
  id: string;
  userId: string;
  couponCode: string;
  orderId: string;
  redeemedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  couponCode?: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  createdAt: string;
}

export type FaqCategory =
  | 'Sizing'
  | 'Delivery'
  | 'Returns & Exchange'
  | 'Payment'
  | 'Membership';

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export interface SiteSettings {
  businessName: string;
  businessAddress: string;
  responseTime: string;
  gstNumber?: string;
  whatsappNumber: string;
  supportPhone: string;
  businessEmail: string;
  instagramUrl: string;
  serviceHours: string;
  announcementText: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroVideoUrl?: string;
  standardShippingFee: number;
  freeShippingThreshold: number;
  exchangeDays: number;
  deliveryDaysRange: string;
  pinDeliveryTable: PinDeliveryRule[];
  bundleRule: BundleRule;
  sizeCharts: Record<SizeChartKey, SizeChartConfig>;
  faqItems?: FaqItem[];
  newsletterDiscountPercent: number;
  newsletterOfferEnabled: boolean;
  codEnabled: boolean;
  upiId?: string;
  upiQrUrl?: string;
  membershipPrice: number;
  membershipDiscountPercent: number;
  membershipDurationMonths: number;
  membershipBirthdayVoucherAmount: number;
  membershipGuaranteeDays: number;
  updatedAt: string;
}

export type AppRoute =
  | 'home'
  | 'shop'
  | 'men'
  | 'women-exclusive'
  | 'new-arrivals'
  | 'collections'
  | 'product'
  | 'membership'
  | 'membership-verify'
  | 'checkout'
  | 'track-order'
  | 'account'
  | 'wishlist'
  | 'about'
  | 'contact'
  | 'faq'
  | 'shipping'
  | 'returns'
  | 'privacy'
  | 'terms'
  | 'admin'
  | 'not-found';
