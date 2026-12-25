import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_SETTINGS,
  formatINR,
  generateSafeId,
  getDaysInMonth,
  INITIAL_PRODUCTS,
  isMembershipActive,
  LEGACY_PRODUCT_SLUGS,
  MAX_ITEM_QUANTITY,
  MAX_ORDER_DISTINCT_ITEMS,
  optimizeLocalImageUrl,
} from './data/seed';
import {
  clearPendingAuthRedirect,
  getFirebaseAuth,
  getFirebaseDb,
  handleFirestoreError,
  hasLikelyAuthSession,
  initAppCheck,
  logFirestoreError,
  OperationType,
  setAuthSessionHint,
} from './lib/firebase';
import { getFriendlyAuthError, takePendingProfileName } from './lib/authErrors';
import { isSafeHttpUrl } from './lib/socialLinks';
import {
  initAnalytics,
  trackAddToCart,
  trackBeginCheckout,
  trackPurchase,
  trackViewItem,
} from './lib/analytics';
import {
  buildOrderLookupKey,
  calculateCartTotals,
  generateFirstOrderCouponCode,
  hashEmailForClaim,
} from './lib/commerce';
import {
  AppRoute,
  CartItem,
  ContactInquiry,
  Coupon,
  FitFeedback,
  Membership,
  NewsletterSubscriber,
  Order,
  OrderItem,
  OrderLookup,
  PaymentMethod,
  Product,
  ProductReview,
  RestockAlert,
  ReviewStatus,
  SavedAddress,
  SiteSettings,
  UserBirthday,
} from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingSupport } from './components/FloatingSupport';
import { HomePage } from './pages/HomePage';
import { OfflineIndicator } from './components/PWAInstallButton';

