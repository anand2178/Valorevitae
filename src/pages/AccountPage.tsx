import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  FileText,
  Gift,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  daysRemaining,
  formatDisplayDate,
  formatINR,
  formatMemberNumber,
  formatMembershipDuration,
  formatPaymentMethod,
  generateSafeId,
  getDaysInMonth,
  INDIAN_STATES,
  MONTH_NAMES,
} from '../data/seed';
import {
  AppRoute,
  Membership,
  Order,
  OrderStatus,
  Product,
  SavedAddress,
  SiteSettings,
  UserBirthday,
} from '../types';
import { MembershipCard } from '../components/MembershipCard';
import { AuthPanel } from '../components/AuthPanel';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface AccountPageProps {
  user: User | null;
  orders: Order[];
  memberships: Membership[];
  products: Product[];
  wishlist: string[];
  savedAddresses: SavedAddress[];
  userBirthday: UserBirthday | null;
  settings: SiteSettings;
  isAdmin: boolean;
  initialTab?: 'membership' | 'orders' | 'addresses' | 'wishlist';
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onReorder: (order: Order) => void;
  onSaveAddresses: (addresses: SavedAddress[]) => Promise<void>;
  onSaveBirthday: (birthday: { birthMonth: number; birthDay: number }) => Promise<void>;
  onToggleWhatsappConsent: (membership: Membership) => Promise<void>;
  onViewProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
}

