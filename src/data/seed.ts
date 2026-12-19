import { Coupon, Product, SiteSettings } from '../types';

export const BRAND_LOGO_URL = '/assets/optimized/brand_logo_192.webp';

const OPTIMIZED_LOCAL_IMAGES = new Set([
  'IMG-20261216-WA0011_517441b0',
  'IMG-20261216-WA0012_d660a3b8',
  'IMG-20261216-WA0014_8772320f',
  'IMG-20261216-WA0015_8ed1afc8',
  'IMG-20261216-WA0016_f4cea4b8',
  'IMG-20261216-WA0017_4fdad844',
  'IMG-20261216-WA0018_4097d32a',
  'IMG-20261216-WA0020_eee57135',
  'IMG-20261216-WA0021_d481cc73',
  'IMG-20261216-WA0022_c54d569d',
  'IMG-20261216-WA0023_e0ff92e5',
  'IMG-20261216-WA0024_c029e1a1',
  'IMG-20261216-WA0025_0795c991',
  'IMG-20261216-WA0026_193804cf',
  'IMG-20261216-WA0027_459d1358',
  'IMG-20261216-WA0028_1a41daa1',
  'IMG-20261216-WA0029_e266a6c2',
  'IMG-20261216-WA0030_b019f252',
  'IMG-20261216-WA0031_9bc94043',
  'IMG-20261216-WA0033_baeafed6',
  'IMG-20261216-WA0034_733a3525',
  'IMG-20261216-WA0035_f2638ba4',
  'IMG-20261216-WA0036_7559c616',
  'IMG-20261216-WA0037_e2f09d47',
  'IMG-20261217-WA0001_b3b77868',
]);

export function optimizeLocalImageUrl(url: string): string {
  const match = url.match(/^\/assets\/aistudio\/([A-Za-z0-9_-]+)\.jpg$/);
  if (match && OPTIMIZED_LOCAL_IMAGES.has(match[1])) {
    return `/assets/optimized/${match[1]}.webp`;
  }
  return url;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  whatsappNumber: '+919429191715',
  supportPhone: '+919427801715',
  businessEmail: 'valorevitae@gmail.com',
  instagramUrl: 'https://www.instagram.com/valorevitae.clothing?fqnt=MWt0eHhidTV2MGc2dw%3D%3D&utm_source=qr',
  serviceHours: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
  announcementText: 'VALOREVITAE — Signature Menswear · Perfumes, Handbags & Accessories Coming Soon',
  heroHeadline: 'Style That Speaks Before You Do.',
  heroSubheadline: 'VALOREVITAE offers luxury outfits designed to make every customer feel truly elevated.',
  standardShippingFee: 149,
  freeShippingThreshold: 4000,
  codEnabled: true,
  membershipPrice: 400,
  membershipDiscountPercent: 25,
  membershipDurationMonths: 12,
  updatedAt: new Date().toISOString(),
};

