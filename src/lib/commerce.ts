import { BundleRule, CartItem, Coupon, PinDeliveryRule, Product, SiteSettings, SizeChartKey } from '../types';

export interface CartTotals {
  subtotal: number;
  eligibleMembershipSubtotal: number;
  membershipDiscount: number;
  bundleMatchedQty: number;
  bundleDiscount: number;
  bundleUnitsNeeded: number;
  couponEligible: boolean;
  couponDiscount: number;
  shippingFee: number;
  amountForFreeDelivery: number;
  freeDeliveryProgress: number;
  total: number;
  potentialPrivilegeSavings: number;
}

export function itemMatchesBundleRule(
  item: { productId: string; name: string },
  products: Product[],
  rule?: BundleRule
): boolean {
  if (!rule || !rule.enabled || rule.discountPerItem <= 0 || rule.minQty < 1) return false;
  const match = (rule.categoryMatch || '').trim().toLowerCase();
  if (!match) return false;
  if (match === 'all') return true;
  const prod = products.find((p) => p.id === item.productId);
  const nameLower = (prod?.name || item.name || '').toLowerCase();
  const subLower = (prod?.subcategory || '').toLowerCase();
  return nameLower.includes(match) || subLower.includes(match);
}

export function calculateCartTotals(
  items: CartItem[],
  products: Product[],
  settings: SiteSettings,
  isMember: boolean,
  appliedCoupon: Coupon | null
): CartTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const eligibleMembershipSubtotal = items
    .filter((i) => i.membershipEligible)
    .reduce((sum, i) => sum + i.price * i.quantity, 0);

  const membershipDiscount = isMember
    ? Math.round(eligibleMembershipSubtotal * (settings.membershipDiscountPercent / 100))
    : 0;

  const rule = settings.bundleRule;
  let bundleMatchedQty = 0;
  let bundleDiscount = 0;
  let bundleUnitsNeeded = 0;

  if (rule && rule.enabled && rule.discountPerItem > 0 && rule.minQty >= 1) {
    bundleMatchedQty = items
      .filter((i) => itemMatchesBundleRule(i, products, rule))
      .reduce((sum, i) => sum + i.quantity, 0);
    if (bundleMatchedQty >= rule.minQty) {
      bundleDiscount = bundleMatchedQty * rule.discountPerItem;
    } else if (bundleMatchedQty > 0) {
      bundleUnitsNeeded = rule.minQty - bundleMatchedQty;
    }
  }

  const couponEligible = Boolean(
    appliedCoupon &&
      appliedCoupon.active &&
      (!isMember || appliedCoupon.stackableWithMembership) &&
      subtotal >= appliedCoupon.minOrderAmount
  );

  const couponDiscount =
    couponEligible && appliedCoupon
      ? Math.round(subtotal * (appliedCoupon.discountPercent / 100))
      : 0;

  const threshold = Math.max(0, settings.freeShippingThreshold || 0);
  const shippingFee =
    items.length === 0
      ? 0
      : isMember || subtotal >= threshold
      ? 0
      : settings.standardShippingFee;

  const amountForFreeDelivery =
    isMember || threshold === 0 ? 0 : Math.max(0, threshold - subtotal);
  const freeDeliveryProgress =
    isMember || threshold === 0
      ? 100
      : Math.min(100, Math.round((subtotal / threshold) * 100));

  const total = Math.max(
    0,
    subtotal - membershipDiscount - bundleDiscount - couponDiscount + shippingFee
  );

  const potentialDiscountSavings = Math.round(
    eligibleMembershipSubtotal * (settings.membershipDiscountPercent / 100)
  );
  const potentialShippingSavings =
    items.length > 0 && subtotal < threshold ? settings.standardShippingFee : 0;
  const potentialPrivilegeSavings = !isMember
    ? potentialDiscountSavings + potentialShippingSavings
    : 0;

  return {
    subtotal,
    eligibleMembershipSubtotal,
    membershipDiscount,
    bundleMatchedQty,
    bundleDiscount,
    bundleUnitsNeeded,
    couponEligible,
    couponDiscount,
    shippingFee,
    amountForFreeDelivery,
    freeDeliveryProgress,
    total,
    potentialPrivilegeSavings,
  };
}

