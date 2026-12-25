import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  BellRing,
  Check,
  Crown,
  Mail,
  MessageCircle,
  MessageSquareText,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  addCalendarMonths,
  DEFAULT_FAQ_ITEMS,
  DEFAULT_SIZE_CHARTS,
  formatDisplayDate,
  formatINR,
  formatMemberNumber,
  formatPaymentMethod,
  generateSafeId,
} from '../data/seed';
import { isSafeHttpUrl } from '../lib/socialLinks';
import {
  ContactInquiry,
  Coupon,
  FaqCategory,
  FaqItem,
  Membership,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductReview,
  RestockAlert,
  ReviewStatus,
  SiteSettings,
  SizeChartKey,
} from '../types';

interface AdminDashboardPageProps {
  isAdmin: boolean;
  products: Product[];
  orders: Order[];
  memberships: Membership[];
  coupons: Coupon[];
  subscribers: NewsletterSubscriber[];
  inquiries: ContactInquiry[];
  reviews: ProductReview[];
  restockAlerts: RestockAlert[];
  settings: SiteSettings;
  onSaveProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onUpdateOrder: (order: Order, patch: Partial<Order>) => Promise<void>;
  onUpdateMembership: (membership: Membership, patch: Partial<Membership>) => Promise<void>;
  onSaveCoupon: (coupon: Coupon) => Promise<void>;
  onDeleteCoupon: (code: string) => Promise<void>;
  onModerateReview: (reviewId: string, status: ReviewStatus) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  onDeleteRestockAlert: (alertId: string) => Promise<void>;
  onSaveSettings: (settings: SiteSettings) => Promise<void>;
  onSeedCatalog: () => Promise<void>;
}