const ORDER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export function AccountPage({
  user,
  orders,
  memberships,
  products,
  wishlist,
  savedAddresses,
  userBirthday,
  settings,
  isAdmin,
  initialTab = 'membership',
  onSignOut,
  onCancelOrder,
  onReorder,
  onSaveAddresses,
  onSaveBirthday,
  onToggleWhatsappConsent,
  onViewProduct,
  onNavigate,
}: AccountPageProps) {
  const [tab, setTab] = useState<'membership' | 'orders' | 'addresses' | 'wishlist'>(initialTab);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [copiedTrackingId, setCopiedTrackingId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // New address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user?.displayName || '');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [bdayMonth, setBdayMonth] = useState(
    userBirthday?.birthMonth ? String(userBirthday.birthMonth) : ''
  );
  const [bdayDay, setBdayDay] = useState(
    userBirthday?.birthDay ? String(userBirthday.birthDay) : ''
  );
  const [savingBirthday, setSavingBirthday] = useState(false);

  useEffect(() => {
    setBdayMonth(userBirthday?.birthMonth ? String(userBirthday.birthMonth) : '');
    setBdayDay(userBirthday?.birthDay ? String(userBirthday.birthDay) : '');
  }, [userBirthday?.birthMonth, userBirthday?.birthDay]);

  useEffect(() => {
    if (user?.displayName) {
      setAddrName((prev) => prev || user.displayName || '');
    }
  }, [user?.displayName]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 lg:py-20 text-center">
        <UserIcon className="mx-auto h-10 w-10 text-[#6E5221] mb-4" />
        <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221]">
          Client Portal
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Your VALOREVITAE Account
        </h1>
        <p className="mt-3 text-sm text-[#292929]/75 leading-relaxed">
          Sign in with Google or Email &amp; Password to access your order history, wishlist, and digital VALOREVITAE Privilege Membership card.
        </p>
        <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/45 p-6 sm:p-8">
          <AuthPanel />
        </div>
      </div>
    );
  }

  const latestMembership = memberships[0] || null;
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  const handleCopyTracking = (tracking: string, orderId: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(tracking).catch(() => {});
    }
    setCopiedTrackingId(orderId);
    window.setTimeout(() => setCopiedTrackingId(null), 2000);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError(null);
    const cleanName = (addrName.trim() || user.displayName || 'Client').slice(0, 120);
    const cleanPhone = addrPhone.replace(/\D/g, '').slice(0, 10);
    const cleanLine = addrLine.trim().slice(0, 300);
    const cleanCity = addrCity.trim().slice(0, 80);
    const cleanState = addrState.trim().slice(0, 80);
    const cleanPin = addrPin.replace(/\D/g, '').slice(0, 6);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setAccountError('Please enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }
    if (!cleanLine || !cleanCity || !cleanState) {
      setAccountError('Please complete street address, city, and state.');
      return;
    }
    if (!/^[1-9]\d{5}$/.test(cleanPin)) {
      setAccountError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setSavingAddress(true);
    try {
      const next: SavedAddress = {
        id: generateSafeId('addr'),
        label: addrLabel.trim().slice(0, 30) || 'Home',
        fullName: cleanName,
        phone: cleanPhone,
        address: cleanLine,
        city: cleanCity,
        state: cleanState,
        pinCode: cleanPin,
      };
      await onSaveAddresses([next, ...savedAddresses].slice(0, 8));
      setAddrLine('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      setAddrPhone('');
    } catch (err) {
      console.error('Save address failed:', err);
      setAccountError('Unable to save address right now. Please try again.');
    } finally {
      setSavingAddress(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8 min-h-[70vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/15 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221]">
            Welcome Back
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-medium">
            {user.displayName || user.email}
          </h1>
          <p className="text-xs text-[#292929]/75 mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="light" />
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 border border-[#C5A46D] bg-[#111111] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard
            </button>
          )}
          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-2 border border-[#111111]/20 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:border-[#111111] cursor-pointer luxury-transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#111111]/12 mt-6 mb-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'membership', label: 'My Privilege Membership', icon: Crown },
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'addresses', label: `Addresses (${savedAddresses.length})`, icon: MapPin },
          { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                setAccountError(null);
                setTab(item.id as typeof tab);
              }}
              className={`inline-flex items-center gap-2 px-5 py-3 text-xs uppercase tracking-[0.16em] whitespace-nowrap cursor-pointer luxury-transition ${
                tab === item.id
                  ? 'border-b-2 border-[#111111]/30 text-[#111111] font-semibold'
                  : 'text-[#292929]/75 hover:text-[#111111]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {accountError && (
        <div className="mb-6 border border-[#C5A46D]/45 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {accountError}
        </div>
      )}

      {/* Membership Tab */}
      {tab === 'membership' && (
        <section className="space-y-8">
          <h2 className="font-editorial text-3xl font-medium">
            My VALOREVITAE Membership
          </h2>

          {!latestMembership ? (
            <div className="border border-[#C5A46D]/40 bg-[#111111] text-[#F6F2EA] p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="max-w-lg space-y-3">
                <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                  Private Club Invitation
                </p>
                <h3 className="font-editorial text-3xl font-medium">
                  Unlock {settings.membershipDiscountPercent}% Off &amp; Free Delivery
                </h3>
                <p className="text-sm text-[#F6F2EA]/80 leading-relaxed">
                  Join the VALOREVITAE Privilege Membership for ₹{settings.membershipPrice} for {formatMembershipDuration(settings.membershipDurationMonths)}.
                </p>
                <button
                  onClick={() => onNavigate('membership')}
                  className="mt-2 bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  Join Now
                </button>
              </div>
              <MembershipCard
                membership={{
                  customerName: user.displayName || 'MEMBER',
                  membershipId: 'VV-PRIV-PREVIEW',
                  status: 'preview',
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
              <div className="lg:col-span-6">
                <MembershipCard membership={latestMembership} showActions />
              </div>
              <div className="lg:col-span-6 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 sm:p-8 space-y-4 text-sm">
                {latestMembership.memberNumber && (
                  <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                    <span className="text-[#292929]/70">Member Number</span>
                    <span className="font-semibold tabular-nums text-[#6E5221]">
                      {formatMemberNumber(latestMembership.memberNumber)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Membership ID</span>
                  <span className="font-semibold tabular-nums">{latestMembership.membershipId}</span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Status</span>
                  <span className="uppercase tracking-[0.14em] text-[#6E5221] font-semibold">
                    {latestMembership.status}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Payment Status</span>
                  <span className="uppercase tracking-[0.12em]">
                    {latestMembership.paymentStatus}
                    {latestMembership.paymentMethod
                      ? ` · ${formatPaymentMethod(latestMembership.paymentMethod)}`
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#111111]/10 pb-3">
                  <span className="text-[#292929]/70">Days Remaining</span>
                  <span className="tabular-nums font-medium">
                    {latestMembership.status === 'active'
                      ? `${daysRemaining(latestMembership.expiresAt)} days`
                      : '—'}
                  </span>
                </div>

                {/* Birthday Voucher Box / Private Birthday Editor */}
                {(() => {
                  const currentMonth = new Date().getMonth() + 1;
                  const isBirthdayMonth =
                    latestMembership.status === 'active' &&
                    userBirthday?.birthMonth === currentMonth;
                  const voucherAmount = settings.membershipBirthdayVoucherAmount ?? 300;
                  const maxDays = bdayMonth ? getDaysInMonth(Number(bdayMonth)) : 31;

                  return (
                    <div className="border-t border-[#111111]/10 pt-4 space-y-3">
                      {isBirthdayMonth ? (
                        <div className="border border-[#C5A46D] bg-[#111111] p-4 text-[#F6F2EA] space-y-1.5">
                          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] font-semibold">
                            <Gift className="h-4 w-4 shrink-0" />
                            Your birthday voucher
                          </p>
                          <p className="font-editorial text-2xl">
                            Rs {voucherAmount} Birthday Gift Voucher
                          </p>
                          <p className="text-xs text-[#F6F2EA]/80 leading-relaxed">
                            Happy birthday month! Message us on WhatsApp with your Member ID ({latestMembership.membershipId}) to redeem your Rs {voucherAmount} birthday voucher this month.
                          </p>
                        </div>
                      ) : userBirthday ? (
                        <div className="text-xs text-[#292929]/80">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
                            <Gift className="h-3.5 w-3.5 text-[#6E5221]" />
                            Birthday saved privately:
                          </span>{' '}
                          {userBirthday.birthDay} {MONTH_NAMES[userBirthday.birthMonth - 1]} (Your Rs {voucherAmount} birthday voucher unlocks here during {MONTH_NAMES[userBirthday.birthMonth - 1]}.)
                        </div>
                      ) : null}

                      <div className="space-y-2">
                        <p className="text-xs uppercase tracking-[0.14em] text-[#292929]/75">
                          {userBirthday ? 'Update Birthday (Private · Day & Month)' : 'Save Birthday for Voucher (Day & Month)'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <select
                            aria-label="Birth month"
                            value={bdayMonth}
                            onChange={(e) => {
                              const nextM = e.target.value;
                              setBdayMonth(nextM);
                              if (nextM && bdayDay) {
                                const max = getDaysInMonth(Number(nextM));
                                if (Number(bdayDay) > max) setBdayDay(String(max));
                              }
                            }}
                            className="flex-1 min-w-[120px] border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#C5A46D]"
                          >
                            <option value="">Month</option>
                            {MONTH_NAMES.map((label, idx) => (
                              <option key={label} value={String(idx + 1)}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Birth day"
                            value={bdayDay}
                            onChange={(e) => setBdayDay(e.target.value)}
                            className="w-20 border border-[#111111]/20 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#C5A46D]"
                          >
                            <option value="">Day</option>
                            {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
                              <option key={d} value={String(d)}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={savingBirthday || !bdayMonth || !bdayDay}
                            onClick={async () => {
                              setAccountError(null);
                              setSavingBirthday(true);
                              try {
                                await onSaveBirthday({
                                  birthMonth: Number(bdayMonth),
                                  birthDay: Number(bdayDay),
                                });
                              } catch (err) {
                                setAccountError(
                                  err instanceof Error ? err.message : 'Unable to save birthday right now.'
                                );
                              } finally {
                                setSavingBirthday(false);
                              }
                            }}
                            className="border border-[#111111]/30 px-4 py-1.5 text-xs uppercase tracking-[0.14em] hover:bg-[#C5A46D] hover:text-[#111111] disabled:opacity-50 cursor-pointer luxury-transition"
                          >
                            {savingBirthday ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-center justify-between pt-2 border-t border-[#111111]/10">
                  <div>
                    <p className="font-medium">WhatsApp Updates</p>
                    <p className="text-xs text-[#292929]/75">{latestMembership.whatsappNumber}</p>
                  </div>
                  <button
                    onClick={async () => {
                      setAccountError(null);
                      try {
                        await onToggleWhatsappConsent(latestMembership);
                      } catch (err) {
                        setAccountError(err instanceof Error ? err.message : 'Unable to update WhatsApp preference.');
                      }
                    }}
                    className="border border-[#111111]/30 px-4 py-1.5 text-xs uppercase tracking-[0.14em] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                  >
                    {latestMembership.whatsappConsent ? 'Opt Out' : 'Opt In'}
                  </button>
                </div>

                {latestMembership.status === 'expired' && (
                  <button
                    onClick={() => onNavigate('membership')}
                    className="w-full mt-3 bg-[#111111] py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] cursor-pointer"
                  >
                    Renew Membership · Rs {settings.membershipPrice}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <section className="space-y-6">
          {orders.length === 0 ? (
            <div className="py-12 text-center border border-[#111111]/12 bg-[#ECE6DA]/40">
              <p className="font-editorial text-2xl">No orders yet</p>
              <button
                onClick={() => onNavigate('men')}
                className="mt-4 bg-[#111111] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === order.orderStatus);
              return (
                <div
                  key={order.id}
                  className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111111]/10 pb-3">
                    <div>
                      <p className="font-medium tabular-nums">{order.id}</p>
                      <p className="text-xs text-[#292929]/75">
                        {formatDisplayDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.14em]">
                      <span className="text-[#292929]/75">
                        {formatPaymentMethod(order.paymentMethod)} · {order.paymentStatus}
                      </span>
                      <span className="text-[#6E5221] font-semibold">{order.orderStatus}</span>
                    </div>
                  </div>

                  {/* Order Tracking Timeline */}
                  {order.orderStatus === 'cancelled' ? (
                    <div className="border border-red-200 bg-red-50/70 px-4 py-2.5 text-xs text-red-700">
                      This order was cancelled.
                    </div>
                  ) : (
                    <div className="py-1">
                      <div className="grid grid-cols-5 gap-2">
                        {ORDER_STEPS.map((step, idx) => {
                          const completed = currentStepIdx >= idx;
                          return (
                            <div key={step.key} className="space-y-1.5">
                              <div
                                className={`h-1 w-full ${
                                  completed ? 'bg-[#C5A46D]' : 'bg-[#111111]/10'
                                }`}
                              />
                              <p
                                className={`text-[10px] uppercase tracking-[0.12em] ${
                                  completed
                                    ? 'text-[#111111] font-semibold'
                                    : 'text-[#292929]/75'
                                }`}
                              >
                                {step.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Courier / AWB Dispatch Info */}
                  {(order.courierName || order.trackingNumber || order.estimatedDelivery) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#111111]/12 bg-[#ECE6DA]/50 px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <Truck className="h-4 w-4 text-[#6E5221] shrink-0" />
                        <span>
                          {order.courierName && <strong>{order.courierName}</strong>}
                          {order.courierName && order.trackingNumber ? ' · ' : ''}
                          {order.trackingNumber && (
                            <span className="tabular-nums">AWB: {order.trackingNumber}</span>
                          )}
                          {order.estimatedDelivery && (
                            <span className="text-[#292929]/75">
                              {' '}
                              · Est. {order.estimatedDelivery}
                            </span>
                          )}
                        </span>
                      </div>
                      {order.trackingNumber && (
                        <button
                          type="button"
                          onClick={() => handleCopyTracking(order.trackingNumber || '', order.id)}
                          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#111111] hover:text-[#6E5221] cursor-pointer"
                        >
                          {copiedTrackingId === order.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#6E5221]" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy AWB
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="divide-y divide-white/5">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}-${item.size}-${item.color}`}
                        className="py-2 flex items-center justify-between gap-4 text-sm"
                      >
                        <span>
                          {item.name} — {item.color}, Size {item.size} × {item.quantity}
                        </span>
                        <span className="tabular-nums">{formatINR(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-3">
                    <span className="font-semibold tabular-nums">
                      Total: {formatINR(order.total)}
                    </span>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#111111] hover:text-[#6E5221] cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#6E5221] hover:text-[#111111] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reorder
                      </button>
                      {['placed', 'confirmed'].includes(order.orderStatus) && (
                        <button
                          type="button"
                          onClick={async () => {
                            setAccountError(null);
                            try {
                              await onCancelOrder(order.id);
                            } catch (err) {
                              console.error('Cancel order failed:', err);
                              setAccountError("We couldn't cancel your order right now. Please try again or message us on WhatsApp.");
                            }
                          }}
                          className="text-xs uppercase tracking-[0.14em] text-red-700 hover:underline cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* Saved Addresses Tab */}
      {tab === 'addresses' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-editorial text-2xl font-medium">Saved Delivery Addresses</h2>
            {savedAddresses.length === 0 ? (
              <div className="border border-[#111111]/12 bg-[#ECE6DA]/40 p-8 text-center">
                <MapPin className="mx-auto h-6 w-6 text-[#6E5221] mb-2" />
                <p className="text-sm text-[#292929]/75">
                  No saved addresses yet. Add one here or save during checkout for one-tap autofill.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="text-xs uppercase tracking-[0.18em] text-[#6E5221] font-semibold">
                        {addr.label}
                      </p>
                      <p className="text-sm font-medium text-[#111111]">{addr.fullName}</p>
                      <p className="text-[#292929]/80">{addr.address}</p>
                      <p className="text-[#292929]/80">
                        {addr.city}, {addr.state} — {addr.pinCode}
                      </p>
                      <p className="text-[#292929]/75">{addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        setAccountError(null);
                        try {
                          await onSaveAddresses(savedAddresses.filter((a) => a.id !== addr.id));
                        } catch {
                          setAccountError('Unable to remove address right now. Please try again.');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-red-700 hover:underline cursor-pointer self-start"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 space-y-4"
          >
            <h3 className="font-editorial text-2xl font-medium flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#6E5221]" />
              Add New Address
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vv-addr-label" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Label *
                </label>
                <input
                  id="vv-addr-label"
                  required
                  maxLength={30}
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Home / Office"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                />
              </div>
              <div>
                <label htmlFor="vv-addr-phone" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Phone *
                </label>
                <input
                  id="vv-addr-phone"
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile"
                  title="Enter a valid 10-digit phone number"
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="vv-addr-name" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Recipient Full Name *
              </label>
              <input
                id="vv-addr-name"
                required
                maxLength={120}
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
              />
            </div>
            <div>
              <label htmlFor="vv-addr-line" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                Street Address *
              </label>
              <textarea
                id="vv-addr-line"
                required
                rows={2}
                maxLength={300}
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="min-w-0">
                <label htmlFor="vv-addr-city" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  City *
                </label>
                <input
                  id="vv-addr-city"
                  required
                  maxLength={80}
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="w-full max-w-full min-w-0 box-border border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="vv-addr-state" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  State *
                </label>
                <select
                  id="vv-addr-state"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  className="w-full max-w-full min-w-0 box-border border border-[#111111]/20 bg-white px-2 py-2 text-xs text-[#111111] focus:outline-none focus:border-[#C5A46D] truncate"
                >
                  <option value="">State / UT</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="vv-addr-pin" className="block text-[10px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  PIN Code *
                </label>
                <input
                  id="vv-addr-pin"
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="6 digits"
                  title="Enter a valid 6-digit PIN code"
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingAddress}
              className="w-full bg-[#111111] py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
            >
              {savingAddress ? 'Saving...' : 'Save Address'}
            </button>
          </form>
        </section>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <section>
          {wishlistedProducts.length === 0 ? (
            <div className="py-12 text-center border border-[#111111]/12 bg-[#ECE6DA]/40">
              <p className="font-editorial text-2xl">Your wishlist is empty</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistedProducts.map((p) => {
                const effPrice = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
                return (
                  <button
                    key={p.id}
                    onClick={() => onViewProduct(p)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-[#111111]">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                    <p className="mt-2 font-editorial text-xl">{p.name}</p>
                    <p className="text-sm tabular-nums">{formatINR(effPrice)}</p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
      <OrderInvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
}