const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const AuthModal = lazy(() =>
  import('./components/AuthPanel').then((m) => ({ default: m.AuthModal }))
);
const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const MembershipPage = lazy(() =>
  import('./pages/MembershipPage').then((m) => ({ default: m.MembershipPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const PolicyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.PolicyPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const WomenComingSoonPage = lazy(() =>
  import('./pages/WomenComingSoonPage').then((m) => ({ default: m.WomenComingSoonPage }))
);
const SignatureCollectionPage = lazy(() =>
  import('./pages/SignatureCollectionPage').then((m) => ({ default: m.SignatureCollectionPage }))
);
const OrderLookupPage = lazy(() =>
  import('./pages/OrderLookupPage').then((m) => ({ default: m.OrderLookupPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
import { ProductGridSkeleton } from './components/ProductGridSkeleton';

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 space-y-8">
      <div className="space-y-3 text-center">
        <p className="text-xs uppercase tracking-[0.26em] text-[#6E5221] font-medium">
          VALOREVITAE
        </p>
        <div className="mx-auto h-[1px] w-24 bg-[#111111]/15 overflow-hidden">
          <div className="h-full w-1/2 bg-[#C5A46D] animate-pulse" />
        </div>
      </div>
      <ProductGridSkeleton count={3} />
    </div>
  );
}

const CART_KEY = 'vv_cart_v1';
const WISHLIST_KEY = 'vv_wishlist_v1';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseSafeStringArray(raw: string | null, maxItems = 100): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (item): item is string =>
            typeof item === 'string' && item.trim().length > 0 && item.length <= 128
        )
      )
    ).slice(0, maxItems);
  } catch {
    return [];
  }
}

function parseSafeCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe: CartItem[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (
        typeof obj.productId !== 'string' ||
        !obj.productId ||
        obj.productId.length > 128 ||
        typeof obj.name !== 'string' ||
        !obj.name ||
        typeof obj.size !== 'string' ||
        !obj.size ||
        typeof obj.color !== 'string' ||
        !obj.color ||
        typeof obj.price !== 'number' ||
        !Number.isFinite(obj.price) ||
        obj.price <= 0 ||
        typeof obj.quantity !== 'number' ||
        !Number.isFinite(obj.quantity) ||
        obj.quantity < 1
      ) {
        continue;
      }
      const img = typeof obj.image === 'string' ? obj.image.trim() : '';
      const safeImage = img.startsWith('/') || isSafeHttpUrl(img) ? img.slice(0, 500) : '';
      safe.push({
        productId: obj.productId.slice(0, 128),
        name: obj.name.slice(0, 140),
        image: safeImage,
        price: Math.round(obj.price),
        size: obj.size.slice(0, 20),
        color: obj.color.slice(0, 60),
        quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.round(obj.quantity))),
        membershipEligible: Boolean(obj.membershipEligible),
      });
      if (safe.length >= 40) break;
    }
    return safe;
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash.startsWith('#membership-verify')) {
        return 'membership-verify';
      }
      const path = window.location.pathname.replace(/\/+$/, '') || '/';
      if (path === '/') return 'home';
      if (path.startsWith('/products/')) return 'product';
      const exactRoutes: Record<string, AppRoute> = {
        '/shop': 'shop',
        '/men': 'men',
        '/women': 'women-exclusive',
        '/new-arrivals': 'new-arrivals',
        '/collections': 'collections',
        '/membership': 'membership',
        '/checkout': 'checkout',
        '/track': 'track-order',
        '/track-order': 'track-order',
        '/account': 'account',
        '/wishlist': 'wishlist',
        '/about': 'about',
        '/contact': 'contact',
        '/faq': 'faq',
        '/shipping': 'shipping',
        '/returns': 'returns',
        '/privacy': 'privacy',
        '/terms': 'terms',
        '/admin': 'admin',
      };
      return exactRoutes[path] || 'not-found';
    }
    return 'home';
  });
  const [lookupInitialOrderId, setLookupInitialOrderId] = useState('');
  const [verifyMembershipId, setVerifyMembershipId] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#membership-verify')) {
      const q = window.location.hash.split('?')[1] || '';
      return new URLSearchParams(q).get('id') || '';
    }
    return '';
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/products/')) {
      const rawSlug = window.location.pathname.replace(/^\/products\//, '').replace(/\/+$/, '');
      const slug = LEGACY_PRODUCT_SLUGS[rawSlug] || rawSlug;
      return INITIAL_PRODUCTS.find((p) => p.slug === slug || p.id === rawSlug) || null;
    }
    return null;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('vv_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return parseSafeCart(localStorage.getItem(CART_KEY));
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      return parseSafeStringArray(localStorage.getItem(WISHLIST_KEY), 100);
    } catch {
      return [];
    }
  });
  const toastTimerRef = useRef<number | null>(null);
  const authStartedRef = useRef(false);
  const authUnsubRef = useRef<(() => void) | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [userBirthday, setUserBirthday] = useState<UserBirthday | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [restockAlerts, setRestockAlerts] = useState<RestockAlert[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const activeMembership = useMemo(
    () => memberships.find((m) => isMembershipActive(m)) || null,
    [memberships]
  );

  const pendingMembership = useMemo(
    () => memberships.find((m) => m.status === 'pending') || null,
    [memberships]
  );

  const isMember = Boolean(activeMembership);

  const showToast = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  // Defer analytics & non-essential scripts until page is interactive or idle
  useEffect(() => {
    let loaded = false;
    let idleId: number | undefined;
    let timerId: number | undefined;
    const interactionEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const cleanupListeners = () => {
      for (const evt of interactionEvents) {
        window.removeEventListener(evt, triggerAnalytics);
      }
      window.removeEventListener('load', scheduleIdle);
    };

    const triggerAnalytics = () => {
      if (loaded) return;
      loaded = true;
      cleanupListeners();
      initAnalytics();
    };

    const scheduleIdle = () => {
      if (loaded) return;
      if (typeof w.requestIdleCallback === 'function') {
        idleId = w.requestIdleCallback(triggerAnalytics, { timeout: 3500 });
      } else {
        timerId = window.setTimeout(triggerAnalytics, 2000);
      }
    };

    for (const evt of interactionEvents) {
      window.addEventListener(evt, triggerAnalytics, { once: true, passive: true });
    }
    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      cleanupListeners();
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDarkMode ? '#0D0C0A' : '#111111');
    }
    try {
      window.localStorage.setItem('vv_theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore quota errors
    }
  }, [wishlist]);

  // Deferred public catalog, reviews & settings load via Firestore Lite (keeps initial bundle tiny)
  useEffect(() => {
    let cancelled = false;

    async function loadPublic() {
      let dbBundle: Awaited<ReturnType<typeof getFirebaseDb>>;
      try {
        dbBundle = await getFirebaseDb();
      } catch (err) {
        console.warn('Using bundled catalog until Firestore initializes.', err);
        return;
      }
      if (cancelled) return;
      const { db, collection, doc, getDoc, getDocs, limit, query, where } = dbBundle;
      const removedIds = new Set([
        'vv-sandstone-linen-overshirt',
        'vv-obsidian-tailored-trousers',
      ]);

      const [productsRes, reviewsRes, settingsRes] = await Promise.allSettled([
        getDocs(query(collection(db, 'products'), limit(100))),
        getDocs(
          query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(100))
        ),
        getDoc(doc(db, 'settings', 'global')),
      ]);
      if (cancelled) return;

      if (productsRes.status === 'fulfilled') {
        const pSnap = productsRes.value;
        if (!pSnap.empty) {
          const remoteProducts = pSnap.docs
            .map((d) => {
              const prod = d.data() as Product;
              const seedMatch = INITIAL_PRODUCTS.find((s) => s.id === prod.id);
              let normalized = prod;
              if (
                prod.id === 'vv-crimson-heritage-plaid-shirt' &&
                prod.subcategory === 'Signature Collection'
              ) {
                normalized = { ...prod, subcategory: 'Casual Shirts' };
              } else if (prod.id === 'vv-imperial-tusker-signature-shirt') {
                normalized = { ...prod, subcategory: 'Signature Collection' };
              }
              const rawImages = Array.isArray(normalized.images)
                ? normalized.images.map(optimizeLocalImageUrl)
                : [];
              const optimizedImages =
                rawImages.length > 0 ? rawImages : seedMatch?.images || [];
              const optimizedColors = Array.isArray(normalized.colors)
                ? normalized.colors.map((c) =>
                    c.images ? { ...c, images: c.images.map(optimizeLocalImageUrl) } : c
                  )
                : normalized.colors;
              normalized = {
                ...normalized,
                slug: normalized.slug && LEGACY_PRODUCT_SLUGS[normalized.slug]
                  ? LEGACY_PRODUCT_SLUGS[normalized.slug]
                  : normalized.slug,
                images: optimizedImages,
                colors: optimizedColors,
              };
              return seedMatch && !normalized.sizeStock
                ? { ...normalized, sizeStock: seedMatch.sizeStock }
                : normalized;
            })
            .filter((prod) => !removedIds.has(prod.id));
          let rawDeletedIds: string | null = null;
          try {
            rawDeletedIds = localStorage.getItem('vv_deleted_seed_ids');
          } catch {
            rawDeletedIds = null;
          }
          const deletedIds = parseSafeStringArray(rawDeletedIds, 100);
          const missingSeeds = INITIAL_PRODUCTS.filter(
            (seedProd) =>
              !removedIds.has(seedProd.id) &&
              !remoteProducts.some((p) => p.id === seedProd.id) &&
              !deletedIds.includes(seedProd.id)
          );
          setProducts([...missingSeeds, ...remoteProducts]);
        }
      } else {
        console.warn('Using bundled catalog until Firestore products are synced.', productsRes.reason);
      }

      if (reviewsRes.status === 'fulfilled') {
        const list = reviewsRes.value.docs.map((d) => d.data() as ProductReview);
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setReviews(list);
      } else {
        console.warn('Unable to fetch reviews right now.', reviewsRes.reason);
      }

      if (settingsRes.status === 'fulfilled') {
        const sSnap = settingsRes.value;
        if (sSnap.exists()) {
          const remote = sSnap.data() as Partial<SiteSettings>;
          const legacyAnnouncement =
            'Welcome to VALOREVITAE — New Signature Checkered Linen Collection · ₹1,500';
          setSettings({
            ...DEFAULT_SETTINGS,
            ...remote,
            announcementText:
              !remote.announcementText || remote.announcementText === legacyAnnouncement
                ? DEFAULT_SETTINGS.announcementText
                : remote.announcementText,
            whatsappNumber: remote.whatsappNumber || DEFAULT_SETTINGS.whatsappNumber,
            supportPhone: remote.supportPhone || DEFAULT_SETTINGS.supportPhone,
            businessEmail: remote.businessEmail || DEFAULT_SETTINGS.businessEmail,
            instagramUrl:
              !remote.instagramUrl ||
              remote.instagramUrl.includes('valorevitae.clo') ||
              !isSafeHttpUrl(remote.instagramUrl)
                ? DEFAULT_SETTINGS.instagramUrl
                : remote.instagramUrl,
            membershipDurationMonths:
              !remote.membershipDurationMonths || remote.membershipDurationMonths === 6
                ? DEFAULT_SETTINGS.membershipDurationMonths
                : remote.membershipDurationMonths,
            membershipBirthdayVoucherAmount:
              typeof remote.membershipBirthdayVoucherAmount === 'number'
                ? remote.membershipBirthdayVoucherAmount
                : DEFAULT_SETTINGS.membershipBirthdayVoucherAmount,
            upiId: typeof remote.upiId === 'string' ? remote.upiId : DEFAULT_SETTINGS.upiId,
            upiQrUrl: typeof remote.upiQrUrl === 'string' ? remote.upiQrUrl : DEFAULT_SETTINGS.upiQrUrl,
            membershipGuaranteeDays:
              typeof remote.membershipGuaranteeDays === 'number'
                ? remote.membershipGuaranteeDays
                : DEFAULT_SETTINGS.membershipGuaranteeDays,
            freeShippingThreshold:
              typeof remote.freeShippingThreshold === 'number'
                ? remote.freeShippingThreshold
                : DEFAULT_SETTINGS.freeShippingThreshold,
            exchangeDays:
              typeof remote.exchangeDays === 'number'
                ? remote.exchangeDays
                : DEFAULT_SETTINGS.exchangeDays,
            deliveryDaysRange:
              typeof remote.deliveryDaysRange === 'string' && remote.deliveryDaysRange.trim()
                ? remote.deliveryDaysRange
                : DEFAULT_SETTINGS.deliveryDaysRange,
            pinDeliveryTable:
              Array.isArray(remote.pinDeliveryTable) && remote.pinDeliveryTable.length > 0
                ? remote.pinDeliveryTable
                : DEFAULT_SETTINGS.pinDeliveryTable,
            bundleRule:
              remote.bundleRule && typeof remote.bundleRule === 'object'
                ? { ...DEFAULT_SETTINGS.bundleRule, ...remote.bundleRule }
                : DEFAULT_SETTINGS.bundleRule,
            sizeCharts:
              remote.sizeCharts && typeof remote.sizeCharts === 'object'
                ? {
                    shirts: remote.sizeCharts.shirts || DEFAULT_SETTINGS.sizeCharts.shirts,
                    trousers: remote.sizeCharts.trousers || DEFAULT_SETTINGS.sizeCharts.trousers,
                    denim: remote.sizeCharts.denim || DEFAULT_SETTINGS.sizeCharts.denim,
                  }
                : DEFAULT_SETTINGS.sizeCharts,
            newsletterDiscountPercent:
              typeof remote.newsletterDiscountPercent === 'number'
                ? remote.newsletterDiscountPercent
                : DEFAULT_SETTINGS.newsletterDiscountPercent,
            newsletterOfferEnabled:
              typeof remote.newsletterOfferEnabled === 'boolean'
                ? remote.newsletterOfferEnabled
                : DEFAULT_SETTINGS.newsletterOfferEnabled,
            businessName:
              typeof remote.businessName === 'string' && remote.businessName.trim()
                ? remote.businessName
                : DEFAULT_SETTINGS.businessName,
            businessAddress:
              typeof remote.businessAddress === 'string'
                ? remote.businessAddress
                : DEFAULT_SETTINGS.businessAddress,
            responseTime:
              typeof remote.responseTime === 'string' && remote.responseTime.trim()
                ? remote.responseTime
                : DEFAULT_SETTINGS.responseTime,
            gstNumber:
              typeof remote.gstNumber === 'string'
                ? remote.gstNumber
                : DEFAULT_SETTINGS.gstNumber,
            heroVideoUrl:
              typeof remote.heroVideoUrl === 'string'
                ? remote.heroVideoUrl
                : DEFAULT_SETTINGS.heroVideoUrl,
            faqItems:
              Array.isArray(remote.faqItems) && remote.faqItems.length > 0
                ? remote.faqItems
                : DEFAULT_FAQ_ITEMS,
          });
        } else {
          // Safe fail-closed defaults when settings/global is missing in Firestore:
          // disable discounts, newsletter coupon minting, COD, and free-shipping threshold.
          setSettings((prev) => ({
            ...prev,
            bundleRule: { ...prev.bundleRule, enabled: false, discountPerItem: 0 },
            newsletterOfferEnabled: false,
            codEnabled: false,
            freeShippingThreshold: 9999999,
            standardShippingFee: 149,
          }));
        }
      } else {
        console.warn('Using default settings until configured.', settingsRes.reason);
      }
    }

    const scheduleLoad = () => {
      if (!cancelled) {
        loadPublic();
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(scheduleLoad, { timeout: 2500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(idleId);
      };
    }
    const timer = window.setTimeout(scheduleLoad, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Reconcile cart item pricing & membership eligibility with live catalog
  useEffect(() => {
    setCart((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) return item;
        const unitPrice =
          prod.discountPrice && prod.discountPrice < prod.price
            ? prod.discountPrice
            : prod.price;
        if (
          item.price !== unitPrice ||
          item.name !== prod.name ||
          item.membershipEligible !== prod.membershipEligible
        ) {
          changed = true;
          return {
            ...item,
            name: prod.name,
            price: unitPrice,
            membershipEligible: prod.membershipEligible,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [products]);

  // Dynamic page titles, OpenGraph/Twitter tags & Product structured data for SEO
  useEffect(() => {
    const SITE_ORIGIN = 'https://valorevitae.vercel.app';
    const OG_IMAGE_URL = `${SITE_ORIGIN}/og-preview.jpg`;
    const DEFAULT_DESCRIPTION =
      'Luxury menswear and womenswear by VALOREVITAE. Explore tailored cotton-linen shirts, limited-release Signature Collection pieces, and Privilege Club benefits.';

    const setMetaTag = (
      attrName: 'name' | 'property',
      attrValue: string,
      content: string
    ) => {
      const selector = `meta[${attrName}="${attrValue}"]`;
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const setCanonical = (href: string) => {
      let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', 'canonical');
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };

    const existingScript = document.getElementById('vv-product-ld');
    if (route === 'product' && selectedProduct) {
      const pageTitle = `${selectedProduct.name} | VALOREVITAE`;
      const effectivePrice =
        selectedProduct.discountPrice && selectedProduct.discountPrice < selectedProduct.price
          ? selectedProduct.discountPrice
          : selectedProduct.price;
      const canonicalUrl = `${SITE_ORIGIN}/products/${selectedProduct.slug}`;
      const metaDesc = `${selectedProduct.name} (${formatINR(effectivePrice)}). ${selectedProduct.description}`;
      const rawImg = selectedProduct.images[0] || '';
      const absoluteProductImage = rawImg.startsWith('http')
        ? rawImg
        : rawImg.startsWith('/')
        ? `${SITE_ORIGIN}${rawImg}`
        : OG_IMAGE_URL;
      const hasSizeStock = Boolean(
        selectedProduct.sizeStock && typeof selectedProduct.sizeStock === 'object'
      );
      const totalRealStock = hasSizeStock
        ? selectedProduct.sizes.reduce((sum, sz) => {
            const st = selectedProduct.sizeStock?.[sz];
            return sum + Math.max(0, typeof st === 'number' ? st : selectedProduct.stock);
          }, 0)
        : Math.max(0, selectedProduct.stock);

      document.title = pageTitle;
      setCanonical(canonicalUrl);
      setMetaTag('name', 'description', metaDesc);
      setMetaTag('property', 'og:type', 'product');
      setMetaTag('property', 'og:url', canonicalUrl);
      setMetaTag('property', 'og:title', pageTitle);
      setMetaTag('property', 'og:description', metaDesc);
      setMetaTag('property', 'og:image', OG_IMAGE_URL);
      setMetaTag('property', 'og:image:secure_url', OG_IMAGE_URL);
      setMetaTag('property', 'og:image:type', 'image/jpeg');
      setMetaTag('property', 'og:image:width', '1200');
      setMetaTag('property', 'og:image:height', '630');
      setMetaTag('property', 'og:image:alt', selectedProduct.name);
      setMetaTag('name', 'twitter:title', pageTitle);
      setMetaTag('name', 'twitter:description', metaDesc);
      setMetaTag('name', 'twitter:image', OG_IMAGE_URL);
      setMetaTag('name', 'twitter:image:alt', selectedProduct.name);

      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProduct.name,
        description: selectedProduct.description,
        image: [absoluteProductImage],
        sku: selectedProduct.id,
        brand: {
          '@type': 'Brand',
          name: 'VALOREVITAE',
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: effectivePrice,
          availability:
            totalRealStock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      };
      const script = existingScript || document.createElement('script');
      script.id = 'vv-product-ld';
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(ld);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else {
      if (existingScript) {
        existingScript.remove();
      }
      const routeTitles: Record<AppRoute, string> = {
        home: 'VALOREVITAE — Luxury Menswear & Womenswear',
        shop: 'Complete Collection — Luxury Menswear & Womenswear | VALOREVITAE',
        men: "Men's Exclusive Collection — VALOREVITAE",
        'women-exclusive': "Women's Exclusive Collection — VALOREVITAE",
        'new-arrivals': 'New Arrivals — VALOREVITAE',
        collections: 'Signature Collection — VALOREVITAE',
        product: 'Collection Piece — VALOREVITAE',
        membership: 'Privilege Membership — VALOREVITAE',
        'membership-verify': 'Verify Membership — VALOREVITAE',
        checkout: 'Secure Checkout — VALOREVITAE',
        'track-order': 'Track Your Order — VALOREVITAE',
        account: 'My Account — VALOREVITAE',
        wishlist: 'Wishlist — VALOREVITAE',
        about: 'Our Story — VALOREVITAE',
        contact: 'Client Care & Contact — VALOREVITAE',
        faq: 'FAQ — VALOREVITAE',
        shipping: 'Shipping Policy — VALOREVITAE',
        returns: 'Returns & Refunds — VALOREVITAE',
        privacy: 'Privacy Policy — VALOREVITAE',
        terms: 'Terms & Conditions — VALOREVITAE',
        admin: 'Admin Dashboard — VALOREVITAE',
        'not-found': 'Page Not Found — VALOREVITAE',
      };
      const pageTitle = routeTitles[route] || 'VALOREVITAE — Luxury Menswear & Womenswear';
      const canonicalUrl = route === 'home' ? SITE_ORIGIN : `${SITE_ORIGIN}/${route}`;

      document.title = pageTitle;
      setCanonical(canonicalUrl);
      setMetaTag('name', 'description', DEFAULT_DESCRIPTION);
      setMetaTag('property', 'og:type', 'website');
      setMetaTag('property', 'og:url', canonicalUrl);
      setMetaTag('property', 'og:title', pageTitle);
      setMetaTag('property', 'og:description', DEFAULT_DESCRIPTION);
      setMetaTag('property', 'og:image', OG_IMAGE_URL);
      setMetaTag('property', 'og:image:secure_url', OG_IMAGE_URL);
      setMetaTag('property', 'og:image:type', 'image/jpeg');
      setMetaTag('property', 'og:image:width', '1200');
      setMetaTag('property', 'og:image:height', '630');
      setMetaTag('property', 'og:image:alt', 'VALOREVITAE luxury fashion campaign');
      setMetaTag('name', 'twitter:title', pageTitle);
      setMetaTag('name', 'twitter:description', DEFAULT_DESCRIPTION);
      setMetaTag('name', 'twitter:image', OG_IMAGE_URL);
      setMetaTag('name', 'twitter:image:alt', 'VALOREVITAE luxury fashion campaign');
    }
  }, [route, selectedProduct]);

  // Lazily load Firebase Auth only when needed (existing session, redirect callback, auth modal, or auth routes)
  const ensureAuthInitialized = async () => {
    if (authStartedRef.current) return;
    authStartedRef.current = true;
    try {
      const [{ auth }, { getRedirectResult, onAuthStateChanged }] =
        await Promise.all([getFirebaseAuth(), import('firebase/auth')]);

      getRedirectResult(auth)
        .then((result) => {
          clearPendingAuthRedirect();
          if (result?.user) {
            setAuthSessionHint(true);
            setAuthRedirectError(null);
            showToast('Signed in to VALOREVITAE');
          }
        })
        .catch((err: unknown) => {
          clearPendingAuthRedirect();
          console.error('Redirect auth completion error:', err);
          const friendly = getFriendlyAuthError(err);
          if (friendly.type === 'silent' || friendly.type === 'cancelled') {
            return;
          }
          setAuthRedirectError(friendly.message);
          setAuthModalOpen(true);
        });

      authUnsubRef.current = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setAuthSessionHint(Boolean(currentUser));
        if (currentUser) {
          setAuthModalOpen(false);
          setAuthRedirectError(null);
        }
        setAuthReady(true);
      });
    } catch (err) {
      authStartedRef.current = false;
      console.error('Failed to initialize authentication:', err);
      setAuthReady(true);
    }
  };

  useEffect(() => {
    if (hasLikelyAuthSession()) {
      ensureAuthInitialized();
    } else {
      setAuthReady(true);
    }
    return () => {
      authUnsubRef.current?.();
      authUnsubRef.current = null;
    };
  }, []);

  useEffect(() => {
    const authRoutes: AppRoute[] = [
      'account',
      'checkout',
      'membership',
      'membership-verify',
      'admin',
    ];
    if (authModalOpen || authRoutes.includes(route)) {
      ensureAuthInitialized();
    }
  }, [authModalOpen, route]);

  // Load user-scoped & admin-scoped Firestore data (admin status resolved strictly from /admins/{uid})
  useEffect(() => {
    if (!authReady || !user) {
      setIsAdmin(false);
      setOrders([]);
      setMemberships([]);
      setSavedAddresses([]);
      setUserBirthday(null);
      setCoupons([]);
      setSubscribers([]);
      setInquiries([]);
      setRestockAlerts([]);
      return;
    }

    let cancelled = false;

    async function loadAuthedData() {
      if (!user) return;
      const { db, collection, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } =
        await getFirebaseDb();

      let adminFlag = false;
      if (user.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          adminFlag = adminSnap.exists();
        } catch {
          adminFlag = false;
        }
      }
      if (cancelled) return;
      setIsAdmin(adminFlag);

      const logCollectionError = (err: unknown, op: OperationType, path: string) => {
        try {
          handleFirestoreError(err, op, path);
        } catch {
          // Structured error already logged by handleFirestoreError; keep remaining queries resilient
        }
      };

      const profileTask = user.isAnonymous
        ? Promise.resolve()
        : (async () => {
            try {
              const uRef = doc(db, 'users', user.uid);
              const uSnap = await getDoc(uRef);
              if (!uSnap.exists()) {
                const now = new Date().toISOString();
                const pendingName = takePendingProfileName();
                const resolvedName = (
                  (user.displayName || '').trim() ||
                  pendingName ||
                  'Customer'
                ).slice(0, 120);
                await setDoc(uRef, {
                  uid: user.uid,
                  email: (user.email || '').slice(0, 200),
                  displayName: resolvedName,
                  phone: '',
                  whatsappNumber: '',
                  whatsappConsent: false,
                  addresses: [],
                  wishlist: wishlist.slice(0, 100),
                  role: 'customer',
                  createdAt: now,
                  updatedAt: now,
                });
              } else {
                takePendingProfileName();
                const data = uSnap.data();
                const remoteWishlist = Array.isArray(data.wishlist) ? (data.wishlist as string[]) : [];
                if (remoteWishlist.length > 0 || wishlist.length > 0) {
                  const mergedWishlist = Array.from(new Set([...wishlist, ...remoteWishlist])).slice(0, 100);
                  setWishlist(mergedWishlist);
                  if (mergedWishlist.length > remoteWishlist.length) {
                    updateDoc(uRef, {
                      wishlist: mergedWishlist,
                      updatedAt: new Date().toISOString(),
                    }).catch(() => {});
                  }
                }
                if (Array.isArray(data.addresses)) {
                  setSavedAddresses((data.addresses as SavedAddress[]).slice(0, 8));
                }
              }
            } catch (err) {
              logCollectionError(err, OperationType.WRITE, `users/${user.uid}`);
            }
          })();

      const ordersTask = (async () => {
        try {
          const oQuery = adminFlag
            ? query(collection(db, 'orders'), limit(100))
            : query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50));
          const oSnap = await getDocs(oQuery);
          const list = oSnap.docs.map((d) => d.data() as Order);
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setOrders(list);
        } catch (err) {
          logCollectionError(err, OperationType.LIST, 'orders');
        }
      })();

      const membershipsTask = user.isAnonymous
        ? Promise.resolve()
        : (async () => {
            try {
              const mQuery = adminFlag
                ? query(collection(db, 'memberships'), limit(100))
                : query(collection(db, 'memberships'), where('userId', '==', user.uid), limit(20));
              const mSnap = await getDocs(mQuery);
              const list = mSnap.docs.map((d) => d.data() as Membership);
              list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setMemberships(list);
            } catch (err) {
              logCollectionError(err, OperationType.LIST, 'memberships');
            }
          })();

      const ownReviewsTask =
        !adminFlag && !user.isAnonymous
          ? (async () => {
              try {
                const rSnap = await getDocs(
                  query(collection(db, 'reviews'), where('userId', '==', user.uid), limit(50))
                );
                const ownList = rSnap.docs.map((d) => d.data() as ProductReview);
                if (ownList.length > 0) {
                  setReviews((prev) => {
                    const map = new Map<string, ProductReview>();
                    for (const r of prev) map.set(r.id, r);
                    for (const r of ownList) map.set(r.id, r);
                    return Array.from(map.values()).sort((a, b) =>
                      (b.createdAt || '').localeCompare(a.createdAt || '')
                    );
                  });
                }
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'reviews');
              }
            })()
          : Promise.resolve();

      const adminTasks: Promise<void>[] = adminFlag
        ? [
            (async () => {
              try {
                const cSnap = await getDocs(query(collection(db, 'coupons'), limit(50)));
                if (!cSnap.empty) {
                  setCoupons(cSnap.docs.map((d) => d.data() as Coupon));
                }
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'coupons');
              }
            })(),
            (async () => {
              try {
                const nSnap = await getDocs(query(collection(db, 'newsletter'), limit(100)));
                setSubscribers(
                  nSnap.docs.map((d) => ({
                    id: d.id,
                    ...(d.data() as { email: string; couponCode?: string; createdAt: string }),
                  }))
                );
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'newsletter');
              }
            })(),
            (async () => {
              try {
                const iSnap = await getDocs(query(collection(db, 'inquiries'), limit(100)));
                setInquiries(iSnap.docs.map((d) => d.data() as ContactInquiry));
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'inquiries');
              }
            })(),
            (async () => {
              try {
                const rSnap = await getDocs(query(collection(db, 'reviews'), limit(100)));
                const list = rSnap.docs.map((d) => d.data() as ProductReview);
                list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                setReviews(list);
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'reviews');
              }
            })(),
            (async () => {
              try {
                const aSnap = await getDocs(query(collection(db, 'restockAlerts'), limit(100)));
                const list = aSnap.docs.map((d) => d.data() as RestockAlert);
                list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                setRestockAlerts(list);
              } catch (err) {
                logCollectionError(err, OperationType.LIST, 'restockAlerts');
              }
            })(),
          ]
        : [];

      const birthdayTask = user.isAnonymous
        ? Promise.resolve()
        : (async () => {
            try {
              const bSnap = await getDoc(doc(db, 'userBirthdays', user.uid));
              if (bSnap.exists()) {
                const bData = bSnap.data() as Partial<UserBirthday>;
                if (typeof bData.birthMonth === 'number' && typeof bData.birthDay === 'number') {
                  setUserBirthday({
                    birthMonth: bData.birthMonth,
                    birthDay: bData.birthDay,
                    updatedAt: bData.updatedAt,
                  });
                }
              } else {
                setUserBirthday(null);
              }
            } catch {
              setUserBirthday(null);
            }
          })();

      await Promise.allSettled([
        profileTask,
        birthdayTask,
        ordersTask,
        membershipsTask,
        ownReviewsTask,
        ...adminTasks,
      ]);
    }

    loadAuthedData().catch((err) => {
      console.error('Data load error:', err);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const routePaths: Partial<Record<AppRoute, string>> = {
        home: '/',
        shop: '/shop',
        men: '/men',
        'women-exclusive': '/women',
        'new-arrivals': '/new-arrivals',
        collections: '/collections',
        membership: '/membership',
        checkout: '/checkout',
        'track-order': '/track',
        account: '/account',
        wishlist: '/wishlist',
        about: '/about',
        contact: '/contact',
        faq: '/faq',
        shipping: '/shipping',
        returns: '/returns',
        privacy: '/privacy',
        terms: '/terms',
        admin: '/admin',
      };
      if (nextRoute !== 'product' && nextRoute !== 'membership-verify' && nextRoute !== 'not-found') {
        const targetPath = routePaths[nextRoute] || '/';
        if (window.location.pathname !== targetPath) {
          window.history.pushState(null, '', targetPath);
        }
      }
    }
    if (nextRoute === 'checkout' && cart.length > 0) {
      const totals = calculateCartTotals(cart, products, settings, isMember, appliedCoupon);
      trackBeginCheckout(cart, totals.total);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const path = window.location.pathname.replace(/\/+$/, '') || '/';
      if (path === '/') {
        setRoute('home');
      } else if (path.startsWith('/products/')) {
        const rawSlug = path.replace(/^\/products\//, '');
        const slug = LEGACY_PRODUCT_SLUGS[rawSlug] || rawSlug;
        const found = products.find((p) => p.slug === slug || p.id === rawSlug) || null;
        if (found) setSelectedProduct(found);
        setRoute('product');
      } else {
        const exactRoutes: Record<string, AppRoute> = {
          '/shop': 'shop',
          '/men': 'men',
          '/women': 'women-exclusive',
          '/new-arrivals': 'new-arrivals',
          '/collections': 'collections',
          '/membership': 'membership',
          '/checkout': 'checkout',
          '/track': 'track-order',
          '/track-order': 'track-order',
          '/account': 'account',
          '/wishlist': 'wishlist',
          '/about': 'about',
          '/contact': 'contact',
          '/faq': 'faq',
          '/shipping': 'shipping',
          '/returns': 'returns',
          '/privacy': 'privacy',
          '/terms': 'terms',
          '/admin': 'admin',
        };
        setRoute(exactRoutes[path] || 'not-found');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [products]);

  const navigateToNewsletter = () => {
    navigate('home');
    window.setTimeout(() => {
      document.getElementById('newsletter')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const handleSignIn = async () => {
    setAuthModalOpen(true);
    ensureAuthInitialized();
  };

  const handleContinueAsGuest = async () => {
    try {
      await ensureAuthInitialized();
      const [{ auth }, { signInAnonymously }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      const cred = await signInAnonymously(auth);
      setUser(cred.user);
      setAuthSessionHint(true);
      showToast('Continuing as guest');
    } catch (err) {
      console.error('Guest checkout sign-in error:', err);
      const friendly = getFriendlyAuthError(err);
      throw new Error(
        friendly.type === 'error'
          ? friendly.message
          : 'Unable to start guest checkout right now. Please sign in or message us on WhatsApp.'
      );
    }
  };

  const handleLinkGoogleAccount = async () => {
    try {
      const [{ auth, googleProvider }, { linkWithPopup }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      if (!auth.currentUser) {
        setAuthModalOpen(true);
        return;
      }
      const result = await linkWithPopup(auth.currentUser, googleProvider);
      setUser(result.user);
      showToast('Account created — your orders are now saved');
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
      console.error('Account link error:', err);
      if (code === 'auth/credential-already-in-use') {
        throw new Error(
          'This Google account already exists. Sign in to view saved orders, or track this order using Order ID + phone.'
        );
      }
      const friendly = getFriendlyAuthError(err);
      if (friendly.type === 'silent' || friendly.type === 'cancelled') return;
      throw new Error(friendly.message);
    }
  };

  const handleSignOut = async () => {
    try {
      const [{ auth }, { signOut }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      await signOut(auth);
      setAuthSessionHint(false);
      setIsAdmin(false);
      showToast('Signed out');
      navigate('home');
    } catch (err) {
      console.error('Sign-out error:', err);
      showToast('Something went wrong. Please try again.');
    }
  };

  const handleToggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    const next = exists
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId].slice(0, 100);
    setWishlist(next);
    if (user && !user.isAnonymous) {
      getFirebaseDb()
        .then(({ db, doc, updateDoc }) =>
          updateDoc(doc(db, 'users', user.uid), {
            wishlist: next,
            updatedAt: new Date().toISOString(),
          })
        )
        .catch(() => {});
    }
    showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    color = product.colors[0]?.name || 'Default',
    quantity = 1
  ) => {
    if (product.memberOnly && !isMember) {
      showToast('This piece is for active Privilege Club members only');
      navigate('membership');
      return;
    }
    const availableStock =
      product.sizeStock && typeof product.sizeStock[size] === 'number'
        ? product.sizeStock[size]
        : product.stock;
    if (availableStock <= 0) {
      showToast(`Size ${size} is currently out of stock`);
      return;
    }
    const maxAllowed = Math.min(availableStock, MAX_ITEM_QUANTITY);
    const existingItem = cart.find(
      (i) => i.productId === product.id && i.size === size && i.color === color
    );
    if (!existingItem && cart.length >= MAX_ORDER_DISTINCT_ITEMS) {
      showToast(`Maximum ${MAX_ORDER_DISTINCT_ITEMS} distinct items allowed per order`);
      setCartOpen(true);
      return;
    }
    if (existingItem && existingItem.quantity >= maxAllowed) {
      showToast(
        availableStock > MAX_ITEM_QUANTITY
          ? `Maximum ${MAX_ITEM_QUANTITY} units per item allowed per order`
          : `Maximum available stock (${availableStock}) reached for size ${size}`
      );
      setCartOpen(true);
      return;
    }

    const unitPrice =
      product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;
    const colorObj = product.colors.find((c) => c.name === color);
    const itemImage =
      colorObj?.images && colorObj.images.length > 0
        ? colorObj.images[0]
        : product.images[0];
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.color === color
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          quantity: Math.min(maxAllowed, copy[idx].quantity + quantity),
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          image: itemImage,
          price: unitPrice,
          size,
          color,
          quantity: Math.min(maxAllowed, Math.max(1, quantity)),
          membershipEligible: product.membershipEligible,
        },
      ];
    });
    trackAddToCart(product, Math.min(maxAllowed, Math.max(1, quantity)), color, size);
    showToast(`Added ${product.name} (${color}, ${size}) to bag`);
    setCartOpen(true);
  };

  const handleQuickAdd = (product: Product, size: string, color?: string) => {
    handleAddToCart(product, size, color || product.colors[0]?.name || 'Default', 1);
  };

  const handleBuyNow = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    if (product.memberOnly && !isMember) {
      showToast('This piece is for active Privilege Club members only');
      navigate('membership');
      return;
    }
    const availableStock =
      product.sizeStock && typeof product.sizeStock[size] === 'number'
        ? product.sizeStock[size]
        : product.stock;
    if (availableStock <= 0) {
      showToast(`Size ${size} is currently out of stock`);
      return;
    }
    handleAddToCart(product, size, color, quantity);
    setCartOpen(false);
    navigate('checkout');
  };

  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
    trackViewItem(product);
    if (typeof window !== 'undefined' && product.slug) {
      window.history.pushState(null, '', `/products/${product.slug}`);
    }
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyCoupon = async (code: string): Promise<string | null> => {
    if (cart.length === 0) {
      return 'Add items to your bag before applying a coupon.';
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode || !/^[a-zA-Z0-9_-]{1,40}$/.test(normalizedCode)) {
      return 'Please enter a valid coupon code.';
    }
    // Check Firestore only — no hardcoded coupon fallback
    let coupon: Coupon | undefined;
    try {
      const { db, doc, getDoc } = await getFirebaseDb();
      const snap = await getDoc(doc(db, 'coupons', normalizedCode));
      if (snap.exists()) {
        coupon = snap.data() as Coupon;
      }
      if (coupon && user) {
        if (!coupon.singleUseGlobal && user.isAnonymous) {
          return 'Please sign in with Google or email to use this coupon code.';
        }
        const redemptionId = coupon.singleUseGlobal
          ? `GLOBAL_${normalizedCode}`
          : `${user.uid}_${normalizedCode}`;
        const redemptionSnap = await getDoc(doc(db, 'couponRedemptions', redemptionId));
        if (redemptionSnap.exists()) {
          return coupon.singleUseGlobal
            ? 'This welcome coupon code has already been redeemed.'
            : 'You have already used this coupon code on a previous order.';
        }
      }
    } catch (err) {
      console.error('Coupon lookup error:', err);
      return 'Unable to verify this coupon right now. Please try again.';
    }
    if (!coupon || !coupon.active) {
      return 'Coupon code is invalid or inactive.';
    }
    if (isMember && !coupon.stackableWithMembership) {
      return 'This coupon cannot be combined with your Privilege Membership discount.';
    }
    const subtotal = cart.reduce((s, item) => {
      const prod = products.find((p) => p.id === item.productId);
      const unitPrice = prod
        ? prod.discountPrice && prod.discountPrice < prod.price
          ? prod.discountPrice
          : prod.price
        : item.price;
      return s + unitPrice * item.quantity;
    }, 0);
    if (subtotal < coupon.minOrderAmount) {
      return `Minimum order of ₹${coupon.minOrderAmount} required.`;
    }
    setAppliedCoupon(coupon);
    showToast(`Coupon ${coupon.code} applied`);
    return null;
  };

  const handleSaveAddresses = async (nextAddresses: SavedAddress[]) => {
    if (!user) return;
    const clamped = nextAddresses.slice(0, 8);
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'users', user.uid), {
        addresses: clamped,
        updatedAt: new Date().toISOString(),
      });
      setSavedAddresses(clamped);
      showToast('Delivery addresses updated');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      throw new Error("We couldn't save your address right now. Please try again.");
    }
  };

  const handleReorder = (order: Order) => {
    const next = [...cart];
    let addedCount = 0;
    let skippedCount = 0;
    for (const item of order.items) {
      const catalogProd = products.find((p) => p.id === item.productId);
      if (!catalogProd) {
        skippedCount++;
        continue;
      }
      if (catalogProd.memberOnly && !isMember) {
        skippedCount++;
        continue;
      }
      const chosenSize = catalogProd.sizes.includes(item.size)
        ? item.size
        : catalogProd.sizes[0] || item.size;
      const availableStock =
        catalogProd.sizeStock && typeof catalogProd.sizeStock[chosenSize] === 'number'
          ? catalogProd.sizeStock[chosenSize]
          : catalogProd.stock;
      if (availableStock <= 0) {
        skippedCount++;
        continue;
      }
      const maxAllowed = Math.min(availableStock, MAX_ITEM_QUANTITY);
      const unitPrice =
        catalogProd.discountPrice && catalogProd.discountPrice < catalogProd.price
          ? catalogProd.discountPrice
          : catalogProd.price;
      const idx = next.findIndex(
        (c) =>
          c.productId === item.productId &&
          c.size === chosenSize &&
          c.color === item.color
      );
      if (idx >= 0) {
        const clampedQty = Math.min(maxAllowed, next[idx].quantity + item.quantity);
        if (clampedQty > next[idx].quantity) addedCount++;
        next[idx] = {
          ...next[idx],
          name: catalogProd.name,
          price: unitPrice,
          membershipEligible: catalogProd.membershipEligible,
          quantity: clampedQty,
        };
      } else {
        if (next.length >= MAX_ORDER_DISTINCT_ITEMS) {
          skippedCount++;
          continue;
        }
        addedCount++;
        next.push({
          productId: catalogProd.id,
          name: catalogProd.name,
          image: catalogProd.images[0] || item.image,
          price: unitPrice,
          size: chosenSize,
          color: item.color,
          quantity: Math.min(maxAllowed, Math.max(1, item.quantity)),
          membershipEligible: catalogProd.membershipEligible,
        });
      }
    }
    if (addedCount === 0) {
      showToast('Items from this order are currently out of stock');
      return;
    }
    setCart(next);
    setCartOpen(true);
    showToast(
      skippedCount > 0
        ? `Added ${addedCount} available item(s) to bag (${skippedCount} out of stock)`
        : `Added items from ${order.id} to bag`
    );
  };

  const handleSubmitReview = async (payload: {
    productId: string;
    rating: number;
    fitRating: FitFeedback;
    comment: string;
    photos?: string[];
  }) => {
    if (!user) throw new Error('Sign in required to review.');
    const cleanComment = payload.comment.trim().slice(0, 600);
    if (!cleanComment) {
      throw new Error('Please write a brief review before submitting.');
    }
    const cleanProductId = payload.productId.trim().slice(0, 128);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanProductId)) {
      throw new Error('Invalid product reference.');
    }
    const validFits: FitFeedback[] = ['Runs Small', 'True to Size', 'Runs Large'];
    const fitRating = validFits.includes(payload.fitRating) ? payload.fitRating : 'True to Size';
    const matchedOrder = orders.find(
      (o) =>
        o.userId === user.uid &&
        o.orderStatus !== 'cancelled' &&
        o.items.some((item) => item.productId === cleanProductId)
    );
    const id = generateSafeId('rev');
    const now = new Date().toISOString();
    const review: ProductReview = {
      id,
      productId: cleanProductId,
      userId: user.uid,
      authorName:
        (user.displayName || user.email?.split('@')[0] || 'Client').trim().slice(0, 100) ||
        'Client',
      rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
      fitRating,
      comment: cleanComment,
      status: 'pending',
      verifiedBuyer: Boolean(matchedOrder),
      createdAt: now,
    };
    if (matchedOrder) {
      review.orderId = matchedOrder.id;
    }
    if (Array.isArray(payload.photos) && payload.photos.length > 0) {
      review.photos = payload.photos.slice(0, 3);
    }
    try {
      await initAppCheck();
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'reviews', id), review);
      setReviews((prev) => [review, ...prev]);
      showToast('Thank you! Your review is submitted for approval');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
      throw new Error("We couldn't submit your review right now. Please try again.");
    }
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    deliveryInstructions: string;
    paymentMethod: PaymentMethod;
    paymentReference?: string;
    saveAddress?: boolean;
  }): Promise<Order> => {
    if (!user) throw new Error('Authentication required');
    if (cart.length === 0) throw new Error('Your shopping bag is empty.');
    if (cart.length > MAX_ORDER_DISTINCT_ITEMS) {
      throw new Error(`You can order up to ${MAX_ORDER_DISTINCT_ITEMS} distinct items per order.`);
    }
    if (payload.paymentMethod === 'cod' && !settings.codEnabled) {
      throw new Error('Cash on Delivery is currently unavailable.');
    }

    const cleanName = payload.customerName.trim().slice(0, 120);
    const cleanEmail = payload.email.trim().slice(0, 200);
    const cleanPhone = payload.phone.replace(/\D/g, '').slice(0, 10);
    const cleanAddress = payload.address.trim().slice(0, 500);
    const cleanCity = payload.city.trim().slice(0, 80);
    const cleanState = payload.state.trim().slice(0, 80);
    const cleanPin = payload.pinCode.replace(/\D/g, '').slice(0, 6);
    if (
      !cleanName ||
      !EMAIL_REGEX.test(cleanEmail) ||
      !/^[6-9]\d{9}$/.test(cleanPhone) ||
      !cleanAddress ||
      !cleanCity ||
      !cleanState ||
      !/^[1-9]\d{5}$/.test(cleanPin)
    ) {
      throw new Error('Please check all delivery and contact fields before placing your order.');
    }

    // Re-verify catalog pricing, size availability, and stock
    const verifiedItems: Array<CartItem> = [];
    for (const item of cart) {
      const catalogProd = products.find((p) => p.id === item.productId);
      if (!catalogProd) {
        throw new Error(`"${item.name}" is no longer available in the catalog.`);
      }
      if (catalogProd.memberOnly && !isMember) {
        throw new Error(`"${catalogProd.name}" is available to active Privilege Club members only.`);
      }
      if (!catalogProd.sizes.includes(item.size)) {
        throw new Error(`Size ${item.size} is no longer offered for "${catalogProd.name}".`);
      }
      const availableStock =
        catalogProd.sizeStock && typeof catalogProd.sizeStock[item.size] === 'number'
          ? catalogProd.sizeStock[item.size]
          : catalogProd.stock;
      if (availableStock <= 0) {
        throw new Error(`"${catalogProd.name}" (${item.size}) is currently out of stock.`);
      }
      const requestedQty = Math.round(item.quantity);
      if (!Number.isFinite(requestedQty) || requestedQty < 1 || requestedQty > MAX_ITEM_QUANTITY) {
        throw new Error(
          `You can order up to ${MAX_ITEM_QUANTITY} units of "${catalogProd.name}" per order.`
        );
      }
      if (requestedQty > availableStock) {
        throw new Error(
          `Only ${availableStock} unit(s) available for "${catalogProd.name}" in size ${item.size}.`
        );
      }
      const unitPrice =
        catalogProd.discountPrice && catalogProd.discountPrice < catalogProd.price
          ? catalogProd.discountPrice
          : catalogProd.price;
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error(`"${catalogProd.name}" has an invalid price and cannot be ordered right now.`);
      }
      verifiedItems.push({
        productId: catalogProd.id,
        name: catalogProd.name.slice(0, 140),
        image: (item.image || catalogProd.images[0] || '').slice(0, 500),
        price: unitPrice,
        size: item.size.slice(0, 20),
        color: item.color.slice(0, 60),
        quantity: requestedQty,
        membershipEligible: catalogProd.membershipEligible,
      });
    }

    let verifiedCoupon: Coupon | null = null;
    if (appliedCoupon) {
      const { db, doc, getDoc } = await getFirebaseDb();
      const couponSnap = await getDoc(doc(db, 'coupons', appliedCoupon.code));
      if (!couponSnap.exists() || !(couponSnap.data() as Coupon).active) {
        setAppliedCoupon(null);
        throw new Error('This coupon code is no longer valid.');
      }
      const remoteCoupon = couponSnap.data() as Coupon;
      if (!remoteCoupon.singleUseGlobal && user.isAnonymous) {
        throw new Error('Please sign in with Google or email to use this coupon code.');
      }
      const redemptionId = remoteCoupon.singleUseGlobal
        ? `GLOBAL_${remoteCoupon.code}`
        : `${user.uid}_${remoteCoupon.code}`;
      const redemptionSnap = await getDoc(doc(db, 'couponRedemptions', redemptionId));
      if (redemptionSnap.exists()) {
        setAppliedCoupon(null);
        throw new Error(
          remoteCoupon.singleUseGlobal
            ? 'This welcome coupon code has already been redeemed.'
            : 'You have already used this coupon code on a previous order.'
        );
      }
      verifiedCoupon = remoteCoupon;
    }

    const totals = calculateCartTotals(
      verifiedItems,
      products,
      settings,
      isMember,
      verifiedCoupon
    );
    const {
      subtotal,
      membershipDiscount,
      bundleDiscount,
      couponEligible,
      couponDiscount,
      shippingFee,
      total,
    } = totals;
    if (!Number.isFinite(subtotal) || subtotal <= 0 || subtotal > 5000000) {
      throw new Error('Your order total is outside the allowed range.');
    }
    const id = generateSafeId('VV-ORD');
    const now = new Date().toISOString();

    const cleanInstructions = payload.deliveryInstructions.trim().slice(0, 400);
    const cleanPaymentRef = (payload.paymentReference || '').trim().slice(0, 120);

    const sanitizedItems: OrderItem[] = verifiedItems.map((i) => ({
      productId: String(i.productId),
      name: String(i.name).slice(0, 140),
      image: String(i.image || '').slice(0, 500),
      price: Number(i.price),
      size: String(i.size).slice(0, 20),
      color: String(i.color).slice(0, 60),
      quantity: Math.round(Number(i.quantity)),
    }));

    const safeSubtotal = Number(subtotal) || 0;
    const safeMembershipDiscount = Number(membershipDiscount) || 0;
    const safeBundleDiscount = Number(bundleDiscount) || 0;
    const safeCouponDiscount = Number(couponDiscount) || 0;
    const safeShippingFee = Number(shippingFee) || 0;
    const safeTotal = Number(total) || 0;

    const order: Order = {
      id,
      userId: user.uid,
      customerName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      address: cleanAddress,
      city: cleanCity,
      state: cleanState,
      pinCode: cleanPin,
      items: sanitizedItems,
      subtotal: safeSubtotal,
      membershipDiscount: safeMembershipDiscount,
      bundleDiscount: safeBundleDiscount,
      couponDiscount: safeCouponDiscount,
      shippingFee: safeShippingFee,
      total: safeTotal,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'placed',
      createdAt: now,
      updatedAt: now,
    };

    // Never send null, undefined, or empty strings for optional fields
    if (user.isAnonymous) {
      order.isGuest = true;
    }
    if (cleanInstructions) {
      order.deliveryInstructions = cleanInstructions;
    }
    if (couponEligible && verifiedCoupon && safeCouponDiscount > 0) {
      order.couponCode = verifiedCoupon.code;
    }
    if (cleanPaymentRef) {
      order.paymentReference = cleanPaymentRef;
    }

    const cleanOrder = Object.fromEntries(
      Object.entries(order).filter(([, val]) => val !== undefined && val !== null)
    ) as Order;

    const lookupKey = buildOrderLookupKey(id, cleanPhone);
    const orderLookup: OrderLookup = {
      lookupKey,
      orderId: id,
      userId: user.uid,
      customerFirstName: (cleanName.split(/\s+/)[0] || 'Client').slice(0, 60),
      city: cleanCity,
      state: cleanState,
      orderStatus: 'placed',
      paymentStatus: 'pending',
      paymentMethod: payload.paymentMethod,
      total: safeTotal,
      items: sanitizedItems,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const { db, doc, updateDoc, writeBatch } = await getFirebaseDb();
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', id), cleanOrder);
      batch.set(doc(db, 'orderLookups', lookupKey), orderLookup);
      if (cleanOrder.couponCode) {
        const redemptionId = verifiedCoupon?.singleUseGlobal
          ? `GLOBAL_${cleanOrder.couponCode}`
          : `${user.uid}_${cleanOrder.couponCode}`;
        batch.set(doc(db, 'couponRedemptions', redemptionId), {
          id: redemptionId,
          userId: user.uid,
          couponCode: cleanOrder.couponCode,
          orderId: id,
          redeemedAt: now,
        });
      }
      await batch.commit();
      trackPurchase(cleanOrder);
      setOrders((prev) => [cleanOrder, ...prev]);
      setCart([]);
      setAppliedCoupon(null);
      if (payload.saveAddress && !user.isAnonymous) {
        const duplicate = savedAddresses.some(
          (a) =>
            a.address.toLowerCase() === cleanAddress.toLowerCase() &&
            a.pinCode === cleanPin
        );
        if (!duplicate) {
          const newAddr: SavedAddress = {
            id: generateSafeId('addr'),
            label: savedAddresses.length === 0 ? 'Primary' : 'Saved',
            fullName: cleanName,
            phone: cleanPhone,
            address: cleanAddress,
            city: cleanCity,
            state: cleanState,
            pinCode: cleanPin,
          };
          const nextAddresses = [newAddr, ...savedAddresses].slice(0, 8);
          setSavedAddresses(nextAddresses);
          updateDoc(doc(db, 'users', user.uid), {
            addresses: nextAddresses,
            updatedAt: now,
          }).catch(() => {});
        }
      }
      showToast(`Order ${id} placed`);
      return cleanOrder;
    } catch (err) {
      console.error('Order placement error:', err);
      logFirestoreError(err, OperationType.CREATE, `orders/${id}`);
      throw new Error(
        "We couldn't place your order. Please try again or message us on WhatsApp."
      );
    }
  };

  const handleSubmitOrderUtr = async (order: Order, utr: string): Promise<Order> => {
    const cleanUtr = utr.trim().replace(/\s+/g, '').slice(0, 40);
    if (!cleanUtr || cleanUtr.length < 6) {
      throw new Error('Please enter a valid UTR / transaction reference (at least 6 characters).');
    }
    const existingBase = (order.paymentReference || '').split(' · UTR ')[0].trim();
    const nextReference = (existingBase ? `${existingBase} · UTR ${cleanUtr}` : `UTR ${cleanUtr}`).slice(0, 120);
    const now = new Date().toISOString();
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'orders', order.id), {
        paymentReference: nextReference,
        updatedAt: now,
      });
      const updatedOrder: Order = { ...order, paymentReference: nextReference, updatedAt: now };
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updatedOrder : o)));
      showToast('UTR reference submitted for verification');
      return updatedOrder;
    } catch (err) {
      console.error('UTR submission error:', err);
      logFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      throw new Error("We couldn't save your UTR reference right now. Please message it to us on WhatsApp.");
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'orders', orderId), {
        orderStatus: 'cancelled',
        updatedAt: now,
      });
      const existingOrder = orders.find((o) => o.id === orderId);
      if (existingOrder?.phone) {
        const lookupKey = buildOrderLookupKey(existingOrder.id, existingOrder.phone);
        updateDoc(doc(db, 'orderLookups', lookupKey), {
          orderStatus: 'cancelled',
          updatedAt: now,
        }).catch(() => {});
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, orderStatus: 'cancelled', updatedAt: now } : o
        )
      );
      showToast(`Order ${orderId} cancelled`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      throw new Error("We couldn't cancel your order right now. Please try again or message us on WhatsApp.");
    }
  };

  const handleSaveBirthday = async (data: { birthMonth: number; birthDay: number }) => {
    if (!user) throw new Error('Please sign in first.');
    const birthMonth = Math.round(Number(data.birthMonth));
    const birthDay = Math.round(Number(data.birthDay));
    if (
      birthMonth < 1 ||
      birthMonth > 12 ||
      birthDay < 1 ||
      birthDay > getDaysInMonth(birthMonth)
    ) {
      throw new Error('Please select a valid birth month and day.');
    }
    const now = new Date().toISOString();
    const record: UserBirthday = { birthMonth, birthDay, updatedAt: now };
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'userBirthdays', user.uid), record);
      setUserBirthday(record);
      showToast('Birthday saved privately');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `userBirthdays/${user.uid}`);
      throw new Error("We couldn't save your birthday right now. Please try again.");
    }
  };

  const handleSubmitMembership = async (data: {
    customerName: string;
    phone: string;
    email: string;
    whatsappNumber: string;
    whatsappConsent: boolean;
    birthMonth: number;
    birthDay: number;
    paymentMethod: PaymentMethod;
    paymentReference?: string;
  }): Promise<Membership> => {
    if (!user) throw new Error('Please sign in first.');
    const cleanName = data.customerName.trim().slice(0, 120);
    const cleanEmail = data.email.trim().slice(0, 200);
    const cleanPhone = data.phone.replace(/\D/g, '').slice(0, 10);
    const cleanWhatsapp = data.whatsappNumber.replace(/\D/g, '').slice(0, 10);
    const birthMonth = Math.round(Number(data.birthMonth));
    const birthDay = Math.round(Number(data.birthDay));
    if (
      !cleanName ||
      !EMAIL_REGEX.test(cleanEmail) ||
      !/^[6-9]\d{9}$/.test(cleanPhone) ||
      !/^[6-9]\d{9}$/.test(cleanWhatsapp)
    ) {
      throw new Error('Please provide valid name, email, and 10-digit Indian mobile & WhatsApp numbers.');
    }
    if (
      birthMonth < 1 ||
      birthMonth > 12 ||
      birthDay < 1 ||
      birthDay > getDaysInMonth(birthMonth)
    ) {
      throw new Error('Please select a valid birth month and day.');
    }
    const id = generateSafeId('VV-PRIV');
    const now = new Date().toISOString();
    const cleanPaymentRef = (data.paymentReference || '').trim().slice(0, 120);
    const record: Membership = {
      id,
      membershipId: id,
      userId: user.uid,
      customerName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      whatsappNumber: cleanWhatsapp,
      whatsappConsent: Boolean(data.whatsappConsent),
      pricePaid: settings.membershipPrice,
      paymentMethod: data.paymentMethod,
      paymentStatus: 'pending',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    if (cleanPaymentRef) {
      record.paymentReference = cleanPaymentRef;
    }
    const birthdayRecord: UserBirthday = { birthMonth, birthDay, updatedAt: now };
    try {
      const { db, doc, writeBatch } = await getFirebaseDb();
      const batch = writeBatch(db);
      batch.set(doc(db, 'memberships', id), record);
      batch.set(doc(db, 'userBirthdays', user.uid), birthdayRecord);
      await batch.commit();
      setMemberships((prev) => [record, ...prev]);
      setUserBirthday(birthdayRecord);
      showToast('Membership request recorded — awaiting payment verification');
      return record;
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `memberships/${id}`);
      throw new Error("We couldn't submit your membership request. Please try again or message us on WhatsApp.");
    }
  };

  const handleToggleWhatsappConsent = async (m: Membership) => {
    const next = !m.whatsappConsent;
    const now = new Date().toISOString();
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'memberships', m.id), {
        whatsappConsent: next,
        updatedAt: now,
      });
      setMemberships((prev) =>
        prev.map((item) =>
          item.id === m.id ? { ...item, whatsappConsent: next, updatedAt: now } : item
        )
      );
      showToast(next ? 'Opted in to WhatsApp updates' : 'Opted out of WhatsApp updates');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `memberships/${m.id}`);
      throw new Error("We couldn't update your WhatsApp preference right now. Please try again.");
    }
  };

  const handleSubscribeNewsletter = async (
    email: string
  ): Promise<{ couponCode?: string; alreadyClaimed?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase().slice(0, 200);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    const now = new Date().toISOString();
    try {
      await initAppCheck();
      const { db, doc, setDoc, writeBatch } = await getFirebaseDb();
      if (!settings.newsletterOfferEnabled) {
        const id = generateSafeId('sub');
        await setDoc(doc(db, 'newsletter', id), {
          email: cleanEmail,
          createdAt: now,
        });
        showToast('Subscribed to VALOREVITAE dispatches');
        return {};
      }
      const claimId = await hashEmailForClaim(cleanEmail);
      const couponCode = generateFirstOrderCouponCode();
      const discountPercent = Math.min(
        25,
        Math.max(1, Math.round(Number(settings.newsletterDiscountPercent) || 10))
      );
      const batch = writeBatch(db);
      batch.set(doc(db, 'newsletter', claimId), {
        email: cleanEmail,
        couponCode,
        createdAt: now,
      });
      batch.set(doc(db, 'newsletterClaims', claimId), {
        id: claimId,
        email: cleanEmail,
        couponCode,
        discountPercent,
        createdAt: now,
      });
      batch.set(doc(db, 'coupons', couponCode), {
        code: couponCode,
        discountPercent,
        minOrderAmount: 0,
        active: true,
        stackableWithMembership: false,
        singleUseGlobal: true,
        newsletterEmailHash: claimId,
        createdAt: now,
      });
      await batch.commit();
      showToast(`Welcome! Your ${discountPercent}% code is ${couponCode}`);
      return { couponCode };
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
      console.error('Newsletter signup error:', err);
      if (code === 'permission-denied' || code === 'already-exists') {
        showToast('This email has already claimed a welcome offer');
        return { alreadyClaimed: true };
      }
      throw new Error("We couldn't save your email right now. Please try again.");
    }
  };

  const handleSubscribeRestock = async (payload: {
    productId: string;
    productName: string;
    size: string;
    color: string;
    email?: string;
    whatsappNumber?: string;
    consent: boolean;
  }) => {
    if (!payload.consent) {
      throw new Error('Please confirm you agree to receive a restock alert.');
    }
    const cleanEmail = (payload.email || '').trim().toLowerCase().slice(0, 200);
    const cleanWa = (payload.whatsappNumber || '').replace(/\D/g, '').slice(-10);
    if (!cleanEmail && !cleanWa) {
      throw new Error('Please enter an email address or 10-digit WhatsApp number.');
    }
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (cleanWa && !/^[6-9]\d{9}$/.test(cleanWa)) {
      throw new Error('Please enter a valid 10-digit Indian WhatsApp number.');
    }
    const id = generateSafeId('rst');
    const record: RestockAlert = {
      id,
      productId: payload.productId.slice(0, 128),
      productName: payload.productName.slice(0, 140),
      size: payload.size.slice(0, 20),
      color: payload.color.slice(0, 60),
      consent: true,
      createdAt: new Date().toISOString(),
    };
    if (cleanEmail) record.email = cleanEmail;
    if (cleanWa) record.whatsappNumber = cleanWa;
    try {
      await initAppCheck();
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'restockAlerts', id), record);
      showToast("We'll notify you as soon as this size returns");
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `restockAlerts/${id}`);
      throw new Error("We couldn't save your restock alert right now. Please try again.");
    }
  };

  const handleSubmitInquiry = async (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
  }) => {
    const cleanName = data.name.trim().slice(0, 120);
    const cleanEmail = data.email.trim().slice(0, 200);
    const cleanMessage = data.message.trim().slice(0, 2000);
    if (!cleanName || !EMAIL_REGEX.test(cleanEmail) || !cleanMessage) {
      throw new Error('Please fill in your name, valid email, and message.');
    }
    const id = generateSafeId('inq');
    try {
      await initAppCheck();
      const { db, doc, setDoc } = await getFirebaseDb();
      const cleanPhone = data.phone.trim().slice(0, 30);
      const inquiryPayload: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        message: string;
        createdAt: string;
      } = {
        id,
        name: cleanName,
        email: cleanEmail,
        message: cleanMessage,
        createdAt: new Date().toISOString(),
      };
      if (cleanPhone) {
        inquiryPayload.phone = cleanPhone;
      }
      await setDoc(doc(db, 'inquiries', id), inquiryPayload);
      showToast('Inquiry sent to VALOREVITAE support');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `inquiries/${id}`);
      throw new Error("We couldn't send your message right now. Please try again or message us on WhatsApp.");
    }
  };

  // Admin handlers
  const handleSaveProduct = async (product: Product) => {
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'products', product.id), product);
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        return exists
          ? prev.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev];
      });
      showToast(`Saved ${product.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      const { db, doc, deleteDoc } = await getFirebaseDb();
      await deleteDoc(doc(db, 'products', id));
      try {
        const deletedIds = parseSafeStringArray(
          localStorage.getItem('vv_deleted_seed_ids'),
          100
        );
        if (!deletedIds.includes(id)) {
          localStorage.setItem('vv_deleted_seed_ids', JSON.stringify([...deletedIds, id]));
        }
      } catch {
        // ignore storage errors
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Product deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
    }
  };

  const handleUpdateOrder = async (order: Order, patch: Partial<Order>) => {
    const now = new Date().toISOString();
    const cleanPatch: Partial<Order> = { updatedAt: now };
    if (patch.paymentStatus !== undefined) cleanPatch.paymentStatus = patch.paymentStatus;
    if (patch.orderStatus !== undefined) cleanPatch.orderStatus = patch.orderStatus;
    if (patch.courierName !== undefined) cleanPatch.courierName = patch.courierName.slice(0, 80);
    if (patch.trackingNumber !== undefined) cleanPatch.trackingNumber = patch.trackingNumber.slice(0, 80);
    if (patch.estimatedDelivery !== undefined) {
      cleanPatch.estimatedDelivery = patch.estimatedDelivery.slice(0, 60);
    }

    const nextPaymentStatus = patch.paymentStatus ?? order.paymentStatus;
    const nextOrderStatus = patch.orderStatus ?? order.orderStatus;
    const shouldDeductStock =
      !order.stockDeducted &&
      (nextPaymentStatus === 'paid' || nextOrderStatus === 'confirmed');

    try {
      const { db, doc, runTransaction, updateDoc } = await getFirebaseDb();
      const productPatches = new Map<string, Product>();

      const updatedOrder = await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', order.id);
        const orderSnap = await tx.get(orderRef);
        const serverOrder = orderSnap.exists() ? (orderSnap.data() as Order) : order;
        const doDeduct = shouldDeductStock && !serverOrder.stockDeducted;

        if (doDeduct && Array.isArray(order.items) && order.items.length > 0) {
          // Read all unique product documents before any writes
          const uniqueProductIds = Array.from(new Set(order.items.map((i) => i.productId)));
          const productMap = new Map<string, Product>();
          for (const pid of uniqueProductIds) {
            const pRef = doc(db, 'products', pid);
            const pSnap = await tx.get(pRef);
            if (pSnap.exists()) {
              productMap.set(pid, pSnap.data() as Product);
            }
          }

          for (const item of order.items) {
            const currentProd = productMap.get(item.productId);
            if (!currentProd) continue;
            const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
            if (qty <= 0) continue;

            if (currentProd.sizeStock && typeof currentProd.sizeStock === 'object') {
              const nextSizeStock: Record<string, number> = { ...currentProd.sizeStock };
              if (typeof nextSizeStock[item.size] === 'number') {
                nextSizeStock[item.size] = Math.max(0, nextSizeStock[item.size] - qty);
              }
              const nextTotalStock = Object.values(nextSizeStock).reduce(
                (sum, val) => sum + (typeof val === 'number' ? Math.max(0, val) : 0),
                0
              );
              const nextProd: Product = {
                ...currentProd,
                sizeStock: nextSizeStock,
                stock: nextTotalStock,
                updatedAt: now,
              };
              productMap.set(item.productId, nextProd);
              productPatches.set(item.productId, nextProd);
            } else {
              const nextProd: Product = {
                ...currentProd,
                stock: Math.max(0, (currentProd.stock || 0) - qty),
                updatedAt: now,
              };
              productMap.set(item.productId, nextProd);
              productPatches.set(item.productId, nextProd);
            }
          }

          for (const [pid, nextProd] of productPatches.entries()) {
            tx.update(doc(db, 'products', pid), {
              stock: nextProd.stock,
              ...(nextProd.sizeStock ? { sizeStock: nextProd.sizeStock } : {}),
              updatedAt: now,
            });
          }

          cleanPatch.stockDeducted = true;
        }

        tx.update(orderRef, cleanPatch);
        return { ...order, ...cleanPatch };
      });

      if (order.phone) {
        const lookupPatch: Record<string, unknown> = { updatedAt: now };
        if (cleanPatch.paymentStatus !== undefined) lookupPatch.paymentStatus = cleanPatch.paymentStatus;
        if (cleanPatch.orderStatus !== undefined) lookupPatch.orderStatus = cleanPatch.orderStatus;
        if (cleanPatch.courierName !== undefined) lookupPatch.courierName = cleanPatch.courierName;
        if (cleanPatch.trackingNumber !== undefined) lookupPatch.trackingNumber = cleanPatch.trackingNumber;
        if (cleanPatch.estimatedDelivery !== undefined) {
          lookupPatch.estimatedDelivery = cleanPatch.estimatedDelivery;
        }
        const lookupKey = buildOrderLookupKey(order.id, order.phone);
        updateDoc(doc(db, 'orderLookups', lookupKey), lookupPatch).catch(() => {});
      }

      setOrders((prev) => prev.map((o) => (o.id === order.id ? updatedOrder : o)));
      if (productPatches.size > 0) {
        setProducts((prev) =>
          prev.map((p) => productPatches.get(p.id) || p)
        );
        showToast(`Updated order ${order.id} & deducted product stock`);
      } else {
        showToast(`Updated order ${order.id}`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleModerateReview = async (reviewId: string, status: ReviewStatus) => {
    const now = new Date().toISOString();
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'reviews', reviewId), { status, updatedAt: now });
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status, updatedAt: now } : r))
      );
      showToast(`Review marked ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      const { db, doc, deleteDoc } = await getFirebaseDb();
      await deleteDoc(doc(db, 'reviews', reviewId));
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  const handleDeleteRestockAlert = async (alertId: string) => {
    try {
      const { db, doc, deleteDoc } = await getFirebaseDb();
      await deleteDoc(doc(db, 'restockAlerts', alertId));
      setRestockAlerts((prev) => prev.filter((a) => a.id !== alertId));
      showToast('Restock alert removed');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `restockAlerts/${alertId}`);
    }
  };

  const handleUpdateMembership = async (
    membership: Membership,
    patch: Partial<Membership>
  ) => {
    const now = new Date().toISOString();
    const cleanPatch: Partial<Membership> = { updatedAt: now };
    if (patch.status !== undefined) cleanPatch.status = patch.status;
    if (patch.paymentStatus !== undefined) cleanPatch.paymentStatus = patch.paymentStatus;
    if (patch.activatedAt !== undefined) cleanPatch.activatedAt = patch.activatedAt;
    if (patch.expiresAt !== undefined) cleanPatch.expiresAt = patch.expiresAt;
    try {
      const { db, doc, runTransaction } = await getFirebaseDb();
      let assignedMemberNumber = membership.memberNumber;

      const updated = await runTransaction(db, async (tx) => {
        const membershipRef = doc(db, 'memberships', membership.id);
        const counterRef = doc(db, 'counters', 'membershipNumber');

        if (cleanPatch.status === 'active' && !assignedMemberNumber) {
          const counterSnap = await tx.get(counterRef);
          const currentNext = counterSnap.exists()
            ? Number((counterSnap.data() as { nextNumber?: number }).nextNumber)
            : 1;
          assignedMemberNumber =
            Number.isInteger(currentNext) && currentNext >= 1 ? currentNext : 1;
          cleanPatch.memberNumber = assignedMemberNumber;
          tx.set(counterRef, {
            nextNumber: assignedMemberNumber + 1,
            updatedAt: now,
          });
        }

        const nextRecord: Membership = { ...membership, ...cleanPatch };
        tx.update(membershipRef, cleanPatch);

        if (
          nextRecord.status === 'active' ||
          nextRecord.status === 'expired' ||
          nextRecord.status === 'cancelled'
        ) {
          const expiresAtMs = nextRecord.expiresAt
            ? new Date(nextRecord.expiresAt).getTime()
            : 0;
          const activeRecord: {
            userId: string;
            membershipId: string;
            memberNumber?: number;
            status: 'active' | 'expired' | 'cancelled';
            expiresAtMs: number;
            activatedAt?: string;
            expiresAt?: string;
            updatedAt: string;
          } = {
            userId: nextRecord.userId,
            membershipId: nextRecord.membershipId,
            status: nextRecord.status,
            expiresAtMs: Number.isFinite(expiresAtMs)
              ? Math.max(0, Math.round(expiresAtMs))
              : 0,
            updatedAt: now,
          };
          if (nextRecord.memberNumber) {
            activeRecord.memberNumber = nextRecord.memberNumber;
          }
          if (nextRecord.activatedAt) activeRecord.activatedAt = nextRecord.activatedAt;
          if (nextRecord.expiresAt) activeRecord.expiresAt = nextRecord.expiresAt;
          tx.set(doc(db, 'activeMemberships', nextRecord.userId), activeRecord);
        }

        return nextRecord;
      });

      setMemberships((prev) =>
        prev.map((m) => (m.id === membership.id ? updated : m))
      );
      showToast(`Updated membership ${membership.membershipId}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `memberships/${membership.id}`);
    }
  };

  const handleSaveCoupon = async (coupon: Coupon) => {
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'coupons', coupon.code), coupon);
      setCoupons((prev) => [coupon, ...prev.filter((c) => c.code !== coupon.code)]);
      showToast(`Saved coupon ${coupon.code}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `coupons/${coupon.code}`);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    try {
      const { db, doc, deleteDoc } = await getFirebaseDb();
      await deleteDoc(doc(db, 'coupons', code));
      setCoupons((prev) => prev.filter((c) => c.code !== code));
      showToast(`Deleted coupon ${code}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `coupons/${code}`);
    }
  };

  const handleSaveSettings = async (nextSettings: SiteSettings) => {
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'settings', 'global'), nextSettings);
      setSettings(nextSettings);
      showToast('Website settings updated live');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/global');
    }
  };

  const handleSeedCatalog = async () => {
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      for (const p of INITIAL_PRODUCTS) {
        await setDoc(doc(db, 'products', p.id), p);
      }
      await setDoc(doc(db, 'settings', 'global'), settings);
      try {
        localStorage.removeItem('vv_deleted_seed_ids');
      } catch {
        // ignore storage errors
      }
      setProducts((prev) => {
        const seedIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));
        const customProducts = prev.filter((p) => !seedIds.has(p.id));
        return [...INITIAL_PRODUCTS, ...customProducts];
      });
      showToast('Default VALOREVITAE catalog synced to Firestore');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const activeSelectedProduct = selectedProduct
    ? products.find((p) => p.id === selectedProduct.id) || selectedProduct
    : null;

  const productRatings = useMemo(() => {
    const sums: Record<string, { total: number; count: number }> = {};
    for (const r of reviews) {
      if ((r.status || 'approved') !== 'approved') continue;
      if (!sums[r.productId]) {
        sums[r.productId] = { total: 0, count: 0 };
      }
      sums[r.productId].total += r.rating;
      sums[r.productId].count += 1;
    }
    const result: Record<string, { avg: number; count: number }> = {};
    for (const [pid, entry] of Object.entries(sums)) {
      if (entry.count > 0) {
        result[pid] = {
          avg: Number((entry.total / entry.count).toFixed(1)),
          count: entry.count,
        };
      }
    }
    return result;
  }, [reviews]);

  const relatedProducts = useMemo(() => {
    if (!activeSelectedProduct) return [];
    const others = products.filter((p) => p.id !== activeSelectedProduct.id);
    const chosen: Product[] = [];
    const seen = new Set<string>();
    if (Array.isArray(activeSelectedProduct.matchingProductIds)) {
      for (const mid of activeSelectedProduct.matchingProductIds) {
        const match = others.find((p) => p.id === mid);
        if (match && !seen.has(match.id)) {
          chosen.push(match);
          seen.add(match.id);
        }
      }
    }
    for (const p of others) {
      if (chosen.length >= 3) break;
      if (p.category === activeSelectedProduct.category && !seen.has(p.id)) {
        chosen.push(p);
        seen.add(p.id);
      }
    }
    for (const p of others) {
      if (chosen.length >= 3) break;
      if (!seen.has(p.id)) {
        chosen.push(p);
        seen.add(p.id);
      }
    }
    return chosen.slice(0, 3);
  }, [activeSelectedProduct, products]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2EA] text-[#111111]">
      <Navbar
        currentRoute={route}
        settings={settings}
        products={products}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isAdmin={isAdmin}
        isMember={isMember}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => navigate('shop')}
        onViewProduct={handleViewProduct}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' ? (
          <HomePage
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            productRatings={productRatings}
            approvedReviews={reviews.filter(
              (r) => (r.status || 'approved') === 'approved' && r.verifiedBuyer === true
            )}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onNavigate={navigate}
            onSubscribeNewsletter={handleSubscribeNewsletter}
          />
        ) : (
          <Suspense fallback={<RouteLoadingFallback />}>

        {route === 'shop' && (
          <CatalogPage
            key={route}
            title="The Complete Collection"
            subtitle="Contemporary casualwear and limited-release Signature Collection tailoring for men and women."
            categoryFilter="all"
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            productRatings={productRatings}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onOpenMembership={() => navigate('membership')}
            onGoToNewsletter={navigateToNewsletter}
          />
        )}

        {route === 'collections' && (
          <SignatureCollectionPage
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            productRatings={productRatings}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onSubscribeWaitlist={async (email) => {
              await handleSubscribeNewsletter(email);
            }}
            onNavigate={navigate}
            onGoToNewsletter={navigateToNewsletter}
          />
        )}

        {route === 'men' && (
          <CatalogPage
            key={route}
            title="Men's Exclusive Collection"
            subtitle="Structured collars, breathable cotton-linen checks, and refined casualwear priced at ₹1,500."
            categoryFilter="men"
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            productRatings={productRatings}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onOpenMembership={() => navigate('membership')}
            onGoToNewsletter={navigateToNewsletter}
          />
        )}

        {route === 'women-exclusive' && (
          <WomenComingSoonPage
            settings={settings}
            onSubscribeWaitlist={handleSubscribeNewsletter}
            onNavigate={navigate}
          />
        )}

        {route === 'new-arrivals' && (
          <CatalogPage
            key={route}
            title="New Arrivals"
            subtitle="The newest pieces released from the VALOREVITAE atelier."
            categoryFilter="new"
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            productRatings={productRatings}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onOpenMembership={() => navigate('membership')}
            onGoToNewsletter={navigateToNewsletter}
          />
        )}

        {route === 'product' && activeSelectedProduct && (
          <ProductDetailPage
            product={activeSelectedProduct}
            relatedProducts={relatedProducts}
            reviews={reviews.filter((r) => r.productId === activeSelectedProduct.id)}
            productRatings={productRatings}
            user={user}
            settings={settings}
            isWishlisted={wishlist.includes(activeSelectedProduct.id)}
            isMember={isMember}
            wishlist={wishlist}
            onBack={() =>
              navigate(activeSelectedProduct.subcategory === 'Signature Collection' ? 'collections' : 'shop')
            }
            onSignIn={handleSignIn}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onViewProduct={handleViewProduct}
            onOpenMembership={() => navigate('membership')}
            onSubmitReview={handleSubmitReview}
            onSubscribeRestock={handleSubscribeRestock}
          />
        )}

        {route === 'product' && !activeSelectedProduct && (
          <div className="mx-auto max-w-xl px-6 py-24 text-center space-y-4">
            <h1 className="font-editorial text-3xl font-medium">Piece Not Selected</h1>
            <p className="text-sm text-[#292929]/75">
              Please select a garment from our collection to view details and tailoring notes.
            </p>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              Browse Collection
            </button>
          </div>
        )}

        {route === 'membership' && (
          <MembershipPage
            user={user}
            products={products}
            activeMembership={activeMembership}
            pendingMembership={pendingMembership}
            settings={settings}
            onSignIn={handleSignIn}
            onSubmitEnrollment={handleSubmitMembership}
            onGoToAccount={() => navigate('account')}
          />
        )}

        {route === 'membership-verify' && (
          <div className="mx-auto max-w-lg px-6 py-20 text-center space-y-5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Privilege Verification
            </p>
            <h1 className="font-editorial text-4xl font-medium">
              VALOREVITAE Membership Verification
            </h1>
            {verifyMembershipId && (
              <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/75 tabular-nums">
                Card Reference: <strong>{verifyMembershipId}</strong>
              </p>
            )}
            {!user ? (
              <div className="border border-[#111111]/12 bg-[#ECE6DA]/60 p-6 space-y-4">
                <p className="text-sm text-[#292929]/80">
                  Sign in with your VALOREVITAE account to verify membership credentials.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  Sign In to Verify
                </button>
              </div>
            ) : (
              <div className="border border-[#C5A46D]/60 bg-[#111111] text-[#F6F2EA] p-6 space-y-3">
                <p className="text-xs uppercase tracking-[0.2em] text-[#D4B77E] font-medium">
                  {activeMembership
                    ? 'Active Privilege Member'
                    : pendingMembership
                    ? 'Verification Pending'
                    : 'No Active Membership Found'}
                </p>
                <p className="text-sm text-[#F6F2EA]/80">
                  {activeMembership
                    ? `Confirmed for ${activeMembership.customerName} (${activeMembership.membershipId}).`
                    : pendingMembership
                    ? `Request ${pendingMembership.membershipId} is awaiting payment verification.`
                    : 'Enroll in VALOREVITAE Privilege Membership to activate benefits.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(activeMembership || pendingMembership ? 'account' : 'membership')}
                  className="mt-2 bg-[#C5A46D] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#111111] font-semibold hover:bg-[#D4B77E] cursor-pointer luxury-transition"
                >
                  {activeMembership || pendingMembership ? 'Open My Account' : 'View Privilege Club'}
                </button>
              </div>
            )}
          </div>
        )}

        {route === 'checkout' && (
          <CheckoutPage
            user={user}
            items={cart}
            products={products}
            savedAddresses={savedAddresses}
            isMember={isMember}
            settings={settings}
            appliedCoupon={appliedCoupon}
            onSignIn={handleSignIn}
            onContinueAsGuest={handleContinueAsGuest}
            onLinkGoogleAccount={handleLinkGoogleAccount}
            onTrackOrder={(orderId) => {
              setLookupInitialOrderId(orderId);
              navigate('track-order');
            }}
            onPlaceOrder={handlePlaceOrder}
            onSubmitOrderUtr={handleSubmitOrderUtr}
            onContinueShopping={() => navigate('shop')}
            onViewOrders={() => navigate('account')}
            onOpenMembership={() => navigate('membership')}
          />
        )}

        {route === 'track-order' && (
          <OrderLookupPage
            settings={settings}
            initialOrderId={lookupInitialOrderId}
            onNavigate={navigate}
          />
        )}

        {(route === 'account' || route === 'wishlist') && (
          <AccountPage
            user={user}
            orders={orders}
            memberships={memberships}
            products={products}
            wishlist={wishlist}
            savedAddresses={savedAddresses}
            userBirthday={userBirthday}
            settings={settings}
            isAdmin={isAdmin}
            initialTab={route === 'wishlist' ? 'wishlist' : 'membership'}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCancelOrder={handleCancelOrder}
            onReorder={handleReorder}
            onSaveAddresses={handleSaveAddresses}
            onSaveBirthday={handleSaveBirthday}
            onToggleWhatsappConsent={handleToggleWhatsappConsent}
            onViewProduct={handleViewProduct}
            onNavigate={(nextRoute) => {
              if (nextRoute === 'membership-verify') setVerifyMembershipId('');
              navigate(nextRoute);
            }}
          />
        )}

        {route === 'about' && <AboutPage settings={settings} />}

        {route === 'contact' && (
          <ContactPage settings={settings} onSubmitInquiry={handleSubmitInquiry} />
        )}

        {route === 'faq' && (
          <FaqPage settings={settings} onNavigate={navigate} />
        )}

        {route === 'not-found' && (
          <NotFoundPage onNavigate={navigate} />
        )}

        {route === 'shipping' && (
          <PolicyPage
            kicker="Client Care · Policy Draft"
            title="Shipping Policy"
            notice="Draft Policy Notice: Replace the bracketed placeholders ([BUSINESS NAME], [ADDRESS], [PHONE], [EMAIL], [DELIVERY DAYS], etc.) with your final business details. This template is provided as a starting draft and must be reviewed and approved by a qualified legal professional before publishing."
            items={[
              {
                heading: '1. Dispatch & Processing Time',
                body: 'Orders placed with [BUSINESS NAME] are processed and dispatched from [ADDRESS] within [DISPATCH DAYS] business days (excluding Sundays and public holidays) after payment is verified or Cash on Delivery (if enabled) is confirmed via WhatsApp.',
              },
              {
                heading: '2. Estimated Delivery Window',
                body: 'We ship across India through verified courier partners. Standard delivery typically takes [DELIVERY DAYS] business days depending on your PIN code and serviceability. Remote areas may require additional transit time.',
              },
              {
                heading: '3. Shipping Charges',
                body: `Standard shipping is ₹${settings.standardShippingFee} on orders below ₹${settings.freeShippingThreshold}. Complimentary delivery applies on orders of ₹${settings.freeShippingThreshold} or above, and on eligible orders placed under an active VALOREVITAE Privilege Membership.`,
              },
              {
                heading: '4. Tracking & Failed Delivery Attempts',
                body: 'Once dispatched, tracking details are updated in your account and shared via WhatsApp/email. If a parcel cannot be delivered after [MAX ATTEMPTS] courier attempts due to an incorrect address or unavailability, it may be returned to origin and re-shipping charges may apply.',
              },
              {
                heading: '5. Damaged Packages & Shipping Support',
                body: 'If your parcel arrives visibly damaged or tampered with, please record an unboxing video and contact us within 24 hours at [EMAIL] or [PHONE] before removing garment tags.',
              },
            ]}
          />
        )}

        {route === 'returns' && (
          <PolicyPage
            kicker="Client Care · Policy Draft"
            title="Returns & Refunds"
            notice="Draft Policy Notice: Replace bracketed placeholders ([BUSINESS NAME], [RETURN DAYS], [REFUND DAYS], [PHONE], [EMAIL], [ADDRESS]) with your finalized terms. This draft must be reviewed and approved by a qualified legal professional before live use."
            items={[
              {
                heading: '1. Return & Exchange Eligibility',
                body: 'You may request a return or size exchange within [RETURN DAYS] days of delivery. Returned garments must be unused, unwashed, free of perfume/stains, and returned in original packaging with all tags, labels, and woven crests intact.',
              },
              {
                heading: '2. Non-Returnable Items',
                body: 'For hygiene and exclusivity reasons, altered garments, items marked Final Sale, and Privilege Membership fees (once activated) are not eligible for return or refund, except where required under applicable Indian consumer law.',
              },
              {
                heading: '3. How to Request a Return or Exchange',
                body: 'Message us on WhatsApp at [PHONE] or email [EMAIL] with your Order ID, reason for return, and clear photos of the garment and tags. Once approved, return pickup or self-ship instructions to [ADDRESS] will be shared.',
              },
              {
                heading: '4. Inspection & Refund Timeline',
                body: 'After the returned garment passes quality inspection, approved refunds are initiated within [REFUND DAYS] business days to your original payment method (or bank/UPI account for COD orders). Bank settlement times may vary.',
              },
              {
                heading: '5. Defective or Incorrect Items',
                body: 'If you receive a wrong size, wrong product, or manufacturing defect, notify [BUSINESS NAME] within 48 hours of delivery with photos/unboxing video so we can arrange a replacement or refund at no extra cost.',
              },
            ]}
          />
        )}

        {route === 'privacy' && (
          <PolicyPage
            kicker="Legal · Policy Draft"
            title="Privacy Policy"
            notice="Draft Policy Notice: Replace bracketed placeholders ([BUSINESS NAME], [ADDRESS], [PHONE], [EMAIL], [GRIEVANCE OFFICER NAME]) with your finalized business details. This template is intended as a first draft for Indian DPDP Act / IT Rules readiness and must be reviewed by a qualified legal professional."
            items={[
              {
                heading: '1. Information We Collect',
                body: '[BUSINESS NAME] ("we", "our") collects personal details you provide directly—such as your name, email address, phone/WhatsApp number, shipping address, city, state, PIN code, order history, wishlist, product reviews, and contact inquiries—when you browse or shop on https://valorevitae.vercel.app.',
              },
              {
                heading: '2. How We Use Your Information',
                body: 'We use your data solely to process and deliver orders, verify payments manually, provide WhatsApp/email customer support, manage Privilege Memberships, prevent fraud or spam (including Firebase App Check / reCAPTCHA v3), and send newsletter updates when you opt in.',
              },
              {
                heading: '3. Payments & Security',
                body: 'We do not store full debit/credit card numbers, CVVs, or banking passwords on our servers. All customer account data is stored in Firebase Firestore with access restricted to the account owner and authorized administrators.',
              },
              {
                heading: '4. Cookies, Local Storage & Third-Party Services',
                body: 'We use browser storage to maintain your shopping bag, wishlist, and session state. We rely on trusted service providers (such as Google Firebase for authentication/database, reCAPTCHA v3 for spam protection, and Indian courier partners for delivery) solely to operate the storefront.',
              },
              {
                heading: '5. Your Rights & WhatsApp Consent',
                body: 'You may update your saved addresses, opt out of WhatsApp notifications anytime in your account portal, or request access/correction/deletion of your personal data by emailing [EMAIL].',
              },
              {
                heading: '6. Grievance Officer & Contact (India)',
                body: 'In accordance with applicable Indian laws (including the Information Technology Act, 2000 and DPDP Act principles), privacy requests may be addressed to:\nGrievance Officer: [GRIEVANCE OFFICER NAME]\nBusiness: [BUSINESS NAME]\nAddress: [ADDRESS]\nEmail: [EMAIL]\nPhone: [PHONE]',
              },
            ]}
          />
        )}

        {route === 'terms' && (
          <PolicyPage
            kicker="Legal · Policy Draft"
            title="Terms & Conditions"
            notice="Draft Policy Notice: Replace bracketed placeholders ([BUSINESS NAME], [ADDRESS], [PHONE], [EMAIL], [CITY/STATE], [GSTIN]) with your finalized legal details. This draft must be reviewed and approved by a qualified legal professional before publishing."
            items={[
              {
                heading: '1. Storefront Overview',
                body: 'These Terms & Conditions govern your use of https://valorevitae.vercel.app, operated by [BUSINESS NAME], located at [ADDRESS]. By placing an order or creating an account, you agree to these terms.',
              },
              {
                heading: '2. Product Details, Pricing & Taxes',
                body: 'All prices are listed in Indian Rupees (INR). Applicable GST ([GSTIN]) and shipping charges are displayed at checkout. While we strive for photographic accuracy, slight variations in color or weave may appear across screens and dye lots.',
              },
              {
                heading: '3. Orders & Manual Payment Verification',
                body: 'Placing an order creates a pending order request. Orders are never marked paid automatically; payment is verified manually by our team and confirmed via WhatsApp. [BUSINESS NAME] reserves the right to cancel any order in case of stock unavailability, pricing error, or unverified payment.',
              },
              {
                heading: '4. Privilege Membership & Coupons',
                body: 'Privilege Membership benefits activate only after verified payment confirmation. Promotional coupons are subject to minimum order value, active validity, stackability rules, and a single-use limit per customer unless expressly stated otherwise.',
              },
              {
                heading: '5. Intellectual Property',
                body: 'All brand marks, photography, garment designs, crests, text, and layouts on this site belong to [BUSINESS NAME] and may not be reproduced or used commercially without written permission.',
              },
              {
                heading: '6. Limitation of Liability & Governing Law',
                body: 'To the fullest extent permitted by law, [BUSINESS NAME] is not liable for indirect or consequential damages arising from site use or courier delays beyond reasonable control. These terms are governed by the laws of India, with exclusive jurisdiction in the courts of [CITY/STATE]. For queries, contact [EMAIL] or [PHONE].',
              },
            ]}
          />
        )}

        {route === 'admin' && (
          <AdminDashboardPage
            isAdmin={isAdmin}
            products={products}
            orders={orders}
            memberships={memberships}
            coupons={coupons}
            subscribers={subscribers}
            inquiries={inquiries}
            reviews={reviews}
            restockAlerts={restockAlerts}
            settings={settings}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrder={handleUpdateOrder}
            onUpdateMembership={handleUpdateMembership}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onModerateReview={handleModerateReview}
            onDeleteReview={handleDeleteReview}
            onDeleteRestockAlert={handleDeleteRestockAlert}
            onSaveSettings={handleSaveSettings}
            onSeedCatalog={handleSeedCatalog}
          />
        )}
          </Suspense>
        )}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      <FloatingSupport
        settings={settings}
        onNavigateContact={() => navigate('contact')}
        hidden={route === 'checkout' || route === 'product' || cartOpen}
        liftOnMobile={route === 'product'}
      />

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
        isOpen={cartOpen}
        items={cart}
        products={products}
        isMember={isMember}
        isSignedIn={Boolean(user)}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onClose={() => setCartOpen(false)}
        onBrowseCollection={() => navigate('shop')}
        onUpdateQty={(idx, delta) => {
          const item = cart[idx];
          if (!item) return;
          const prod = products.find((p) => p.id === item.productId);
          const rawAvail = prod
            ? prod.sizeStock && typeof prod.sizeStock[item.size] === 'number'
              ? prod.sizeStock[item.size]
              : prod.stock
            : MAX_ITEM_QUANTITY;
          const maxAvail = Math.min(rawAvail, MAX_ITEM_QUANTITY);
          const nextQty = item.quantity + delta;
          if (delta > 0 && maxAvail > 0 && nextQty > maxAvail) {
            showToast(
              rawAvail > MAX_ITEM_QUANTITY
                ? `Maximum ${MAX_ITEM_QUANTITY} units per item allowed per order`
                : `Only ${maxAvail} available in size ${item.size}`
            );
            setCart((prev) =>
              prev.map((entry, i) => (i === idx ? { ...entry, quantity: maxAvail } : entry))
            );
            return;
          }
          setCart((prev) =>
            prev
              .map((entry, i) => (i === idx ? { ...entry, quantity: entry.quantity + delta } : entry))
              .filter((entry) => entry.quantity > 0)
          );
        }}
        onUpdateSize={(idx, size) => {
          const target = cart[idx];
          if (!target || target.size === size) return;
          const prod = products.find((p) => p.id === target.productId);
          if (prod && !prod.sizes.includes(size)) {
            showToast(`Size ${size} is unavailable for this piece`);
            return;
          }
          const rawAvail = prod
            ? prod.sizeStock && typeof prod.sizeStock[size] === 'number'
              ? prod.sizeStock[size]
              : prod.stock
            : MAX_ITEM_QUANTITY;
          const maxAvail = Math.min(rawAvail, MAX_ITEM_QUANTITY);
          if (maxAvail <= 0) {
            showToast(`Size ${size} is currently out of stock`);
            return;
          }
          setCart((prev) => {
            const currentTarget = prev[idx];
            if (!currentTarget || currentTarget.size === size) return prev;
            const dupIdx = prev.findIndex(
              (item, i) =>
                i !== idx &&
                item.productId === currentTarget.productId &&
                item.color === currentTarget.color &&
                item.size === size
            );
            if (dupIdx >= 0) {
              return prev
                .map((item, i) =>
                  i === dupIdx
                    ? { ...item, quantity: Math.min(maxAvail, item.quantity + currentTarget.quantity) }
                    : item
                )
                .filter((_, i) => i !== idx);
            }
            return prev.map((item, i) =>
              i === idx ? { ...item, size, quantity: Math.min(maxAvail, item.quantity) } : item
            );
          });
        }}
        onRemoveItem={(idx) => setCart((prev) => prev.filter((_, i) => i !== idx))}
        onApplyCoupon={handleApplyCoupon}
        onClearCoupon={() => setAppliedCoupon(null)}
            onProceedCheckout={() => {
              setCartOpen(false);
              navigate('checkout');
            }}
            onOpenMembership={() => navigate('membership')}
          />
        </Suspense>
      )}

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            open={authModalOpen}
            initialError={authRedirectError}
            onClose={() => {
              setAuthModalOpen(false);
              setAuthRedirectError(null);
            }}
            onSuccess={() => {
              setAuthModalOpen(false);
              setAuthRedirectError(null);
              showToast('Signed in to VALOREVITAE');
            }}
          />
        </Suspense>
      )}

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 bg-[#111111] border border-[#C5A46D]/60 px-5 py-3 text-xs tracking-[0.14em] uppercase text-[#F6F2EA] shadow-2xl animate-vv-fade"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