function AdminOrderRow({
  order,
  isUnread,
  onUpdateOrder,
  onError,
}: {
  order: Order;
  isUnread: boolean;
  onUpdateOrder: (order: Order, patch: Partial<Order>) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [courierName, setCourierName] = useState(order.courierName || '');
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '');
  const [estimatedDelivery, setEstimatedDelivery] = useState(order.estimatedDelivery || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCourierName(order.courierName || '');
    setTrackingNumber(order.trackingNumber || '');
    setEstimatedDelivery(order.estimatedDelivery || '');
  }, [order.courierName, order.trackingNumber, order.estimatedDelivery]);

  const handleSaveDispatch = async () => {
    setSaving(true);
    try {
      await onUpdateOrder(order, {
        courierName: courierName.trim().slice(0, 80),
        trackingNumber: trackingNumber.trim().slice(0, 80),
        estimatedDelivery: estimatedDelivery.trim().slice(0, 60),
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save dispatch details.');
    } finally {
      setSaving(false);
    }
  };

  const waDigits = (order.phone || '').replace(/\D/g, '');
  const fullWa =
    waDigits.length === 10
      ? `91${waDigits}`
      : waDigits.length === 11 && waDigits.startsWith('0')
      ? `91${waDigits.slice(1)}`
      : waDigits;
  const confirmText = encodeURIComponent(
    `Hello ${order.customerName}, regarding your VALOREVITAE order ${order.id} (${formatINR(order.total)}): status is ${order.orderStatus.toUpperCase()} / payment ${order.paymentStatus.toUpperCase()}.`
  );
  const mailSubject = encodeURIComponent(`VALOREVITAE Order Update — ${order.id}`);
  const mailBody = encodeURIComponent(
    `Hello ${order.customerName},\n\nYour VALOREVITAE order ${order.id} (${formatINR(order.total)}) is ${order.orderStatus.toUpperCase()} with payment status ${order.paymentStatus.toUpperCase()}.\n\nThank you for choosing VALOREVITAE.`
  );

  return (
    <tr className={isUnread ? 'bg-[#C5A46D]/10' : undefined}>
      <td className="p-4 font-medium align-top">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>{order.id}</span>
          {isUnread && (
            <span className="inline-flex items-center bg-[#C5A46D] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#111111]">
              New
            </span>
          )}
        </div>
        {order.stockDeducted && (
          <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-emerald-800">
            Stock deducted
          </div>
        )}
      </td>
      <td className="p-4 align-top">
        <div>{order.customerName}</div>
        <div className="text-xs text-[#292929]/75">{order.phone}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {fullWa && (
            <a
              href={`https://wa.me/${fullWa}?text=${confirmText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-emerald-800 hover:bg-emerald-700 hover:text-white luxury-transition"
              aria-label={`Message ${order.customerName} on WhatsApp about order ${order.id}`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}
          <a
            href={`mailto:${encodeURIComponent(order.email)}?subject=${mailSubject}&body=${mailBody}`}
            className="inline-flex items-center gap-1 text-[#6E5221] hover:underline"
            aria-label={`Email ${order.customerName} about order ${order.id}`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email
          </a>
        </div>
      </td>
      <td className="p-4 align-top">{formatINR(order.total)}</td>
      <td className="p-4 space-y-1 align-top">
        <div className="text-xs text-[#292929]/75">
          {formatPaymentMethod(order.paymentMethod)}
          {order.paymentReference ? ` · ${order.paymentReference}` : ''}
        </div>
        <select
          aria-label={`Payment status for order ${order.id}`}
          value={order.paymentStatus}
          onChange={async (e) => {
            try {
              await onUpdateOrder(order, {
                paymentStatus: e.target.value as PaymentStatus,
              });
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update payment status.');
            }
          }}
          className="border border-[#111111]/20 bg-white px-2 py-1 text-xs"
        >
          {['pending', 'paid', 'failed', 'refunded'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="p-4 align-top">
        <select
          aria-label={`Order status for order ${order.id}`}
          value={order.orderStatus}
          onChange={async (e) => {
            try {
              await onUpdateOrder(order, {
                orderStatus: e.target.value as OrderStatus,
              });
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update order status.');
            }
          }}
          className="border border-[#111111]/20 bg-white px-2 py-1 text-xs"
        >
          {['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="p-4 align-top">
        <div className="flex flex-col gap-1.5 min-w-[200px]">
          <input
            aria-label={`Courier name for order ${order.id}`}
            placeholder="Courier (e.g. Blue Dart)"
            maxLength={80}
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            className="border border-[#111111]/20 bg-white px-2 py-1 text-xs"
          />
          <input
            aria-label={`Tracking number for order ${order.id}`}
            placeholder="Tracking / AWB Number"
            maxLength={80}
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            className="border border-[#111111]/20 bg-white px-2 py-1 text-xs"
          />
          <div className="flex gap-1.5">
            <input
              aria-label={`Estimated delivery for order ${order.id}`}
              placeholder="Est. Delivery"
              maxLength={60}
              value={estimatedDelivery}
              onChange={(e) => setEstimatedDelivery(e.target.value)}
              className="flex-1 min-w-0 border border-[#111111]/20 bg-white px-2 py-1 text-xs"
            />
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDispatch}
              className="bg-[#111111] px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-[#F6F2EA] hover:bg-[#C5A46D] cursor-pointer shrink-0"
            >
              {saving ? '...' : 'Save'}
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}

export function AdminDashboardPage({
  isAdmin,
  products,
  orders,
  memberships,
  coupons,
  subscribers,
  inquiries,
  reviews,
  restockAlerts,
  settings,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrder,
  onUpdateMembership,
  onSaveCoupon,
  onDeleteCoupon,
  onModerateReview,
  onDeleteReview,
  onDeleteRestockAlert,
  onSaveSettings,
  onSeedCatalog,
}: AdminDashboardPageProps) {
  const [tab, setTab] = useState<
    | 'overview'
    | 'products'
    | 'orders'
    | 'memberships'
    | 'coupons'
    | 'reviews'
    | 'alerts'
    | 'settings'
  >('overview');
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewStatus>('all');
  const [activeChartEditKey, setActiveChartEditKey] = useState<SizeChartKey>('shirts');

  // Edit product modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editDetailImagesText, setEditDetailImagesText] = useState('');
  const [editMatchingIdsText, setEditMatchingIdsText] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  // Product editor state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<'men' | 'women'>('men');
  const [newSubcategory, setNewSubcategory] = useState('Casual Shirts');
  const [newPrice, setNewPrice] = useState('1500');
  const [newStock, setNewStock] = useState('20');
  const [newImage, setNewImage] = useState('/assets/aistudio/IMG-20261216-WA0030_b019f252.jpg');
  const [newColor, setNewColor] = useState('Signature Shade');
  const [newDesc, setNewDesc] = useState('');
  const [newMemberOnly, setNewMemberOnly] = useState(false);

  // Coupon editor state
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('10');
  const [couponMin, setCouponMin] = useState('1999');

  // Membership search
  const [memberSearch, setMemberSearch] = useState('');

  // New PIN delivery rule draft
  const [newPinPrefix, setNewPinPrefix] = useState('');
  const [newPinRegion, setNewPinRegion] = useState('');
  const [newPinMin, setNewPinMin] = useState('3');
  const [newPinMax, setNewPinMax] = useState('5');

  // New FAQ item draft
  const [newFaqCategory, setNewFaqCategory] = useState<FaqCategory>('Sizing');
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  // Track unread new orders (persisted locally for admin convenience)
  const [lastSeenOrdersAt, setLastSeenOrdersAt] = useState<string>(() => {
    try {
      return window.localStorage.getItem('vv_admin_last_seen_orders_at') || '';
    } catch {
      return '';
    }
  });

  const markOrdersRead = () => {
    const latest = orders.reduce(
      (max, o) => ((o.createdAt || '') > max ? o.createdAt || '' : max),
      new Date().toISOString()
    );
    setLastSeenOrdersAt(latest);
    try {
      window.localStorage.setItem('vv_admin_last_seen_orders_at', latest);
    } catch {
      // ignore storage errors
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-red-700">
          Restricted Access
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Admin Dashboard Protected
        </h1>
        <p className="mt-3 text-sm text-[#292929]/75">
          Sign in with the verified VALOREVITAE owner account to manage products, orders, memberships, and site settings.
        </p>
      </div>
    );
  }

  const paidRevenue = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.total, 0);
  const pendingOrdersCount = orders.filter(
    (o) => o.paymentStatus === 'pending' && o.orderStatus !== 'cancelled'
  ).length;
  const unreadOrderIds = new Set(
    orders
      .filter(
        (o) =>
          o.orderStatus === 'placed' &&
          (!lastSeenOrdersAt || (o.createdAt || '') > lastSeenOrdersAt)
      )
      .map((o) => o.id)
  );
  const unreadOrdersCount = unreadOrderIds.size;
  const membershipRevenue = memberships
    .filter((m) => m.paymentStatus === 'paid')
    .reduce((s, m) => s + m.pricePaid, 0);
  const activeMembersCount = memberships.filter((m) => m.status === 'active').length;

  const filteredMembers = memberships.filter(
    (m) =>
      m.membershipId.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.customerName.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.email.toLowerCase().includes(memberSearch.toLowerCase())
  );

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const cleanName = newName.trim().slice(0, 140);
    const cleanImage = newImage.trim().slice(0, 500);
    if (!cleanName || !cleanImage) {
      setAdminError('Product name and image path/URL are required.');
      return;
    }
    if (!cleanImage.startsWith('/') && !isSafeHttpUrl(cleanImage)) {
      setAdminError('Product image must be a relative path (/assets/...) or https:// URL.');
      return;
    }
    const parsedPrice = Number(newPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1 || parsedPrice > 1000000) {
      setAdminError('Product price must be between ₹1 and ₹10,00,000.');
      return;
    }
    const safePrice = Math.round(parsedPrice);
    const safeStock = Math.max(0, Math.min(100000, Math.round(Number(newStock) || 0)));
    const id = generateSafeId('vv-prod').toLowerCase();
    const now = new Date().toISOString();
    try {
      await onSaveProduct({
        id,
        slug: id,
        name: cleanName,
        category: newCategory,
        subcategory: (newSubcategory.trim() || 'Casual Shirts').slice(0, 80),
        price: safePrice,
        description: (newDesc.trim() || 'Crafted by VALOREVITAE for refined presence.').slice(0, 2000),
        fabric: 'Breathable Cotton-Linen Blend',
        fit: 'Tailored Regular Fit',
        care: 'Gentle cold wash. Dry in shade.',
        images: [cleanImage],
        colors: [{ name: newColor.trim() || 'Signature', hex: '#292929' }],
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        stock: safeStock,
        isNewArrival: true,
        isFeatured: true,
        isEarlyAccess: false,
        isDemo: false,
        membershipEligible: true,
        memberOnly: newMemberOnly,
        createdAt: now,
        updatedAt: now,
      });
      setNewName('');
      setNewDesc('');
      setNewMemberOnly(false);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  const handleActivateMembership = async (m: Membership) => {
    setAdminError(null);
    const now = new Date().toISOString();
    try {
      await onUpdateMembership(m, {
        status: 'active',
        paymentStatus: 'paid',
        activatedAt: now,
        expiresAt: addCalendarMonths(now, settings.membershipDurationMonths || 12),
        updatedAt: now,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to activate membership.');
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const code = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
    if (!code) {
      setAdminError('Coupon code must contain letters or numbers.');
      return;
    }
    const safePct = Math.max(1, Math.min(90, Math.round(Number(couponPct) || 10)));
    const safeMin = Math.max(0, Math.round(Number(couponMin) || 0));
    try {
      await onSaveCoupon({
        code,
        discountPercent: safePct,
        minOrderAmount: safeMin,
        active: true,
        stackableWithMembership: false,
        createdAt: new Date().toISOString(),
      });
      setCouponCode('');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save coupon.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8 min-h-[75vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/15 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221]">
            Private House Console
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-medium">
            VALOREVITAE Admin Dashboard
          </h1>
        </div>
        <button
          disabled={seeding}
          onClick={async () => {
            setAdminError(null);
            setSeeding(true);
            try {
              await onSeedCatalog();
            } catch (err) {
              setAdminError(err instanceof Error ? err.message : 'Unable to sync catalog.');
            } finally {
              setSeeding(false);
            }
          }}
          className="border border-[#111111]/30 px-4 py-2 text-xs uppercase tracking-[0.16em] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
        >
          {seeding ? 'Syncing...' : 'Sync Default Catalog to Cloud'}
        </button>
      </div>

      {adminError && (
        <div className="mt-4 border border-[#C5A46D]/45 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {adminError}
        </div>
      )}

      {(unreadOrdersCount > 0 || pendingOrdersCount > 0) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#C5A46D] bg-[#111111] px-4 py-3 text-xs text-[#F6F2EA]">
          <span className="inline-flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#D4B77E] shrink-0" />
            <span>
              {unreadOrdersCount > 0 && (
                <>
                  <strong className="text-[#D4B77E]">{unreadOrdersCount}</strong> unread new{' '}
                  {unreadOrdersCount === 1 ? 'order' : 'orders'}
                  {pendingOrdersCount > 0 ? ' · ' : ''}
                </>
              )}
              {pendingOrdersCount > 0 && (
                <>
                  <strong>{pendingOrdersCount}</strong> pending{' '}
                  {pendingOrdersCount === 1 ? 'order awaits' : 'orders await'} payment verification.
                </>
              )}
            </span>
          </span>
          <div className="flex items-center gap-2">
            {unreadOrdersCount > 0 && (
              <button
                type="button"
                onClick={markOrdersRead}
                className="border border-[#F6F2EA]/30 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-[#F6F2EA] hover:border-[#C5A46D] cursor-pointer luxury-transition"
              >
                Mark Read
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="border border-[#C5A46D] px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              Review Orders
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#111111]/12 mt-6 mb-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Analytics', icon: BarChart3 },
          { id: 'products', label: 'Products', icon: Package },
          {
            id: 'orders',
            label: 'Orders',
            badge: unreadOrdersCount > 0 ? unreadOrdersCount : pendingOrdersCount > 0 ? pendingOrdersCount : 0,
            badgeUnread: unreadOrdersCount > 0,
            icon: ShoppingBag,
          },
          { id: 'memberships', label: 'Privilege Members', icon: Crown },
          { id: 'coupons', label: 'Coupons', icon: Tag },
          {
            id: 'reviews',
            label:
              reviews.filter((r) => r.status === 'pending').length > 0
                ? `Reviews (${reviews.filter((r) => r.status === 'pending').length})`
                : 'Reviews',
            icon: MessageSquareText,
          },
          {
            id: 'alerts',
            label: restockAlerts.length > 0 ? `Notify Me (${restockAlerts.length})` : 'Notify Me',
            icon: BellRing,
          },
          { id: 'settings', label: 'Site Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs uppercase tracking-[0.15em] whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'border-b-2 border-[#111111]/30 text-[#111111] font-semibold'
                  : 'text-[#292929]/75 hover:text-[#111111]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {'badge' in item && typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  aria-label={item.badgeUnread ? `${item.badge} unread new orders` : `${item.badge} pending orders`}
                  className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                    item.badgeUnread
                      ? 'bg-[#C5A46D] text-[#111111]'
                      : 'bg-[#111111]/15 text-[#111111]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/75">
                Verified Order Revenue
              </p>
              <p className="mt-2 font-editorial text-3xl tabular-nums">
                {formatINR(paidRevenue)}
              </p>
            </div>
            <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/75">
                Total Orders
              </p>
              <p className="mt-2 font-editorial text-3xl tabular-nums">{orders.length}</p>
            </div>
            <div className="border border-[#C5A46D]/50 bg-[#111111] text-[#F6F2EA] p-6">
              <p className="text-xs uppercase tracking-[0.16em] text-[#6E5221]">
                Active Privilege Members
              </p>
              <p className="mt-2 font-editorial text-3xl tabular-nums">{activeMembersCount}</p>
            </div>
            <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/75">
                Membership Revenue
              </p>
              <p className="mt-2 font-editorial text-3xl tabular-nums">
                {formatINR(membershipRevenue)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="border border-[#111111]/15 p-6 bg-[#ECE6DA]/50">
              <h2 className="font-editorial text-2xl mb-4">
                Newsletter Subscribers ({subscribers.length})
              </h2>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#111111]/10 text-sm">
                {subscribers.length === 0 ? (
                  <p className="text-[#292929]/75 py-4">No subscribers yet.</p>
                ) : (
                  subscribers.map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span>{s.email}</span>
                      <span className="text-xs text-[#292929]/75">
                        {formatDisplayDate(s.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border border-[#111111]/15 p-6 bg-[#ECE6DA]/50">
              <h2 className="font-editorial text-2xl mb-4">
                Customer Inquiries ({inquiries.length})
              </h2>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#111111]/10 text-sm space-y-2">
                {inquiries.length === 0 ? (
                  <p className="text-[#292929]/75 py-4">No inquiries yet.</p>
                ) : (
                  inquiries.map((inq) => (
                    <div key={inq.id} className="py-2">
                      <p className="font-medium">
                        {inq.name} · <span className="text-xs text-[#292929]/75">{inq.email}</span>
                      </p>
                      <p className="text-xs text-[#292929]/80 mt-0.5">{inq.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Products */}
      {tab === 'products' && (
        <div className="space-y-10">
          <form onSubmit={handleAddProduct} className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 space-y-4">
            <h2 className="font-editorial text-2xl flex items-center gap-2">
              <Plus className="h-5 w-5" /> Add New Product
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                required
                aria-label="Product Name"
                placeholder="Product Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
              <select
                aria-label="Product Category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as 'men' | 'women')}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              >
                <option value="men">Men</option>
                <option value="women">Women</option>
              </select>
              <input
                aria-label="Product Subcategory"
                placeholder="Subcategory (e.g. Casual Shirts)"
                value={newSubcategory}
                onChange={(e) => setNewSubcategory(e.target.value)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
              <input
                required
                aria-label="Product Price in INR"
                type="number"
                min={1}
                max={1000000}
                placeholder="Price (INR)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
              <input
                required
                aria-label="Product Stock Quantity"
                type="number"
                min={0}
                max={100000}
                placeholder="Stock"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
              <input
                aria-label="Product Color Name"
                placeholder="Color Name"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <input
              required
              aria-label="Product Image URL"
              placeholder="Image URL or /assets/hd/..."
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
              className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              aria-label="Product Description"
              placeholder="Description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={newMemberOnly}
                onChange={(e) => setNewMemberOnly(e.target.checked)}
                className="accent-[#111111]"
              />
              Members only piece (restricted to active Privilege Club members)
            </label>
            <button
              type="submit"
              className="bg-white px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#111111] cursor-pointer"
            >
              Save Product
            </button>
          </form>

          <div className="overflow-x-auto border border-[#111111]/15 bg-[#ECE6DA]/60">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="border-b border-[#111111]/15 text-xs uppercase tracking-[0.14em] text-[#292929]/75">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Access</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/10">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-12 w-9 object-cover bg-[#111111]"
                      />
                      <span className="font-medium">{p.name}</span>
                    </td>
                    <td className="p-4 uppercase text-xs">{p.category} · {p.subcategory}</td>
                    <td className="p-4">{formatINR(p.price)}</td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={async () => {
                          setAdminError(null);
                          try {
                            await onSaveProduct({
                              ...p,
                              memberOnly: !p.memberOnly,
                              updatedAt: new Date().toISOString(),
                            });
                          } catch (err) {
                            setAdminError(err instanceof Error ? err.message : 'Unable to update product access.');
                          }
                        }}
                        className={`border px-2.5 py-1 text-xs uppercase tracking-[0.12em] cursor-pointer luxury-transition ${
                          p.memberOnly
                            ? 'border-[#C5A46D] bg-[#111111] text-[#D4B77E]'
                            : 'border-[#111111]/20 text-[#292929] hover:border-[#111111]'
                        }`}
                      >
                        {p.memberOnly ? 'Members only' : 'Public'}
                      </button>
                    </td>
                    <td className="p-4">{p.stock}</td>
                    <td className="p-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct({ ...p });
                          setEditDetailImagesText((p.detailImages || []).join('\n'));
                          setEditMatchingIdsText((p.matchingProductIds || []).join(', '));
                        }}
                        className="text-[#6E5221] hover:text-[#111111] cursor-pointer"
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil className="h-4 w-4 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setAdminError(null);
                          try {
                            await onDeleteProduct(p.id);
                          } catch (err) {
                            setAdminError(err instanceof Error ? err.message : 'Unable to delete product.');
                          }
                        }}
                        className="text-red-700 hover:opacity-70 cursor-pointer"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Edit Product Modal */}
          {editingProduct && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Edit ${editingProduct.name}`}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) setEditingProduct(null);
              }}
            >
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAdminError(null);
                  setEditSaving(true);
                  try {
                    const detailImages = editDetailImagesText
                      .split(/\r?\n/)
                      .map((s) => s.trim())
                      .filter((s) => s && (s.startsWith('/assets/') || isSafeHttpUrl(s)))
                      .slice(0, 6);
                    const matchingProductIds = editMatchingIdsText
                      .split(',')
                      .map((s) => s.trim())
                      .filter((s) => Boolean(s) && s !== editingProduct.id)
                      .slice(0, 6);
                    const cleaned: Product = {
                      ...editingProduct,
                      name: editingProduct.name.trim().slice(0, 140),
                      price: Math.max(1, Math.round(Number(editingProduct.price) || 1)),
                      stock: Math.max(0, Math.round(Number(editingProduct.stock) || 0)),
                      fabric: editingProduct.fabric.trim().slice(0, 300),
                      fit: editingProduct.fit.trim().slice(0, 300),
                      care: editingProduct.care.trim().slice(0, 300),
                      updatedAt: new Date().toISOString(),
                    };
                    if (editingProduct.discountPrice && editingProduct.discountPrice > 0) {
                      cleaned.discountPrice = Math.round(editingProduct.discountPrice);
                    } else {
                      delete cleaned.discountPrice;
                    }
                    if (editingProduct.fitNote?.trim()) {
                      cleaned.fitNote = editingProduct.fitNote.trim().slice(0, 400);
                    } else {
                      delete cleaned.fitNote;
                    }
                    if (editingProduct.careInstructions?.trim()) {
                      cleaned.careInstructions = editingProduct.careInstructions.trim().slice(0, 400);
                    } else {
                      delete cleaned.careInstructions;
                    }
                    if (editingProduct.modelHeight?.trim()) {
                      cleaned.modelHeight = editingProduct.modelHeight.trim().slice(0, 40);
                    } else {
                      delete cleaned.modelHeight;
                    }
                    if (editingProduct.modelSize?.trim()) {
                      cleaned.modelSize = editingProduct.modelSize.trim().slice(0, 20);
                    } else {
                      delete cleaned.modelSize;
                    }
                    if (detailImages.length > 0) {
                      cleaned.detailImages = detailImages;
                    } else {
                      delete cleaned.detailImages;
                    }
                    if (matchingProductIds.length > 0) {
                      cleaned.matchingProductIds = matchingProductIds;
                    } else {
                      delete cleaned.matchingProductIds;
                    }
                    await onSaveProduct(cleaned);
                    setEditingProduct(null);
                  } catch (err) {
                    setAdminError(err instanceof Error ? err.message : 'Unable to save product.');
                  } finally {
                    setEditSaving(false);
                  }
                }}
                className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#F6F2EA] border border-[#111111]/15 p-6 sm:p-8 space-y-4 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  aria-label="Close edit product"
                  className="absolute right-4 top-4 p-1.5 text-[#111111] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
                <h3 className="font-editorial text-2xl font-medium pr-8">
                  Edit Product Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      Product Name
                    </label>
                    <input
                      required
                      value={editingProduct.name}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      Size Chart Category
                    </label>
                    <select
                      value={editingProduct.sizeChartKey || (editingProduct.category === 'women' ? 'denim' : 'shirts')}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          sizeChartKey: e.target.value as SizeChartKey,
                        })
                      }
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                    >
                      <option value="shirts">Shirts &amp; Tops</option>
                      <option value="trousers">Trousers</option>
                      <option value="denim">Denim &amp; Jeans</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      Price (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingProduct.price}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, price: Number(e.target.value) || 0 })
                      }
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      Discount Price (₹, optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.discountPrice || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          discountPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      Total Stock
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingProduct.stock}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, stock: Number(e.target.value) || 0 })
                      }
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                        Model Height
                      </label>
                      <input
                        placeholder="e.g. 6&apos;0&quot;"
                        value={editingProduct.modelHeight || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, modelHeight: e.target.value })
                        }
                        className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                        Model Size
                      </label>
                      <input
                        placeholder="e.g. L"
                        value={editingProduct.modelSize || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, modelSize: e.target.value })
                        }
                        className="w-full border border-[#111111]/20 bg-white px-3 py-2"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Fit Note (Accordion)
                  </label>
                  <input
                    value={editingProduct.fitNote || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, fitNote: e.target.value })}
                    placeholder="e.g. Relaxed tailored drape; size down for a closer fit."
                    className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Fabric
                  </label>
                  <input
                    value={editingProduct.fabric}
                    onChange={(e) => setEditingProduct({ ...editingProduct, fabric: e.target.value })}
                    className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Care Instructions (Accordion)
                  </label>
                  <input
                    value={editingProduct.careInstructions || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, careInstructions: e.target.value })
                    }
                    placeholder={editingProduct.care}
                    className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Detail Images (one URL per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editDetailImagesText}
                    onChange={(e) => setEditDetailImagesText(e.target.value)}
                    placeholder="/assets/hd/..."
                    className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Complete the Look — Matching Product IDs (comma-separated)
                  </label>
                  <input
                    value={editMatchingIdsText}
                    onChange={(e) => setEditMatchingIdsText(e.target.value)}
                    placeholder="e.g. vv-..., vv-..."
                    className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="border border-[#111111]/25 px-5 py-2 text-xs uppercase tracking-[0.14em] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="bg-[#111111] px-6 py-2 text-xs uppercase tracking-[0.16em] text-[#F6F2EA] cursor-pointer disabled:opacity-60"
                  >
                    {editSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Orders */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {unreadOrdersCount > 0 && (
            <div className="flex items-center justify-between gap-3 text-xs text-[#292929]/80">
              <span>
                Showing <strong className="text-[#111111]">{unreadOrdersCount}</strong> unread new{' '}
                {unreadOrdersCount === 1 ? 'order' : 'orders'}. Stock is deducted only when you mark an order{' '}
                <strong>paid</strong> or <strong>confirmed</strong>.
              </span>
              <button
                type="button"
                onClick={markOrdersRead}
                className="border border-[#111111]/25 bg-white px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-[#111111] hover:border-[#111111] cursor-pointer shrink-0"
              >
                Mark all read
              </button>
            </div>
          )}
          <div className="overflow-x-auto border border-[#111111]/15 bg-[#ECE6DA]/60">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="border-b border-[#111111]/15 text-[11px] uppercase tracking-[0.14em] text-[#292929]/70">
                <tr>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Dispatch &amp; Tracking</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/10">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[#292929]/75">
                      No customer orders yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <AdminOrderRow
                      key={o.id}
                      order={o}
                      isUnread={unreadOrderIds.has(o.id)}
                      onUpdateOrder={onUpdateOrder}
                      onError={setAdminError}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Privilege Memberships */}
      {tab === 'memberships' && (
        <div className="space-y-4">
          <input
            aria-label="Search memberships"
            placeholder="Search by Membership ID, name, or email..."
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            className="w-full max-w-md border border-[#111111]/20 bg-white px-4 py-2.5 text-sm focus:outline-none focus:border-[#C5A46D]"
          />
          <div className="overflow-x-auto border border-[#111111]/15 bg-[#ECE6DA]/60">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="border-b border-[#111111]/15 text-[11px] uppercase tracking-[0.14em] text-[#292929]/70">
                <tr>
                  <th className="p-4">Member ID</th>
                  <th className="p-4">Member</th>
                  <th className="p-4">WhatsApp Consent</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/10">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[#292929]/75">
                      No membership records yet.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="p-4">
                        <div className="font-medium">{m.membershipId}</div>
                        {m.memberNumber && (
                          <div className="text-xs text-[#6E5221] font-medium">
                            {formatMemberNumber(m.memberNumber)}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <div>{m.customerName}</div>
                        <div className="text-xs text-[#292929]/75">{m.email}</div>
                      </td>
                      <td className="p-4 text-xs">
                        {m.whatsappConsent ? `Opted In (${m.whatsappNumber})` : 'Opted Out'}
                      </td>
                      <td className="p-4 uppercase text-xs font-semibold text-[#6E5221]">
                        <div>
                          {m.status} · {m.paymentStatus}
                        </div>
                        {m.paymentMethod && (
                          <div className="mt-0.5 font-normal text-[#292929]/75 normal-case">
                            {formatPaymentMethod(m.paymentMethod)}
                            {m.paymentReference ? ` · ${m.paymentReference}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {m.status !== 'active' && (
                          <button
                            onClick={() => handleActivateMembership(m)}
                            className="bg-[#111111] px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-[#6E5221] cursor-pointer"
                          >
                            Verify &amp; Activate
                          </button>
                        )}
                        {m.status === 'active' && (
                          <button
                            onClick={async () => {
                              setAdminError(null);
                              try {
                                await onUpdateMembership(m, {
                                  status: 'cancelled',
                                  updatedAt: new Date().toISOString(),
                                });
                              } catch (err) {
                                setAdminError(err instanceof Error ? err.message : 'Unable to revoke membership.');
                              }
                            }}
                            className="text-xs text-red-700 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form onSubmit={handleAddCoupon} className="flex flex-wrap gap-3">
            <input
              required
              aria-label="Coupon Code"
              maxLength={40}
              placeholder="CODE (e.g. SAVE10)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="border border-[#111111]/20 bg-white px-3 py-2 text-sm uppercase"
            />
            <input
              required
              aria-label="Coupon Discount Percentage"
              type="number"
              min={1}
              max={90}
              placeholder="Discount %"
              value={couponPct}
              onChange={(e) => setCouponPct(e.target.value)}
              className="w-28 border border-[#111111]/20 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              aria-label="Coupon Minimum Order Amount"
              type="number"
              min={0}
              placeholder="Min Order ₹"
              value={couponMin}
              onChange={(e) => setCouponMin(e.target.value)}
              className="w-32 border border-[#111111]/20 bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="bg-[#111111] px-6 py-2 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] cursor-pointer"
            >
              Add Coupon
            </button>
          </form>

          <div className="divide-y divide-[#111111]/10 border border-[#111111]/15 bg-[#ECE6DA]/60">
            {coupons.map((c) => (
              <div key={c.code} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold">{c.code}</span> — {c.discountPercent}% off (Min{' '}
                  {formatINR(c.minOrderAmount)})
                </div>
                <button
                  onClick={async () => {
                    setAdminError(null);
                    try {
                      await onDeleteCoupon(c.code);
                    } catch (err) {
                      setAdminError(err instanceof Error ? err.message : 'Unable to delete coupon.');
                    }
                  }}
                  className="text-red-700 hover:underline text-xs cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews Moderation */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setReviewFilter(f)}
                className={`border px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] cursor-pointer ${
                  reviewFilter === f
                    ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                    : 'border-[#111111]/15 text-[#111111]'
                }`}
              >
                {f} (
                {f === 'all'
                  ? reviews.length
                  : reviews.filter((r) => (r.status || 'approved') === f).length}
                )
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {reviews
              .filter((r) => reviewFilter === 'all' || (r.status || 'approved') === reviewFilter)
              .map((r) => {
                const prodName = products.find((p) => p.id === r.productId)?.name || r.productId;
                const status = r.status || 'approved';
                return (
                  <div
                    key={r.id}
                    className="border border-[#111111]/15 bg-[#ECE6DA]/70 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#111111]">{r.authorName}</span>
                        <span className="text-[#292929]/70">on {prodName}</span>
                        {r.verifiedBuyer && (
                          <span className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.1em] text-[#D4B77E] bg-[#111111] px-1.5 py-0.5">
                            <BadgeCheck className="h-3 w-3" /> Verified buyer
                          </span>
                        )}
                        <span className="uppercase tracking-[0.12em] text-[10px] border border-[#111111]/15 px-1.5 py-0.5">
                          {status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= r.rating ? 'fill-[#C5A46D] text-[#6E5221]' : 'text-[#111111]/20'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-xs text-[#6E5221]">Fit: {r.fitRating}</span>
                      </div>
                      <p className="text-sm text-[#292929]/85">{r.comment}</p>
                      {r.photos && r.photos.length > 0 && (
                        <div className="flex gap-2 pt-1">
                          {r.photos.map((url, idx) => (
                            <img
                              key={idx}
                              src={url}
                              alt={`Review attachment ${idx + 1}`}
                              className="h-14 w-14 object-cover border border-[#111111]/15"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModerateReview(r.id, 'approved').catch((err) =>
                              setAdminError(err instanceof Error ? err.message : 'Unable to approve review.')
                            )
                          }
                          className="inline-flex items-center gap-1 bg-[#111111] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[#6E5221] cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() =>
                            onModerateReview(r.id, 'rejected').catch((err) =>
                              setAdminError(err instanceof Error ? err.message : 'Unable to reject review.')
                            )
                          }
                          className="border border-[#111111]/20 px-3 py-1.5 text-xs uppercase tracking-[0.12em] cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteReview(r.id).catch((err) =>
                            setAdminError(err instanceof Error ? err.message : 'Unable to delete review.')
                          )
                        }
                        aria-label="Delete review"
                        className="p-1.5 text-red-700 hover:opacity-70 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            {reviews.filter((r) => reviewFilter === 'all' || (r.status || 'approved') === reviewFilter)
              .length === 0 && (
              <p className="border border-[#111111]/12 bg-[#ECE6DA]/50 p-8 text-center text-sm text-[#292929]/75">
                No reviews in this filter yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Restock Notify Me Alerts */}
      {tab === 'alerts' && (
        <div className="overflow-x-auto border border-[#111111]/15 bg-[#ECE6DA]/60">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#111111]/15 text-[11px] uppercase tracking-[0.14em] text-[#292929]/70">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Variant</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Requested</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111111]/10">
              {restockAlerts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#292929]/75">
                    No restock alerts yet.
                  </td>
                </tr>
              ) : (
                restockAlerts.map((a) => (
                  <tr key={a.id}>
                    <td className="p-4 font-medium">{a.productName}</td>
                    <td className="p-4 text-xs">
                      {a.color} · Size {a.size}
                    </td>
                    <td className="p-4 text-xs space-y-0.5">
                      {a.email && <div>{a.email}</div>}
                      {a.whatsappNumber && (
                        <a
                          href={`https://wa.me/91${a.whatsappNumber.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
                            `Hi! Good news — ${a.productName} (size ${a.size}) is back in stock at VALOREVITAE.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#6E5221] hover:underline"
                        >
                          <MessageCircle className="h-3 w-3" /> {a.whatsappNumber}
                        </a>
                      )}
                    </td>
                    <td className="p-4 text-xs text-[#292929]/75">
                      {formatDisplayDate(a.createdAt)}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteRestockAlert(a.id).catch((err) =>
                            setAdminError(err instanceof Error ? err.message : 'Unable to delete alert.')
                          )
                        }
                        aria-label={`Delete alert for ${a.productName}`}
                        className="text-red-700 hover:opacity-70 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Site Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAdminError(null);
            const cleanInsta = draftSettings.instagramUrl.trim().slice(0, 300);
            if (cleanInsta && !isSafeHttpUrl(cleanInsta)) {
              setAdminError('Instagram URL must start with https:// or http://.');
              return;
            }
            const cleanAnnouncement = draftSettings.announcementText.trim().slice(0, 240);
            if (!cleanAnnouncement) {
              setAdminError('Announcement text cannot be empty.');
              return;
            }
            const cleanBusinessEmail = draftSettings.businessEmail.trim().slice(0, 200);
            if (
              cleanBusinessEmail &&
              !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanBusinessEmail)
            ) {
              setAdminError('Please enter a valid business email address.');
              return;
            }
            const cleanUpiId = (draftSettings.upiId || '').trim().slice(0, 100);
            const cleanUpiQrUrl = (draftSettings.upiQrUrl || '').trim().slice(0, 500);
            if (cleanUpiQrUrl && !isSafeHttpUrl(cleanUpiQrUrl) && !cleanUpiQrUrl.startsWith('/assets/')) {
              setAdminError('UPI QR URL must start with https://, http://, or /assets/.');
              return;
            }
            const cleanHeroVideoUrl = (draftSettings.heroVideoUrl || '').trim().slice(0, 500);
            if (
              cleanHeroVideoUrl &&
              !isSafeHttpUrl(cleanHeroVideoUrl) &&
              !cleanHeroVideoUrl.startsWith('/assets/')
            ) {
              setAdminError('Hero video URL must start with https://, http://, or /assets/.');
              return;
            }
            const allowedFaqCategories: FaqCategory[] = [
              'Sizing',
              'Delivery',
              'Returns & Exchange',
              'Payment',
              'Membership',
            ];
            const cleanFaqItems: FaqItem[] = (
              Array.isArray(draftSettings.faqItems) && draftSettings.faqItems.length > 0
                ? draftSettings.faqItems
                : DEFAULT_FAQ_ITEMS
            )
              .filter((item) => item && item.question.trim() && item.answer.trim())
              .slice(0, 30)
              .map((item, idx) => ({
                id: (item.id || `faq-${idx + 1}`).trim().slice(0, 64),
                category: allowedFaqCategories.includes(item.category)
                  ? item.category
                  : 'Sizing',
                question: item.question.trim().slice(0, 220),
                answer: item.answer.trim().slice(0, 1000),
              }));
            const cleanMembershipPrice = Math.round(Number(draftSettings.membershipPrice) || 0);
            if (cleanMembershipPrice < 1 || cleanMembershipPrice > 100000) {
              setAdminError('Membership price must be between ₹1 and ₹1,00,000.');
              return;
            }
            setSavingSettings(true);
            try {
              await onSaveSettings({
                ...draftSettings,
                businessName: (draftSettings.businessName || 'VALOREVITAE').trim().slice(0, 120),
                businessAddress: (draftSettings.businessAddress || '').trim().slice(0, 300),
                responseTime: (draftSettings.responseTime || '').trim().slice(0, 100),
                gstNumber: (draftSettings.gstNumber || '').trim().slice(0, 30),
                heroVideoUrl: cleanHeroVideoUrl,
                faqItems: cleanFaqItems,
                whatsappNumber: draftSettings.whatsappNumber.trim().slice(0, 40),
                supportPhone: draftSettings.supportPhone.trim().slice(0, 40),
                businessEmail: cleanBusinessEmail,
                instagramUrl: cleanInsta,
                upiId: cleanUpiId,
                upiQrUrl: cleanUpiQrUrl,
                serviceHours: draftSettings.serviceHours.trim().slice(0, 160),
                announcementText: cleanAnnouncement,
                heroHeadline: draftSettings.heroHeadline.trim().slice(0, 160),
                heroSubheadline: draftSettings.heroSubheadline.trim().slice(0, 280),
                standardShippingFee: Math.max(
                  0,
                  Math.min(10000, Number(draftSettings.standardShippingFee) || 0)
                ),
                freeShippingThreshold: Math.max(
                  0,
                  Math.min(1000000, Number(draftSettings.freeShippingThreshold) || 0)
                ),
                membershipPrice: cleanMembershipPrice,
                membershipDiscountPercent: Math.max(
                  0,
                  Math.min(90, Number(draftSettings.membershipDiscountPercent) || 0)
                ),
                membershipDurationMonths: Math.max(
                  1,
                  Math.min(120, Math.round(Number(draftSettings.membershipDurationMonths) || 12))
                ),
                membershipBirthdayVoucherAmount: Math.max(
                  0,
                  Math.min(100000, Math.round(Number(draftSettings.membershipBirthdayVoucherAmount) || 0))
                ),
                membershipGuaranteeDays: Math.max(
                  0,
                  Math.min(365, Math.round(Number(draftSettings.membershipGuaranteeDays) || 0))
                ),
                updatedAt: new Date().toISOString(),
              });
            } catch (err) {
              setAdminError(err instanceof Error ? err.message : 'Unable to save settings.');
            } finally {
              setSavingSettings(false);
            }
          }}
          className="max-w-3xl space-y-5 border border-[#111111]/15 bg-[#ECE6DA]/60 p-6 sm:p-8"
        >
          <h2 className="font-editorial text-2xl font-medium">Website &amp; Contact Settings</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vv-set-wa" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                WhatsApp Number (with country code)
              </label>
              <input
                id="vv-set-wa"
                value={draftSettings.whatsappNumber}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })
                }
                placeholder="+91XXXXXXXXXX"
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-phone" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Customer Support Phone
              </label>
              <input
                id="vv-set-phone"
                value={draftSettings.supportPhone}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, supportPhone: e.target.value })
                }
                placeholder="+91XXXXXXXXXX"
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-email" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Business Email
              </label>
              <input
                id="vv-set-email"
                value={draftSettings.businessEmail}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, businessEmail: e.target.value })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-insta" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Instagram Profile URL
              </label>
              <input
                id="vv-set-insta"
                value={draftSettings.instagramUrl}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, instagramUrl: e.target.value })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-upi-id" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Merchant UPI ID (shown after order)
              </label>
              <input
                id="vv-set-upi-id"
                value={draftSettings.upiId || ''}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, upiId: e.target.value })
                }
                placeholder="valorevitae@okicici"
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-upi-qr" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                UPI QR Code Image URL (Optional)
              </label>
              <input
                id="vv-set-upi-qr"
                value={draftSettings.upiQrUrl || ''}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, upiQrUrl: e.target.value })
                }
                placeholder="https://... or leave blank for auto QR"
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vv-set-announcement" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
              Announcement Bar Text
            </label>
            <input
              id="vv-set-announcement"
              value={draftSettings.announcementText}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, announcementText: e.target.value })
              }
              className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
            />
          </div>

          {/* Business Details (shown in footer) */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-4">
            <h3 className="font-editorial text-xl font-medium">Business Details (Footer)</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="vv-set-biz-name" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Business Name
                </label>
                <input
                  id="vv-set-biz-name"
                  maxLength={120}
                  value={draftSettings.businessName || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, businessName: e.target.value })
                  }
                  placeholder="VALOREVITAE"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="vv-set-hours" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Working Hours
                </label>
                <input
                  id="vv-set-hours"
                  maxLength={160}
                  value={draftSettings.serviceHours}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, serviceHours: e.target.value })
                  }
                  placeholder="Mon – Sat · 10:00 AM – 7:00 PM IST"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="vv-set-biz-addr" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Business Address
                </label>
                <input
                  id="vv-set-biz-addr"
                  maxLength={300}
                  value={draftSettings.businessAddress || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, businessAddress: e.target.value })
                  }
                  placeholder="Street, City, State, PIN Code, India"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="vv-set-resp-time" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Typical Response Time
                </label>
                <input
                  id="vv-set-resp-time"
                  maxLength={100}
                  value={draftSettings.responseTime || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, responseTime: e.target.value })
                  }
                  placeholder="Usually replies within 2–4 business hours"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="vv-set-gst" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  GST Number (Optional)
                </label>
                <input
                  id="vv-set-gst"
                  maxLength={30}
                  value={draftSettings.gstNumber || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, gstNumber: e.target.value })
                  }
                  placeholder="Leave blank if not registered"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="vv-set-hero-video" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Home Hero Video URL (Optional — Muted Loop MP4/WebM)
                </label>
                <input
                  id="vv-set-hero-video"
                  maxLength={500}
                  value={draftSettings.heroVideoUrl || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, heroVideoUrl: e.target.value })
                  }
                  placeholder="https://... or /assets/hero.mp4 (leave blank to use hero images)"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-[#292929]/65">
                  Automatically falls back to the 4-slide hero image carousel if blank, failed, or reduced motion is enabled.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="vv-set-shipping" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Standard Shipping (₹)
              </label>
              <input
                id="vv-set-shipping"
                type="number"
                min={0}
                max={10000}
                value={draftSettings.standardShippingFee}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    standardShippingFee: Math.max(0, Math.min(10000, Number(e.target.value) || 0)),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-mem-price" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Membership Price (₹)
              </label>
              <input
                id="vv-set-mem-price"
                type="number"
                min={1}
                max={100000}
                value={draftSettings.membershipPrice}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    membershipPrice: Math.max(1, Math.min(100000, Number(e.target.value) || 1)),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-mem-disc" className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Member Discount (%)
              </label>
              <input
                id="vv-set-mem-disc"
                type="number"
                min={0}
                max={90}
                value={draftSettings.membershipDiscountPercent}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    membershipDiscountPercent: Math.max(0, Math.min(90, Number(e.target.value) || 0)),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-mem-months" className="block text-xs uppercase tracking-[0.14em] text-[#292929]/75 mb-1">
                Validity (Months)
              </label>
              <input
                id="vv-set-mem-months"
                type="number"
                min={1}
                max={120}
                value={draftSettings.membershipDurationMonths}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    membershipDurationMonths: Math.max(1, Math.min(120, Number(e.target.value) || 12)),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="vv-set-free-ship" className="block text-xs uppercase tracking-[0.14em] text-[#292929]/75 mb-1">
                Free Shipping Above (₹)
              </label>
              <input
                id="vv-set-free-ship"
                type="number"
                min={0}
                max={1000000}
                value={draftSettings.freeShippingThreshold}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    freeShippingThreshold: Math.max(0, Math.min(1000000, Number(e.target.value) || 0)),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-bday" className="block text-xs uppercase tracking-[0.14em] text-[#292929]/75 mb-1">
                Birthday Voucher (₹)
              </label>
              <input
                id="vv-set-bday"
                type="number"
                min={0}
                max={100000}
                value={draftSettings.membershipBirthdayVoucherAmount}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    membershipBirthdayVoucherAmount: Math.max(
                      0,
                      Math.min(100000, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="vv-set-guarantee" className="block text-xs uppercase tracking-[0.14em] text-[#292929]/75 mb-1">
                Refund Guarantee (Days)
              </label>
              <input
                id="vv-set-guarantee"
                type="number"
                min={0}
                max={365}
                value={draftSettings.membershipGuaranteeDays}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    membershipGuaranteeDays: Math.max(
                      0,
                      Math.min(365, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={draftSettings.codEnabled}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, codEnabled: e.target.checked })
              }
              className="accent-[#111111]"
            />
            Enable Cash on Delivery (COD)
          </label>

          {/* Storefront Promise & First-Order Offer */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-4">
            <h3 className="font-editorial text-xl font-medium">
              Promise Strip &amp; First-Order Offer
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Exchange Days
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={draftSettings.exchangeDays}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      exchangeDays: Math.max(0, Math.min(90, Math.round(Number(e.target.value) || 0))),
                    })
                  }
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Delivery Days Range
                </label>
                <input
                  value={draftSettings.deliveryDaysRange}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, deliveryDaysRange: e.target.value })
                  }
                  placeholder="4–6"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Newsletter Offer (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={draftSettings.newsletterDiscountPercent}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      newsletterDiscountPercent: Math.max(
                        1,
                        Math.min(25, Math.round(Number(e.target.value) || 10))
                      ),
                    })
                  }
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={draftSettings.newsletterOfferEnabled}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, newsletterOfferEnabled: e.target.checked })
                }
                className="accent-[#111111]"
              />
              Generate single-use first-order coupon on newsletter signup
            </label>
          </div>

          {/* Bundle Deal Rule */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-4">
            <h3 className="font-editorial text-xl font-medium">Bundle Deal Rule</h3>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={draftSettings.bundleRule.enabled}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    bundleRule: { ...draftSettings.bundleRule, enabled: e.target.checked },
                  })
                }
                className="accent-[#111111]"
              />
              Enable bundle discount in cart &amp; checkout
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Match Keyword
                </label>
                <input
                  value={draftSettings.bundleRule.categoryMatch}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      bundleRule: { ...draftSettings.bundleRule, categoryMatch: e.target.value },
                    })
                  }
                  placeholder="shirt"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Min Quantity
                </label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={draftSettings.bundleRule.minQty}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      bundleRule: {
                        ...draftSettings.bundleRule,
                        minQty: Math.max(2, Math.min(20, Math.round(Number(e.target.value) || 2))),
                      },
                    })
                  }
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Discount Per Item (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={draftSettings.bundleRule.discountPerItem}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      bundleRule: {
                        ...draftSettings.bundleRule,
                        discountPerItem: Math.max(
                          0,
                          Math.min(2000, Math.round(Number(e.target.value) || 0))
                        ),
                      },
                    })
                  }
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Bundle Label (shown in cart)
              </label>
              <input
                value={draftSettings.bundleRule.label}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    bundleRule: { ...draftSettings.bundleRule, label: e.target.value },
                  })
                }
                placeholder="2 or more shirts: ₹200 off each"
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* PIN Code Delivery Table */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-3">
            <h3 className="font-editorial text-xl font-medium">PIN Code Delivery Table</h3>
            <div className="space-y-2">
              {draftSettings.pinDeliveryTable.map((row, idx) => (
                <div key={`${row.prefix}-${idx}`} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="border border-[#111111]/15 bg-[#111111] px-2.5 py-1 font-medium tabular-nums">
                    {row.prefix}xxx
                  </span>
                  <span className="flex-1 min-w-[120px]">{row.region}</span>
                  <span className="tabular-nums text-[#6E5221]">
                    {row.minDays}–{row.maxDays} days
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings({
                        ...draftSettings,
                        pinDeliveryTable: draftSettings.pinDeliveryTable.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              <input
                placeholder="Prefix (e.g. 40)"
                value={newPinPrefix}
                onChange={(e) => setNewPinPrefix(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                placeholder="Region (e.g. Mumbai)"
                value={newPinRegion}
                onChange={(e) => setNewPinRegion(e.target.value)}
                className="border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <div className="flex gap-1">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={newPinMin}
                  onChange={(e) => setNewPinMin(e.target.value)}
                  placeholder="Min"
                  className="w-1/2 border border-[#111111]/20 bg-white px-2 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={35}
                  value={newPinMax}
                  onChange={(e) => setNewPinMax(e.target.value)}
                  placeholder="Max"
                  className="w-1/2 border border-[#111111]/20 bg-white px-2 py-1.5 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newPinPrefix || !newPinRegion.trim()) return;
                  const minDays = Math.max(1, Math.min(30, Number(newPinMin) || 3));
                  const maxDays = Math.max(minDays, Math.min(35, Number(newPinMax) || 5));
                  setDraftSettings({
                    ...draftSettings,
                    pinDeliveryTable: [
                      ...draftSettings.pinDeliveryTable,
                      { prefix: newPinPrefix, region: newPinRegion.trim().slice(0, 60), minDays, maxDays },
                    ],
                  });
                  setNewPinPrefix('');
                  setNewPinRegion('');
                }}
                className="border border-[#111111]/30 px-3 py-1.5 text-xs uppercase tracking-[0.12em] cursor-pointer"
              >
                Add Rule
              </button>
            </div>
          </div>

          {/* Size Charts Editor */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-3">
            <h3 className="font-editorial text-xl font-medium">
              Size Charts (stored in inches; auto-converts to cm)
            </h3>
            <div className="flex flex-wrap gap-2">
              {(['shirts', 'trousers', 'denim'] as SizeChartKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveChartEditKey(key)}
                  className={`border px-3 py-1 text-xs uppercase tracking-[0.12em] cursor-pointer ${
                    activeChartEditKey === key
                      ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                      : 'border-[#111111]/15'
                  }`}
                >
                  {(draftSettings.sizeCharts[key] || DEFAULT_SIZE_CHARTS[key]).label}
                </button>
              ))}
            </div>
            {(() => {
              const chart = draftSettings.sizeCharts[activeChartEditKey] || DEFAULT_SIZE_CHARTS[activeChartEditKey];
              const isTops = chart.type === 'tops';
              const updateChart = (nextChart: typeof chart) => {
                setDraftSettings({
                  ...draftSettings,
                  sizeCharts: {
                    ...draftSettings.sizeCharts,
                    [activeChartEditKey]: nextChart,
                  },
                });
              };
              return (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                      How to measure help text
                    </label>
                    <textarea
                      rows={2}
                      value={chart.howToMeasure}
                      onChange={(e) => updateChart({ ...chart, howToMeasure: e.target.value })}
                      className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-[10px] uppercase text-[#292929]/70">
                          <th className="p-1">Size</th>
                          {isTops ? (
                            <>
                              <th className="p-1">Chest</th>
                              <th className="p-1">Shoulder</th>
                              <th className="p-1">Length</th>
                              <th className="p-1">Sleeve</th>
                            </>
                          ) : (
                            <>
                              <th className="p-1">Waist</th>
                              <th className="p-1">Hip</th>
                              <th className="p-1">Length</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {chart.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            <td className="p-1">
                              <input
                                value={row.size}
                                onChange={(e) => {
                                  const rows = [...chart.rows];
                                  rows[rIdx] = { ...rows[rIdx], size: e.target.value };
                                  updateChart({ ...chart, rows });
                                }}
                                className="w-14 border border-[#111111]/15 bg-white px-1.5 py-1"
                              />
                            </td>
                            {(isTops
                              ? (['chest', 'shoulder', 'length', 'sleeve'] as const)
                              : (['waist', 'hip', 'length'] as const)
                            ).map((col) => (
                              <td key={col} className="p-1">
                                <input
                                  value={row[col] || ''}
                                  onChange={(e) => {
                                    const rows = [...chart.rows];
                                    rows[rIdx] = { ...rows[rIdx], [col]: e.target.value };
                                    updateChart({ ...chart, rows });
                                  }}
                                  className="w-16 border border-[#111111]/15 bg-white px-1.5 py-1"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* FAQ Accordion Editor */}
          <div className="border-t border-[#111111]/12 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-editorial text-xl font-medium">
                FAQ Accordion Questions
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraftSettings({ ...draftSettings, faqItems: DEFAULT_FAQ_ITEMS })
                }
                className="text-xs uppercase tracking-[0.14em] text-[#6E5221] hover:underline cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>
            <div className="space-y-3">
              {((draftSettings.faqItems && draftSettings.faqItems.length > 0)
                ? draftSettings.faqItems
                : DEFAULT_FAQ_ITEMS
              ).map((faq, idx, arr) => (
                <div
                  key={faq.id || idx}
                  className="border border-[#111111]/12 bg-[#F6F2EA]/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      aria-label={`FAQ ${idx + 1} category`}
                      value={faq.category}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...faq, category: e.target.value as FaqCategory };
                        setDraftSettings({ ...draftSettings, faqItems: next });
                      }}
                      className="border border-[#111111]/20 bg-white px-2 py-1 text-xs"
                    >
                      {(['Sizing', 'Delivery', 'Returns & Exchange', 'Payment', 'Membership'] as FaqCategory[]).map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings({
                          ...draftSettings,
                          faqItems: arr.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    aria-label={`FAQ ${idx + 1} question`}
                    maxLength={220}
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...arr];
                      next[idx] = { ...faq, question: e.target.value };
                      setDraftSettings({ ...draftSettings, faqItems: next });
                    }}
                    placeholder="Question"
                    className="w-full border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs font-medium"
                  />
                  <textarea
                    aria-label={`FAQ ${idx + 1} answer`}
                    rows={2}
                    maxLength={1000}
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...arr];
                      next[idx] = { ...faq, answer: e.target.value };
                      setDraftSettings({ ...draftSettings, faqItems: next });
                    }}
                    placeholder="Answer"
                    className="w-full border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="border border-dashed border-[#111111]/25 p-3 space-y-2">
              <p className="text-xs uppercase tracking-[0.14em] text-[#6E5221]">
                Add New FAQ Question
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  aria-label="New FAQ category"
                  value={newFaqCategory}
                  onChange={(e) => setNewFaqCategory(e.target.value as FaqCategory)}
                  className="border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs"
                >
                  {(['Sizing', 'Delivery', 'Returns & Exchange', 'Payment', 'Membership'] as FaqCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
                <input
                  placeholder="Question text"
                  maxLength={220}
                  value={newFaqQuestion}
                  onChange={(e) => setNewFaqQuestion(e.target.value)}
                  className="sm:col-span-2 border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Answer text"
                maxLength={1000}
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                className="w-full border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const q = newFaqQuestion.trim();
                  const a = newFaqAnswer.trim();
                  if (!q || !a) return;
                  const base =
                    draftSettings.faqItems && draftSettings.faqItems.length > 0
                      ? draftSettings.faqItems
                      : DEFAULT_FAQ_ITEMS;
                  if (base.length >= 30) {
                    setAdminError('Maximum 30 FAQ items allowed.');
                    return;
                  }
                  setDraftSettings({
                    ...draftSettings,
                    faqItems: [
                      ...base,
                      {
                        id: generateSafeId('faq'),
                        category: newFaqCategory,
                        question: q.slice(0, 220),
                        answer: a.slice(0, 1000),
                      },
                    ],
                  });
                  setNewFaqQuestion('');
                  setNewFaqAnswer('');
                }}
                className="border border-[#111111]/30 px-4 py-1.5 text-xs uppercase tracking-[0.12em] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
              >
                Add Question
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
          >
            {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
