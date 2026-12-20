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
  'IMG-20261219-WA0001_4ba06d22',
  'IMG-20261219-WA0005_7baf087b',
  'IMG-20261219-WA0006_040e3c91',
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
  announcementText: 'VALOREVITAE — Luxury Menswear & Womenswear · Complimentary Delivery Above ₹4,000',
  heroHeadline: 'Style That Speaks Before You Do.',
  heroSubheadline: 'VALOREVITAE offers luxury outfits designed to make every customer feel truly elevated.',
  standardShippingFee: 149,
  freeShippingThreshold: 4000,
  codEnabled: true,
  membershipPrice: 400,
  membershipDiscountPercent: 25,
  membershipDurationMonths: 12,
  membershipBirthdayVoucherAmount: 300,
  membershipGuaranteeDays: 14,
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
  {
    id: 'vv-phoenix-embroidered-signature-jeans',
    slug: 'phoenix-embroidered-signature-jeans',
    name: 'Imperial Phoenix Signature Denim',
    category: 'women',
    subcategory: 'Signature Collection',
    price: 4100,
    description:
      'A limited-edition VALOREVITAE Woman Signature Collection statement jean showcasing our hand-detailed embroidered rising phoenix, baroque floral scrollwork, and draped antique-brass chains across the left hip and thigh. Finished with curved antique-gold beaded stitching on the right pocket, artisan vintage fading, and the stitched saddle-tan VALORE VITAE Signature Series (Established in 2026) leather waistband label. Tailored in a high-waisted relaxed straight-leg silhouette across four archival denim washes.',
    fabric: 'Heavyweight 14 oz Washed Cotton Denim with Metallic-Thread Embroidery & Antique-Brass Chain Detailing',
    fit: 'Women’s Tailored Straight-Leg Fit — High-rise contoured waist with elongated vertical drape',
    care: 'Turn inside out and remove or secure chains before cold gentle hand wash. Do not bleach. Dry flat in shade.',
    images: [
      '/assets/optimized/phoenix_top_espresso_main_1797643505215.webp',
      '/assets/optimized/phoenix_top_espresso_closeup_1797643510405.webp',
      '/assets/optimized/phoenix_top_espresso_front_1797643507324.webp',
      '/assets/optimized/phoenix_w_lbl_espresso_1797642727405.webp',
      '/assets/optimized/IMG-20261219-WA0006_040e3c91.webp',
      '/assets/optimized/IMG-20261219-WA0001_4ba06d22.webp',
    ],
    colors: [
      {
        name: 'Espresso Bronze',
        hex: '#523F32',
        images: [
          '/assets/optimized/phoenix_top_espresso_main_1797643505215.webp',
          '/assets/optimized/phoenix_top_espresso_closeup_1797643510405.webp',
          '/assets/optimized/phoenix_top_espresso_front_1797643507324.webp',
          '/assets/optimized/phoenix_w_lbl_espresso_1797642727405.webp',
          '/assets/optimized/IMG-20261219-WA0006_040e3c91.webp',
          '/assets/optimized/IMG-20261219-WA0001_4ba06d22.webp',
        ],
      },
      {
        name: 'Obsidian Charcoal',
        hex: '#232325',
        images: [
          '/assets/optimized/phoenix_top_obsidian_main_1797643946942.webp',
          '/assets/optimized/phoenix_w_obsidian_closeup_1797641552541.webp',
          '/assets/optimized/phoenix_top_obsidian_front_1797643946834.webp',
          '/assets/optimized/IMG-20261219-WA0005_7baf087b.webp',
          '/assets/optimized/phoenix_emb_obsidian_1797643503899.webp',
        ],
      },
      {
        name: 'Vintage Indigo',
        hex: '#2C4B70',
        images: [
          '/assets/optimized/phoenix_top_indigo_main_1797643950548.webp',
          '/assets/optimized/phoenix_w_indigo_closeup_1797641552943.webp',
          '/assets/optimized/phoenix_top_indigo_front_1797643947778.webp',
          '/assets/optimized/phoenix_w_lbl_indigo_1797642733461.webp',
          '/assets/optimized/phoenix_emb_indigo_1797643502479.webp',
        ],
      },
      {
        name: 'Light Blue',
        hex: '#9BB7CE',
        images: [
          '/assets/optimized/phoenix_top_lightblue_main_1797643952335.webp',
          '/assets/optimized/phoenix_w_lightblue_closeup_1797641552524.webp',
          '/assets/optimized/phoenix_top_lightblue_front_1797643948118.webp',
          '/assets/optimized/phoenix_w_lbl_lightblue_1797642730790.webp',
          '/assets/optimized/phoenix_emb_lightblue_1797643503749.webp',
        ],
      },
    ],
    sizes: ['26', '28', '30', '32', '34', '36'],
    stock: 28,
    sizeStock: { '26': 3, '28': 5, '30': 7, '32': 6, '34': 4, '36': 3 },
    isNewArrival: true,
    isFeatured: true,
    isEarlyAccess: false,
    isLimitedStock: true,
    isDemo: false,
    membershipEligible: true,
    createdAt: '2026-12-19T12:00:00.000Z',
    updatedAt: '2026-12-19T16:00:00.000Z',
  },
];

export const MEN_CATEGORIES = [
  'Casual Shirts',
  'Blazers',
  'Suits',
  'Waistcoats',
  'Premium Co-ord Sets',
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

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
  {
    src: '/assets/optimized/phoenix_top_espresso_main_1797643505215-420.webp',
    productId: 'vv-phoenix-embroidered-signature-jeans',
    colorName: 'Espresso Bronze',
    label: "Imperial Phoenix Women's Denim",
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
      return 'Mobile Wallets (Manual Verification)';
    case 'cod':
      return 'Cash on Delivery (COD)';
    default:
      return 'Manual Payment Verification';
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

export const MAX_ITEM_QUANTITY = 20;
export const MAX_ORDER_DISTINCT_ITEMS = 5;

export function formatDisplayDate(
  isoDate?: string,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }
): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', options);
}

export function formatMemberNumber(memberNumber?: number): string {
  if (!memberNumber || !Number.isFinite(memberNumber) || memberNumber < 1) {
    return 'Assigned on Activation';
  }
  return `Member No. ${String(Math.floor(memberNumber)).padStart(4, '0')}`;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function getDaysInMonth(month: number): number {
  if (month === 2) return 29;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

export function calculateCartPrivilegeSavings(
  items: { price: number; quantity: number; membershipEligible: boolean }[],
  settings: SiteSettings
): { discountSavings: number; shippingSavings: number; totalSavings: number } {
  if (items.length === 0) {
    return { discountSavings: 0, shippingSavings: 0, totalSavings: 0 };
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const eligibleSubtotal = items
    .filter((i) => i.membershipEligible)
    .reduce((s, i) => s + i.price * i.quantity, 0);
  const discountSavings = Math.round(
    eligibleSubtotal * (settings.membershipDiscountPercent / 100)
  );
  const shippingSavings =
    subtotal < settings.freeShippingThreshold ? settings.standardShippingFee : 0;
  return {
    discountSavings,
    shippingSavings,
    totalSavings: discountSavings + shippingSavings,
  };
}

