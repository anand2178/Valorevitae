import { useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  generateSafeId,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  isMembershipActive,
} from './data/seed';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import {
  AppRoute,
  CartItem,
  ContactInquiry,
  Coupon,
  Membership,
  NewsletterSubscriber,
  Order,
  PaymentMethod,
  Product,
  SiteSettings,
} from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingSupport } from './components/FloatingSupport';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { MembershipPage } from './pages/MembershipPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { WomenComingSoonPage } from './pages/WomenComingSoonPage';
import { SignatureCollectionPage } from './pages/SignatureCollectionPage';
import { AuthModal } from './components/AuthPanel';

const CART_KEY = 'vv_cart_v1';
const WISHLIST_KEY = 'vv_wishlist_v1';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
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
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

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

  // Initial connection check & public data load
  useEffect(() => {
    testFirestoreConnection();

    async function loadPublic() {
      try {
        const pSnap = await getDocs(query(collection(db, 'products'), limit(100)));
        if (!pSnap.empty) {
          const remoteProducts = pSnap.docs.map((d) => {
            const prod = d.data() as Product;
            if (
              prod.id === 'vv-crimson-heritage-plaid-shirt' &&
              prod.subcategory === 'Signature Collection'
            ) {
              return { ...prod, subcategory: 'Casual Shirts' };
            }
            return prod;
          });
          let deletedIds: string[] = [];
          try {
            deletedIds = JSON.parse(localStorage.getItem('vv_deleted_seed_ids') || '[]');
          } catch {
            deletedIds = [];
          }
          const signatureNew = INITIAL_PRODUCTS.find(
            (p) => p.id === 'vv-imperial-tusker-signature-shirt'
          );
          if (
            signatureNew &&
            !remoteProducts.some((p) => p.id === signatureNew.id) &&
            !deletedIds.includes(signatureNew.id)
          ) {
            setProducts([signatureNew, ...remoteProducts]);
          } else {
            setProducts(remoteProducts);
          }
        }
      } catch (err) {
        console.warn('Using bundled catalog until Firestore products are synced.', err);
      }

      try {
        const sSnap = await getDoc(doc(db, 'settings', 'global'));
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
            instagramUrl: remote.instagramUrl || DEFAULT_SETTINGS.instagramUrl,
          });
        }
      } catch (err) {
        console.warn('Using default settings until configured.', err);
      }
    }
    loadPublic();
  }, []);

  // Auth listener & redirect sign-in completion
  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          showToast('Signed in to VALOREVITAE');
        }
      })
      .catch((err) => {
        console.error('Redirect auth completion error:', err);
      });

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAuthModalOpen(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user-scoped & admin-scoped Firestore data
  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      setMemberships([]);
      return;
    }

    async function loadAuthedData() {
      if (!user) return;
      const adminFlag = Boolean(user.emailVerified && user.email === ADMIN_EMAIL);

      // Ensure user profile exists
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
          if (Array.isArray(data.wishlist) && data.wishlist.length > 0) {
            setWishlist((prev) => Array.from(new Set([...prev, ...data.wishlist])));
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }

      // Load orders
      try {
        const oQuery = adminFlag
          ? query(collection(db, 'orders'), limit(100))
          : query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50));
        const oSnap = await getDocs(oQuery);
        const list = oSnap.docs.map((d) => d.data() as Order);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setOrders(list);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }

      // Load memberships
      try {
        const mQuery = adminFlag
          ? query(collection(db, 'memberships'), limit(100))
          : query(collection(db, 'memberships'), where('userId', '==', user.uid), limit(20));
        const mSnap = await getDocs(mQuery);
        const list = mSnap.docs.map((d) => d.data() as Membership);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setMemberships(list);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'memberships');
      }

      // Admin-only collections
      if (adminFlag) {
        try {
          const cSnap = await getDocs(query(collection(db, 'coupons'), limit(50)));
          if (!cSnap.empty) {
            setCoupons(cSnap.docs.map((d) => d.data() as Coupon));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'coupons');
        }

        try {
          const nSnap = await getDocs(query(collection(db, 'newsletter'), limit(100)));
          setSubscribers(
            nSnap.docs.map((d) => ({ id: d.id, ...(d.data() as { email: string; createdAt: string }) }))
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'newsletter');
        }

        try {
          const iSnap = await getDocs(query(collection(db, 'inquiries'), limit(100)));
          setInquiries(iSnap.docs.map((d) => d.data() as ContactInquiry));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'inquiries');
        }
      }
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
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out');
    navigate('home');
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      if (user) {
        updateDoc(doc(db, 'users', user.uid), {
          wishlist: next,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
      showToast(
        prev.includes(productId) ? 'Removed from wishlist' : 'Saved to wishlist'
      );
      return next;
    });
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    color = product.colors[0]?.name || 'Default',
    quantity = 1
  ) => {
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
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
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
          quantity,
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
    handleAddToCart(product, size, color, quantity);
    setCartOpen(false);
    navigate('checkout');
  };

  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
    navigate('product');
  };

  const handleApplyCoupon = async (code: string): Promise<string | null> => {
    // Check Firestore first, fallback to initial
    let coupon: Coupon | undefined;
    try {
      const snap = await getDoc(doc(db, 'coupons', code));
      if (snap.exists()) {
        coupon = snap.data() as Coupon;
      }
    } catch {
      // ignore
    }
    if (!coupon) {
      coupon = coupons.find((c) => c.code === code);
    }
    if (!coupon || !coupon.active) {
      return 'Coupon code is invalid or inactive.';
    }
    if (isMember && !coupon.stackableWithMembership) {
      return 'This coupon cannot be combined with your Privilege Membership discount.';
    }
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    if (subtotal < coupon.minOrderAmount) {
      return `Minimum order of ₹${coupon.minOrderAmount} required.`;
    }
    setAppliedCoupon(coupon);
    showToast(`Coupon ${coupon.code} applied`);
    return null;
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
  }): Promise<Order> => {
    if (!user) throw new Error('Authentication required');
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const eligibleSubtotal = cart
      .filter((i) => i.membershipEligible)
      .reduce((s, i) => s + i.price * i.quantity, 0);
    const membershipDiscount = isMember
      ? Math.round(eligibleSubtotal * (settings.membershipDiscountPercent / 100))
      : 0;
    const couponDiscount =
      appliedCoupon && (!isMember || appliedCoupon.stackableWithMembership)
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
      customerName: payload.customerName,
      email: payload.email,
      phone: payload.phone,
      address: payload.address,
      city: payload.city,
      state: payload.state,
      pinCode: payload.pinCode,
      deliveryInstructions: payload.deliveryInstructions,
      items: cart.map((i) => ({
        productId: i.productId,
        name: i.name,
        image: i.image,
        price: i.price,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
      subtotal,
      membershipDiscount,
      couponCode: appliedCoupon?.code || '',
      couponDiscount,
      shippingFee,
      total,
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      paymentReference: payload.paymentReference || '',
      orderStatus: 'placed',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'orders', id), order);
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setAppliedCoupon(null);
      showToast(`Order ${id} placed`);
      return order;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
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
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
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
    const id = generateSafeId('VV-PRIV');
    const now = new Date().toISOString();
    const record: Membership = {
      id,
      membershipId: id,
      userId: user.uid,
      customerName: data.customerName,
      email: data.email,
      phone: data.phone,
      whatsappNumber: data.whatsappNumber,
      whatsappConsent: data.whatsappConsent,
      pricePaid: settings.membershipPrice,
      paymentMethod: data.paymentMethod,
      paymentReference: data.paymentReference || '',
      paymentStatus: 'pending',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'memberships', id), record);
      setMemberships((prev) => [record, ...prev]);
      showToast('Membership request recorded — awaiting payment verification');
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `memberships/${id}`);
    }
  };

  const handleToggleWhatsappConsent = async (m: Membership) => {
    const next = !m.whatsappConsent;
    const now = new Date().toISOString();
    try {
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
      handleFirestoreError(err, OperationType.UPDATE, `memberships/${m.id}`);
    }
  };

  const handleSubscribeNewsletter = async (email: string) => {
    const id = generateSafeId('sub');
    await setDoc(doc(db, 'newsletter', id), {
      email,
      createdAt: new Date().toISOString(),
    });
    showToast('Subscribed to VALOREVITAE dispatches');
  };

  const handleSubmitInquiry = async (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
  }) => {
    const id = generateSafeId('inq');
    await setDoc(doc(db, 'inquiries', id), {
      id,
      ...data,
      createdAt: new Date().toISOString(),
    });
    showToast('Inquiry sent to VALOREVITAE support');
  };

  // Admin handlers
  const handleSaveProduct = async (product: Product) => {
    await setDoc(doc(db, 'products', product.id), product);
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists
        ? prev.map((p) => (p.id === product.id ? product : p))
        : [product, ...prev];
    });
    showToast(`Saved ${product.name}`);
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteDoc(doc(db, 'products', id));
    try {
      const deletedIds: string[] = JSON.parse(
        localStorage.getItem('vv_deleted_seed_ids') || '[]'
      );
      if (!deletedIds.includes(id)) {
        localStorage.setItem('vv_deleted_seed_ids', JSON.stringify([...deletedIds, id]));
      }
    } catch {
      // ignore storage errors
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Product deleted');
  };

  const handleUpdateOrder = async (order: Order, patch: Partial<Order>) => {
    const updated = { ...order, ...patch, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'orders', order.id), updated);
    setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    showToast(`Updated order ${order.id}`);
  };

  const handleUpdateMembership = async (
    membership: Membership,
    patch: Partial<Membership>
  ) => {
    const updated = { ...membership, ...patch, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'memberships', membership.id), updated);
    setMemberships((prev) =>
      prev.map((m) => (m.id === membership.id ? updated : m))
    );
    showToast(`Updated membership ${membership.membershipId}`);
  };

  const handleSaveCoupon = async (coupon: Coupon) => {
    await setDoc(doc(db, 'coupons', coupon.code), coupon);
    setCoupons((prev) => [coupon, ...prev.filter((c) => c.code !== coupon.code)]);
    showToast(`Saved coupon ${coupon.code}`);
  };

  const handleDeleteCoupon = async (code: string) => {
    await deleteDoc(doc(db, 'coupons', code));
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    showToast(`Deleted coupon ${code}`);
  };

  const handleSaveSettings = async (nextSettings: SiteSettings) => {
    await setDoc(doc(db, 'settings', 'global'), nextSettings);
    setSettings(nextSettings);
    showToast('Website settings updated live');
  };

  const handleSeedCatalog = async () => {
    for (const p of INITIAL_PRODUCTS) {
      await setDoc(doc(db, 'products', p.id), p);
    }
    for (const c of INITIAL_COUPONS) {
      await setDoc(doc(db, 'coupons', c.code), c);
    }
    await setDoc(doc(db, 'settings', 'global'), settings);
    setProducts(INITIAL_PRODUCTS);
    showToast('Default VALOREVITAE catalog synced to Firestore');
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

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
        {route === 'home' && (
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
        )}

        {route === 'shop' && (
          <CatalogPage
            key={route}
            title="The Complete Collection"
            subtitle="Contemporary casualwear and limited-release Signature Collection tailoring for men."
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

        {route === 'product' && selectedProduct && (
          <ProductDetailPage
            product={selectedProduct}
            relatedProducts={products.filter((p) => p.id !== selectedProduct.id)}
            settings={settings}
            isWishlisted={wishlist.includes(selectedProduct.id)}
            isMember={isMember}
            wishlist={wishlist}
            onBack={() =>
              navigate(selectedProduct.subcategory === 'Signature Collection' ? 'collections' : 'shop')
            }
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onViewProduct={handleViewProduct}
            onOpenMembership={() => navigate('membership')}
          />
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

        {route === 'checkout' && (
          <CheckoutPage
            user={user}
            items={cart}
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
            settings={settings}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCancelOrder={handleCancelOrder}
            onToggleWhatsappConsent={handleToggleWhatsappConsent}
            onViewProduct={handleViewProduct}
            onNavigate={navigate}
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
                body: `For ₹${settings.membershipPrice} per ${settings.membershipDurationMonths} months, active members receive a flat ${settings.membershipDiscountPercent}% discount on eligible pieces, free home delivery, early collection access, and opt-in WhatsApp launch announcements.`,
              },
              {
                heading: 'When does my membership activate?',
                body: 'Memberships never activate solely on form submission. Your membership becomes active for 6 calendar months only after verified payment confirmation.',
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
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      <FloatingSupport settings={settings} onNavigateContact={() => navigate('contact')} />

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        isMember={isMember}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(idx, delta) => {
          setCart((prev) =>
            prev
              .map((item, i) =>
                i === idx ? { ...item, quantity: item.quantity + delta } : item
              )
              .filter((item) => item.quantity > 0)
          );
        }}
        onUpdateSize={(idx, size) => {
          setCart((prev) =>
            prev.map((item, i) => (i === idx ? { ...item, size } : item))
          );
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

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          showToast('Signed in to VALOREVITAE');
        }}
      />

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