export function resolveProductSizeChartKey(product: Product): SizeChartKey {
  if (product.sizeChartKey) return product.sizeChartKey;
  const text = `${product.subcategory} ${product.name}`.toLowerCase();
  if (text.includes('denim') || text.includes('jean')) return 'denim';
  if (text.includes('trouser') || text.includes('pant') || text.includes('bottom')) return 'trousers';
  return 'shirts';
}

export function inchesToCm(value?: string): string {
  if (!value) return '—';
  const num = parseFloat(value);
  if (!Number.isFinite(num)) return value;
  return (num * 2.54).toFixed(1).replace(/\.0$/, '');
}

export function estimateDeliveryByPin(
  pinCode: string,
  table: PinDeliveryRule[],
  defaultRange: string
): {
  minDays: number;
  maxDays: number;
  region: string;
  dateRangeLabel: string;
  daysLabel: string;
} {
  const cleanPin = pinCode.replace(/\D/g, '');
  let matched: PinDeliveryRule | null = null;
  if (Array.isArray(table)) {
    const sorted = [...table]
      .filter((r) => r.prefix && cleanPin.startsWith(r.prefix.trim()))
      .sort((a, b) => b.prefix.trim().length - a.prefix.trim().length);
    if (sorted.length > 0) {
      matched = sorted[0];
    }
  }

  let minDays = 4;
  let maxDays = 6;
  let region = 'Standard Pan-India Delivery';

  if (matched) {
    minDays = Math.max(1, Math.min(30, Math.round(matched.minDays)));
    maxDays = Math.max(minDays, Math.min(35, Math.round(matched.maxDays)));
    region = matched.region || `PIN ${matched.prefix}xxx`;
  } else {
    const parts = (defaultRange || '4-6').match(/(\d+)\s*[–-]\s*(\d+)/);
    if (parts) {
      minDays = Math.max(1, Number(parts[1]));
      maxDays = Math.max(minDays, Number(parts[2]));
    }
  }

  const addBusinessDays = (start: Date, days: number) => {
    const d = new Date(start.getTime());
    let added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) added++;
    }
    return d;
  };

  const now = new Date();
  const startDate = addBusinessDays(now, minDays);
  const endDate = addBusinessDays(now, maxDays);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return {
    minDays,
    maxDays,
    region,
    dateRangeLabel: `${fmt(startDate)} – ${fmt(endDate)}`,
    daysLabel: `${minDays}–${maxDays} business days`,
  };
}

export async function hashEmailForClaim(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    return `nl_${hex.slice(0, 32)}`;
  }
  // Deterministic fallback hash for non-WebCrypto environments
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `nl_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function generateFirstOrderCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(6);
    crypto.getRandomValues(arr);
    for (let i = 0; i < 6; i++) {
      suffix += chars[arr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `FIRST10-${suffix}`;
}

/**
 * Compresses an uploaded review image in-browser to a lightweight JPEG data URL
 * so up to 3 buyer photos work reliably without requiring external storage setup.
 */
export function compressReviewPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Each image must be smaller than 8 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is not supported on this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.66);
        if (dataUrl.length > 90000) {
          const fallback = canvas.toDataURL('image/jpeg', 0.45);
          if (fallback.length > 90000) {
            reject(new Error('Image could not be compressed enough. Try a smaller photo.'));
            return;
          }
          resolve(fallback);
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function buildOrderLookupKey(orderId: string, phone: string): string {
  const cleanOrderId = orderId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);
  return `${cleanOrderId}_${cleanPhone}`;
}

export function isValidImageOrDataUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/assets/')) return true;
  if (url.startsWith('data:image/jpeg;base64,')) return url.length <= 95000;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
