import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_SETTINGS,
  formatMembershipDuration,
  generateSafeId,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  isMembershipActive,
  MAX_ITEM_QUANTITY,
  optimizeLocalImageUrl,
} from './data/seed';
import {
  ADMIN_EMAIL,
  getFirebaseAuth,
  getFirebaseDb,
  handleFirestoreError,
  hasLikelyAuthSession,
  logFirestoreError,
  OperationType,
  setAuthSessionHint,
} from './lib/firebase';
import { isSafeHttpUrl } from './lib/socialLinks';
import {
  AppRoute,
  CartItem,
  ContactInquiry,
  Coupon,
  FitFeedback,
  Membership,
  NewsletterSubscriber,
  Order,
  PaymentMethod,
  Product,
  ProductReview,
  SavedAddress,
  SiteSettings,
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

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-[11px] uppercase tracking-[0.28em] text-[#7A5E2C]">
        VALOREVITAE
      </p>
      <div className="mt-4 h-[1px] w-24 bg-[#111111]/15 overflow-hidden">
        <div className="h-full w-1/2 bg-[#C5A46D] animate-pulse" />
      </div>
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
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#membership-verify')) {
      return 'membership-verify';
    }
    return 'home';
  });
  const [verifyMembershipId, setVerifyMembershipId] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#membership-verify')) {
      const q = window.location.hash.split('?')[1] || '';
      return new URLSearchParams(q).get('id') || '';
    }
    return '';
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email === ADMIN_EMAIL
  );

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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
      const { db, collection, doc, getDoc, getDocs, limit, query } = dbBundle;
      const removedIds = new Set([
        'vv-sandstone-linen-overshirt',
        'vv-obsidian-tailored-trousers',
      ]);

      const [productsRes, reviewsRes, settingsRes] = await Promise.allSettled([
        getDocs(query(collection(db, 'products'), limit(100))),
        getDocs(query(collection(db, 'reviews'), limit(100))),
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
          });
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

  // Dynamic page titles & Product structured data for SEO
  useEffect(() => {
    const existingScript = document.getElementById('vv-product-ld');
    if (route === 'product' && selectedProduct) {
      document.title = `${selectedProduct.name} | VALOREVITAE`;
      const effectivePrice =
        selectedProduct.discountPrice && selectedProduct.discountPrice < selectedProduct.price
          ? selectedProduct.discountPrice
          : selectedProduct.price;
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProduct.name,
        description: selectedProduct.description,
        image: selectedProduct.images[0] || '',
        brand: {
          '@type': 'Brand',
          name: 'VALOREVITAE',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: effectivePrice,
          availability:
            selectedProduct.stock > 0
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
        home: 'VALOREVITAE — Luxury Fashion Atelier',
        shop: 'Complete Collection — VALOREVITAE',
        men: "Men's Collection — VALOREVITAE",
        'women-exclusive': 'Woman Exclusive · Coming Soon — VALOREVITAE',
        'new-arrivals': 'New Arrivals — VALOREVITAE',
        collections: 'Signature Collection — VALOREVITAE',
        product: 'Collection Piece — VALOREVITAE',
        membership: 'Privilege Membership — VALOREVITAE',
        'membership-verify': 'Verify Membership — VALOREVITAE',
        checkout: 'Secure Checkout — VALOREVITAE',
        account: 'My Account — VALOREVITAE',
        wishlist: 'Wishlist — VALOREVITAE',
        about: 'Brand Philosophy — VALOREVITAE',
        contact: 'Client Care & Contact — VALOREVITAE',
        faq: 'FAQ — VALOREVITAE',
        shipping: 'Shipping Policy — VALOREVITAE',
        returns: 'Returns & Refunds — VALOREVITAE',
        privacy: 'Privacy Policy — VALOREVITAE',
        terms: 'Terms & Conditions — VALOREVITAE',
        admin: 'Admin Dashboard — VALOREVITAE',
      };
      document.title = routeTitles[route] || 'VALOREVITAE — Luxury Fashion Atelier';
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
          if (result?.user) {
            setAuthSessionHint(true);
            setAuthRedirectError(null);
            showToast('Signed in to VALOREVITAE');
          }
        })
        .catch((err: unknown) => {
          console.error('Redirect auth completion error:', err);
          const code = (err as { code?: string })?.code;
          if (code === 'auth/no-auth-event' || code === 'auth/null-user') {
            return;
          }
          const message =
            code === 'auth/unauthorized-domain'
              ? `Domain "${window.location.hostname}" is not authorized for Google Sign-In.`
              : code === 'auth/account-exists-with-different-credential'
              ? 'An account already exists with this email using Email & Password.'
              : `Google redirect sign-in could not complete${code ? ` (${code})` : ''}. Try the alternate Google sign-in button or Email & Password below.`;
          setAuthRedirectError(message);
          setAuthModalOpen(true);
          showToast('Google sign-in needs attention');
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

  // Load user-scoped & admin-scoped Firestore data
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setMemberships([]);
      setSavedAddresses([]);
      return;
    }

    async function loadAuthedData() {
      if (!user) return;
      const { db, collection, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } =
        await getFirebaseDb();
      const adminFlag = Boolean(user.emailVerified && user.email === ADMIN_EMAIL);

      const logCollectionError = (err: unknown, op: OperationType, path: string) => {
        try {
          handleFirestoreError(err, op, path);
        } catch {
          // Structured error already logged by handleFirestoreError; keep remaining queries resilient
        }
      };

      const profileTask = (async () => {
        try {
          const uRef = doc(db, 'users', user.uid);
          const uSnap = await getDoc(uRef);
          if (!uSnap.exists()) {
            const now = new Date().toISOString();
            await setDoc(uRef, {
              uid: user.uid,
              email: (user.email || '').slice(0, 200),
              displayName: (user.displayName || 'Customer').slice(0, 120),
              phone: '',
              whatsappNumber: '',
              whatsappConsent: false,
              addresses: [],
              wishlist,
              role: 'customer',
              createdAt: now,
              updatedAt: now,
            });
          } else {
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

      const membershipsTask = (async () => {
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
                  nSnap.docs.map((d) => ({ id: d.id, ...(d.data() as { email: string; createdAt: string }) }))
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
          ]
        : [];

      await Promise.allSettled([profileTask, ordersTask, membershipsTask, ...adminTasks]);
    }

    loadAuthedData().catch((err) => {
      console.error('Data load error:', err);
    });
  }, [authReady, user]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    setAuthModalOpen(true);
    ensureAuthInitialized();
  };

  const handleSignOut = async () => {
    const [{ auth }, { signOut }] = await Promise.all([
      getFirebaseAuth(),
      import('firebase/auth'),
    ]);
    await signOut(auth);
    setAuthSessionHint(false);
    showToast('Signed out');
    navigate('home');
  };

  const handleToggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    const next = exists
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId].slice(0, 100);
    setWishlist(next);
    if (user) {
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
    navigate('product');
  };

  const handleApplyCoupon = async (code: string): Promise<string | null> => {
    if (cart.length === 0) {
      return 'Add items to your bag before applying a coupon.';
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode || !/^[a-zA-Z0-9_-]{1,40}$/.test(normalizedCode)) {
      return 'Please enter a valid coupon code.';
    }
    // Check Firestore first, fallback to initial
    let coupon: Coupon | undefined;
    try {
      const { db, doc, getDoc } = await getFirebaseDb();
      const snap = await getDoc(doc(db, 'coupons', normalizedCode));
      if (snap.exists()) {
        coupon = snap.data() as Coupon;
      }
    } catch {
      // ignore
    }
    if (!coupon) {
      coupon = coupons.find((c) => c.code === normalizedCode);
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
    const id = generateSafeId('rev');
    const now = new Date().toISOString();
    const review: ProductReview = {
      id,
      productId: cleanProductId,
      userId: user.uid,
      authorName: (user.displayName || user.email?.split('@')[0] || 'Client').trim().slice(0, 100) || 'Client',
      rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
      fitRating,
      comment: cleanComment,
      createdAt: now,
    };
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'reviews', id), review);
      setReviews((prev) => [review, ...prev]);
      showToast('Thank you for sharing your fit review');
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
    if (cart.length > 40) {
      throw new Error('You can order up to 40 different items per order.');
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
      !/^\d{10}$/.test(cleanPhone) ||
      !cleanAddress ||
      !cleanCity ||
      !cleanState ||
      !/^\d{6}$/.test(cleanPin)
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

    const subtotal = verifiedItems.reduce((s, i) => s + i.price * i.quantity, 0);
    if (!Number.isFinite(subtotal) || subtotal <= 0 || subtotal > 5000000) {
      throw new Error('Your order total is outside the allowed range.');
    }
    const eligibleSubtotal = verifiedItems
      .filter((i) => i.membershipEligible)
      .reduce((s, i) => s + i.price * i.quantity, 0);
    const membershipDiscount = isMember
      ? Math.round(eligibleSubtotal * (settings.membershipDiscountPercent / 100))
      : 0;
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
    const shippingFee =
      isMember || subtotal >= settings.freeShippingThreshold
        ? 0
        : settings.standardShippingFee;
    const total = Math.max(0, subtotal - membershipDiscount - couponDiscount + shippingFee);
    const id = generateSafeId('VV-ORD');
    const now = new Date().toISOString();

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
      deliveryInstructions: payload.deliveryInstructions.trim().slice(0, 400),
      items: verifiedItems.map((i) => ({
        productId: i.productId,
        name: i.name.slice(0, 140),
        image: i.image.slice(0, 500),
        price: Number(i.price),
        size: i.size.slice(0, 20),
        color: i.color.slice(0, 60),
        quantity: Math.round(Number(i.quantity)),
      })),
      subtotal,
      membershipDiscount,
      couponCode: couponEligible && appliedCoupon ? appliedCoupon.code : '',
      couponDiscount,
      shippingFee,
      total,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      paymentReference: (payload.paymentReference || '').trim().slice(0, 120),
      orderStatus: 'placed',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const { db, doc, setDoc, updateDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'orders', id), order);
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setAppliedCoupon(null);
      if (payload.saveAddress) {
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
      return order;
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `orders/${id}`);
      throw new Error(
        "We couldn't place your order. Please try again or message us on WhatsApp."
      );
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

  const handleSubmitMembership = async (data: {
    customerName: string;
    phone: string;
    email: string;
    whatsappNumber: string;
    whatsappConsent: boolean;
    paymentMethod: PaymentMethod;
    paymentReference?: string;
  }): Promise<Membership> => {
    if (!user) throw new Error('Please sign in first.');
    const cleanName = data.customerName.trim().slice(0, 120);
    const cleanEmail = data.email.trim().slice(0, 200);
    const cleanPhone = data.phone.replace(/\D/g, '').slice(0, 10);
    const cleanWhatsapp = data.whatsappNumber.replace(/\D/g, '').slice(0, 10);
    if (
      !cleanName ||
      !EMAIL_REGEX.test(cleanEmail) ||
      !/^\d{10}$/.test(cleanPhone) ||
      !/^\d{10}$/.test(cleanWhatsapp)
    ) {
      throw new Error('Please provide valid name, email, and 10-digit mobile & WhatsApp numbers.');
    }
    const id = generateSafeId('VV-PRIV');
    const now = new Date().toISOString();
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
      paymentReference: (data.paymentReference || '').trim().slice(0, 120),
      paymentStatus: 'pending',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'memberships', id), record);
      setMemberships((prev) => [record, ...prev]);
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

  const handleSubscribeNewsletter = async (email: string) => {
    const cleanEmail = email.trim().slice(0, 200);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    const id = generateSafeId('sub');
    try {
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'newsletter', id), {
        email: cleanEmail,
        createdAt: new Date().toISOString(),
      });
      showToast('Subscribed to VALOREVITAE dispatches');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `newsletter/${id}`);
      throw new Error("We couldn't save your email right now. Please try again.");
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
      const { db, doc, setDoc } = await getFirebaseDb();
      await setDoc(doc(db, 'inquiries', id), {
        id,
        name: cleanName,
        email: cleanEmail,
        phone: data.phone.trim().slice(0, 30),
        message: cleanMessage,
        createdAt: new Date().toISOString(),
      });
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
    try {
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'orders', order.id), cleanPatch);
      const updated = { ...order, ...cleanPatch };
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      showToast(`Updated order ${order.id}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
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
      const { db, doc, updateDoc } = await getFirebaseDb();
      await updateDoc(doc(db, 'memberships', membership.id), cleanPatch);
      const updated = { ...membership, ...cleanPatch };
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
      for (const c of INITIAL_COUPONS) {
        await setDoc(doc(db, 'coupons', c.code), c);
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2EA] text-[#111111]">
      <Navbar
        currentRoute={route}
        settings={settings}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isAdmin={isAdmin}
        isMember={isMember}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => navigate('shop')}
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
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
          />
        )}

        {route === 'collections' && (
          <SignatureCollectionPage
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
            onSubscribeWaitlist={handleSubscribeNewsletter}
            onNavigate={navigate}
          />
        )}

        {route === 'men' && (
          <CatalogPage
            key={route}
            title="Men's Collection"
            subtitle="Structured collars, breathable cotton-linen checks, and refined casualwear priced at ₹1,500."
            categoryFilter="men"
            products={products}
            settings={settings}
            wishlist={wishlist}
            isMember={isMember}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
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
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
            onViewProduct={handleViewProduct}
          />
        )}

        {route === 'product' && activeSelectedProduct && (
          <ProductDetailPage
            product={activeSelectedProduct}
            relatedProducts={products.filter((p) => p.id !== activeSelectedProduct.id)}
            reviews={reviews.filter((r) => r.productId === activeSelectedProduct.id)}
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
            onSubscribeRestock={handleSubscribeNewsletter}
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
              className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] cursor-pointer"
            >
              Browse Collection
            </button>
          </div>
        )}

        {route === 'membership' && (
          <MembershipPage
            user={user}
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
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A5E2C]">
              Privilege Verification
            </p>
            <h1 className="font-editorial text-4xl font-medium">
              VALOREVITAE Membership Verification
            </h1>
            {verifyMembershipId && (
              <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/70 tabular-nums">
                Card Reference: <strong>{verifyMembershipId}</strong>
              </p>
            )}
            {!user ? (
              <div className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 space-y-4">
                <p className="text-sm text-[#292929]/80">
                  Sign in with your VALOREVITAE account to verify membership credentials.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] cursor-pointer"
                >
                  Sign In to Verify
                </button>
              </div>
            ) : (
              <div className="border border-[#C5A46D]/50 bg-[#111111] text-[#F6F2EA] p-6 space-y-3">
                <p className="text-xs uppercase tracking-[0.2em] text-[#C5A46D]">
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
                  className="mt-2 bg-[#C5A46D] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#111111] font-medium cursor-pointer"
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
            savedAddresses={savedAddresses}
            isMember={isMember}
            settings={settings}
            appliedCoupon={appliedCoupon}
            onSignIn={handleSignIn}
            onPlaceOrder={handlePlaceOrder}
            onContinueShopping={() => navigate('shop')}
            onViewOrders={() => navigate('account')}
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
            settings={settings}
            isAdmin={isAdmin}
            initialTab={route === 'wishlist' ? 'wishlist' : 'membership'}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCancelOrder={handleCancelOrder}
            onReorder={handleReorder}
            onSaveAddresses={handleSaveAddresses}
            onToggleWhatsappConsent={handleToggleWhatsappConsent}
            onViewProduct={handleViewProduct}
            onNavigate={(nextRoute) => {
              if (nextRoute === 'membership-verify') setVerifyMembershipId('');
              navigate(nextRoute);
            }}
          />
        )}

        {route === 'about' && <AboutPage />}

        {route === 'contact' && (
          <ContactPage settings={settings} onSubmitInquiry={handleSubmitInquiry} />
        )}

        {route === 'faq' && (
          <PolicyPage
            kicker="Client Care"
            title="Frequently Asked Questions"
            items={[
              {
                heading: 'How does the VALOREVITAE Privilege Membership work?',
                body: `For ₹${settings.membershipPrice} per ${formatMembershipDuration(settings.membershipDurationMonths)}, active members receive a flat ${settings.membershipDiscountPercent}% discount on eligible pieces, free home delivery, early collection access, and opt-in WhatsApp launch announcements.`,
              },
              {
                heading: 'When does my membership activate?',
                body: `Memberships never activate solely on form submission. Your membership becomes active for ${formatMembershipDuration(settings.membershipDurationMonths)} only after verified payment confirmation.`,
              },
              {
                heading: 'How long does shipping take?',
                body: 'Orders are dispatched within 1–2 business days and delivered within 4–6 business days across India.',
              },
            ]}
          />
        )}

        {route === 'shipping' && (
          <PolicyPage
            kicker="Client Care"
            title="Shipping Policy"
            items={[
              {
                heading: 'Standard Delivery',
                body: `Standard shipping is ₹${settings.standardShippingFee} on orders below ₹${settings.freeShippingThreshold}.`,
              },
              {
                heading: 'Complimentary Delivery',
                body: `Enjoy free home delivery on orders above ₹${settings.freeShippingThreshold}, and on all eligible orders with an active VALOREVITAE Privilege Membership.`,
              },
            ]}
          />
        )}

        {route === 'returns' && (
          <PolicyPage
            kicker="Client Care"
            title="Returns & Refunds"
            items={[
              {
                heading: 'Return Window',
                body: 'Unworn garments in original condition with tags and woven crest intact may be returned or exchanged within 7 days of delivery.',
              },
              {
                heading: 'Membership Fees',
                body: 'Privilege Membership fees are processed according to verified cancellation and refund review via our customer support team.',
              },
            ]}
          />
        )}

        {route === 'privacy' && (
          <PolicyPage
            kicker="Legal"
            title="Privacy Policy"
            items={[
              {
                heading: 'Personal Data Protection',
                body: 'Customer contact details, addresses, and WhatsApp consent preferences are stored securely and restricted strictly to the account owner and authorized house administrators.',
              },
              {
                heading: 'WhatsApp Marketing Consent',
                body: 'We collect explicit opt-in consent before sending WhatsApp launch notifications. Members may opt out anytime from their account portal.',
              },
            ]}
          />
        )}

        {route === 'terms' && (
          <PolicyPage
            kicker="Legal"
            title="Terms & Conditions"
            items={[
              {
                heading: 'Pricing & Availability',
                body: 'All prices are listed in INR and inclusive of applicable taxes. Inventory is subject to real-time availability.',
              },
              {
                heading: 'Order Verification',
                body: 'Orders are never marked paid without verified payment confirmation. VALOREVITAE reserves the right to cancel unverified orders.',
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
            settings={settings}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrder={handleUpdateOrder}
            onUpdateMembership={handleUpdateMembership}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onSaveSettings={handleSaveSettings}
            onSeedCatalog={handleSeedCatalog}
          />
        )}
          </Suspense>
        )}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      <FloatingSupport settings={settings} onNavigateContact={() => navigate('contact')} />

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
        isOpen={cartOpen}
        items={cart}
        products={products}
        isMember={isMember}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onClose={() => setCartOpen(false)}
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
          className="fixed bottom-5 left-5 z-50 bg-[#111111] border border-[#C5A46D] px-5 py-3 text-xs tracking-[0.14em] uppercase text-[#F6F2EA] shadow-2xl animate-vv-fade"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