export const INITIAL_COUPONS: Coupon[] = [
  {
    code: 'WELCOME10',
    discountPercent: 10,
    minOrderAmount: 1999,
    active: true,
    stackableWithMembership: false,
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'vv-signature-check-linen-shirt',
    slug: 'signature-check-linen-shirt',
    name: 'Signature Check Linen Shirt',
    category: 'men',
    subcategory: 'Casual Shirts',
    price: 1500,
    description:
      'Our signature tailored casual shirt woven in breathable cotton-linen checks. Available in four refined architectural colorways—Terracotta, Forest Emerald, Slate Indigo, and Earth Olive—each finished with crisp button cuffs, tonal buttons, and subtle VALOREVITAE chest wordmark embroidery.',
    fabric: 'Breathable Cotton-Linen Blend (Pre-Washed Editorial Finish)',
    fit: 'Tailored Regular Fit — Designed for structured comfort',
    care: 'Gentle cold machine wash separately. Dry in shade. Steam or iron inside out on low heat.',
    images: [
      '/assets/optimized/IMG-20261216-WA0030_b019f252.webp',
      '/assets/optimized/IMG-20261216-WA0033_baeafed6.webp',
      '/assets/optimized/IMG-20261216-WA0031_9bc94043.webp',
      '/assets/optimized/IMG-20261216-WA0034_733a3525.webp',
      '/assets/optimized/IMG-20261216-WA0029_e266a6c2.webp',
    ],
    colors: [
      {
        name: 'Terracotta / Espresso',
        hex: '#8F3E28',
        images: [
          '/assets/optimized/IMG-20261216-WA0030_b019f252.webp',
          '/assets/optimized/IMG-20261216-WA0033_baeafed6.webp',
          '/assets/optimized/IMG-20261216-WA0031_9bc94043.webp',
          '/assets/optimized/IMG-20261216-WA0034_733a3525.webp',
          '/assets/optimized/IMG-20261216-WA0029_e266a6c2.webp',
        ],
      },
      {
        name: 'Forest Green / Olive',
        hex: '#375342',
        images: [
          '/assets/optimized/IMG-20261216-WA0028_1a41daa1.webp',
          '/assets/optimized/IMG-20261216-WA0027_459d1358.webp',
          '/assets/optimized/IMG-20261216-WA0026_193804cf.webp',
          '/assets/optimized/IMG-20261216-WA0024_c029e1a1.webp',
        ],
      },
      {
        name: 'Slate Blue / Cocoa',
        hex: '#43556B',
        images: [
          '/assets/optimized/IMG-20261216-WA0020_eee57135.webp',
          '/assets/optimized/IMG-20261216-WA0021_d481cc73.webp',
          '/assets/optimized/IMG-20261216-WA0017_4fdad844.webp',
          '/assets/optimized/IMG-20261216-WA0018_4097d32a.webp',
        ],
      },
      {
        name: 'Olive / Russet',
        hex: '#6F5841',
        images: [
          '/assets/optimized/IMG-20261216-WA0022_c54d569d.webp',
          '/assets/optimized/IMG-20261216-WA0023_e0ff92e5.webp',
          '/assets/optimized/IMG-20261216-WA0025_0795c991.webp',
        ],
      },
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 83,
    sizeStock: { S: 14, M: 22, L: 20, XL: 17, XXL: 10 },
    isNewArrival: true,
    isFeatured: true,
    isEarlyAccess: false,
    isDemo: false,
    membershipEligible: true,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-16T07:47:00.000Z',
  },
  {
    id: 'vv-crimson-heritage-plaid-shirt',
    slug: 'crimson-heritage-plaid-shirt',
    name: 'Crimson Heritage Plaid Shirt',
    category: 'men',
    subcategory: 'Casual Shirts',
    price: 1500,
    description:
      'Photographed against the sandstone geometry of Jaipur, the Crimson Heritage Plaid Shirt unites royal burgundy with warm parchment ivory. Complete with mother-of-pearl style buttons and the woven obsidian-and-gold VALORE VITAE collar crest.',
    fabric: 'Brushed Heritage Cotton Flannel-Linen Blend',
    fit: 'Refined Tailored Fit — Clean drape worn open or buttoned',
    care: 'Dry clean recommended or cold gentle hand wash. Lay flat or hang to dry.',
    images: [
      '/assets/optimized/IMG-20261216-WA0037_e2f09d47.webp',
      '/assets/optimized/IMG-20261216-WA0036_7559c616.webp',
      '/assets/optimized/IMG-20261216-WA0035_f2638ba4.webp',
    ],
    colors: [{ name: 'Crimson / Ivory', hex: '#7C2930' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 15,
    sizeStock: { S: 2, M: 5, L: 4, XL: 3, XXL: 1 },
    isNewArrival: true,
    isFeatured: true,
    isEarlyAccess: false,
    isDemo: false,
    membershipEligible: true,
    createdAt: '2026-12-04T10:00:00.000Z',
    updatedAt: '2026-12-16T13:32:00.000Z',
  },
  {
    id: 'vv-imperial-tusker-signature-shirt',
    slug: 'imperial-tusker-signature-shirt',
    name: 'Imperial Tusker Signature Shirt',
    category: 'men',
    subcategory: 'Signature Collection',
    price: 2000,
    description:
      'Part of the VALOREVITAE Signature Collection, this obsidian-black tailored shirt showcases an intricate metallic-gold geometric tusker artwork across the chest and our woven crest accent. Produced in a strictly limited atelier batch for composed evening presence.',
    fabric: 'Luxury Mercerized Cotton-Sateen Blend',
    fit: 'Tailored Evening Fit — Crisp collar & contoured cuffs',
    care: 'Dry clean recommended or cold gentle inside-out hand wash. Steam lightly on reverse.',
    images: [
      '/assets/optimized/IMG-20261216-WA0015_8ed1afc8.webp',
      '/assets/optimized/IMG-20261216-WA0016_f4cea4b8.webp',
      '/assets/optimized/IMG-20261216-WA0014_8772320f.webp',
      '/assets/optimized/IMG-20261216-WA0011_517441b0.webp',
      '/assets/optimized/IMG-20261216-WA0012_d660a3b8.webp',
    ],
    colors: [{ name: 'Obsidian / Gold Motif', hex: '#111111' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 8,
    sizeStock: { S: 1, M: 3, L: 2, XL: 2, XXL: 0 },
    isNewArrival: true,
    isFeatured: true,
    isEarlyAccess: false,
    isLimitedStock: true,
    isDemo: false,
    membershipEligible: true,
    createdAt: '2026-12-16T13:45:00.000Z',
    updatedAt: '2026-12-16T13:45:00.000Z',
  },
];

export const MEN_CATEGORIES = [
  'Casual Shirts',
  'Blazers',
  'Suits',
  'Waistcoats',
  'Premium Co-ord Sets',
];

export interface ShopTheLookItem {
  src: string;
  productId: string;
  colorName: string;
  label: string;
}

export const SHOP_THE_LOOK_GALLERY: ShopTheLookItem[] = [
  {
    src: '/assets/optimized/IMG-20261216-WA0037_e2f09d47-420.webp',
    productId: 'vv-crimson-heritage-plaid-shirt',
    colorName: 'Crimson / Ivory',
    label: 'Crimson Heritage Plaid Shirt',
  },
  {
    src: '/assets/optimized/IMG-20261216-WA0030_b019f252-420.webp',
    productId: 'vv-signature-check-linen-shirt',
    colorName: 'Terracotta / Espresso',
    label: 'Signature Check · Terracotta',
  },
  {
    src: '/assets/optimized/IMG-20261216-WA0020_eee57135-420.webp',
    productId: 'vv-signature-check-linen-shirt',
    colorName: 'Slate Blue / Cocoa',
    label: 'Signature Check · Slate Blue',
  },
  {
    src: '/assets/optimized/IMG-20261216-WA0028_1a41daa1-420.webp',
    productId: 'vv-signature-check-linen-shirt',
    colorName: 'Forest Green / Olive',
    label: 'Signature Check · Forest Green',
  },
  {
    src: '/assets/optimized/IMG-20261216-WA0022_c54d569d-420.webp',
    productId: 'vv-signature-check-linen-shirt',
    colorName: 'Olive / Russet',
    label: 'Signature Check · Olive',
  },
  {
    src: '/assets/optimized/IMG-20261216-WA0015_8ed1afc8-420.webp',
    productId: 'vv-imperial-tusker-signature-shirt',
    colorName: 'Obsidian / Gold Motif',
    label: 'Imperial Tusker Signature Shirt',
  },
];

export const INSTAGRAM_GALLERY = SHOP_THE_LOOK_GALLERY.map((item) => item.src);

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPaymentMethod(method?: string): string {
  switch (method) {
    case 'upi':
      return 'UPI';
    case 'debit_card':
      return 'Debit Card';
    case 'credit_card':
      return 'Credit Card';
    case 'card':
      return 'Credit / Debit Card';
    case 'netbanking':
      return 'Net Banking';
    case 'wallets':
      return 'Mobile Wallets';
    case 'razorpay':
      return 'Razorpay Checkout';
    case 'cod':
      return 'Cash on Delivery (COD)';
    default:
      return 'Online Payment';
  }
}

export function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${stamp}-${random}`;
}

export function isMembershipActive(
  membership: { status: string; expiresAt?: string } | null | undefined
): boolean {
  if (!membership || membership.status !== 'active') return false;
  if (!membership.expiresAt) return false;
  return new Date(membership.expiresAt).getTime() > Date.now();
}

export function daysRemaining(expiresAt?: string): number {
  if (!expiresAt) return 0;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function addCalendarMonths(isoDate: string, months: number): string {
  const d = new Date(isoDate);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

export function formatMembershipDuration(months: number): string {
  if (months === 12) return '1 year';
  if (months % 12 === 0 && months > 0) {
    const years = months / 12;
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }
  return `${months} months`;
}
