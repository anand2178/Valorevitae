import { CartItem, Order, Product } from '../types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

const GA4_ID_REGEX = /^G-[A-Z0-9]{4,20}$/i;
const META_PIXEL_REGEX = /^[0-9]{5,25}$/;

let initialized = false;
let gaActive = false;
let fbActive = false;

function getGa4Id(): string {
  const raw = (import.meta.env.VITE_GA4_ID || '').trim();
  return GA4_ID_REGEX.test(raw) ? raw : '';
}

function getMetaPixelId(): string {
  const raw = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
  return META_PIXEL_REGEX.test(raw) ? raw : '';
}

export function initAnalytics(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  const gaId = getGa4Id();
  const pixelId = getMetaPixelId();

  if (gaId) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
    gaActive = true;
  }

  if (pixelId) {
    const fbqFn = function (...args: unknown[]) {
      (fbqFn as { queue?: unknown[][] }).queue?.push(args);
    } as ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[][];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    fbqFn.queue = [];
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.push = fbqFn;
    window.fbq = fbqFn;
    window._fbq = fbqFn;

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    fbActive = true;
  }
}

export function trackViewItem(product: Product): void {
  if (!gaActive && !fbActive) return;
  const price =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

  if (gaActive && window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'INR',
      value: price,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.subcategory,
          price,
        },
      ],
    });
  }
  if (fbActive && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      currency: 'INR',
      value: price,
    });
  }
}

export function trackAddToCart(
  product: Product,
  quantity: number,
  color: string,
  size: string
): void {
  if (!gaActive && !fbActive) return;
  const price =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const value = price * quantity;

  if (gaActive && window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'INR',
      value,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.subcategory,
          item_variant: `${color} / ${size}`,
          price,
          quantity,
        },
      ],
    });
  }
  if (fbActive && window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      currency: 'INR',
      value,
    });
  }
}

export function trackBeginCheckout(items: CartItem[], value: number): void {
  if ((!gaActive && !fbActive) || items.length === 0) return;

  if (gaActive && window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'INR',
      value,
      items: items.map((i) => ({
        item_id: i.productId,
        item_name: i.name,
        item_variant: `${i.color} / ${i.size}`,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }
  if (fbActive && window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: items.map((i) => i.productId),
      num_items: items.reduce((s, i) => s + i.quantity, 0),
      content_type: 'product',
      currency: 'INR',
      value,
    });
  }
}

export function trackPurchase(order: Order): void {
  if (!gaActive && !fbActive) return;

  if (gaActive && window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: order.id,
      currency: 'INR',
      value: order.total,
      shipping: order.shippingFee,
      items: order.items.map((i) => ({
        item_id: i.productId,
        item_name: i.name,
        item_variant: `${i.color} / ${i.size}`,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }
  if (fbActive && window.fbq) {
    window.fbq('track', 'Purchase', {
      content_ids: order.items.map((i) => i.productId),
      content_type: 'product',
      currency: 'INR',
      value: order.total,
      order_id: order.id,
    });
  }
}
