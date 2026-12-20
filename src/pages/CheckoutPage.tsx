import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Crown, Lock, MapPin } from 'lucide-react';
import { User } from 'firebase/auth';
import { formatINR, formatPaymentMethod, INDIAN_STATES } from '../data/seed';
import {
  CartItem,
  Coupon,
  Order,
  PaymentMethod,
  SavedAddress,
  SiteSettings,
} from '../types';
import { PaymentMethodSelector, UPI_ID_REGEX } from '../components/PaymentMethodSelector';

const ORDER_FAILURE_MESSAGE =
  "We couldn't place your order. Please try again or message us on WhatsApp.";

interface CheckoutPageProps {
  user: User | null;
  items: CartItem[];
  savedAddresses: SavedAddress[];
  isMember: boolean;
  settings: SiteSettings;
  appliedCoupon: Coupon | null;
  onSignIn: () => Promise<void>;
  onPlaceOrder: (payload: {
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
  }) => Promise<Order>;
  onContinueShopping: () => void;
  onViewOrders: () => void;
}

export function CheckoutPage({
  user,
  items,
  savedAddresses,
  isMember,
  settings,
  appliedCoupon,
  onSignIn,
  onPlaceOrder,
  onContinueShopping,
  onViewOrders,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentReference, setPaymentReference] = useState<string>('Google Pay');
  const handleReferenceChange = useCallback((ref: string) => setPaymentReference(ref), []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.displayName || '');
    setEmail((prev) => prev || user.email || '');
  }, [user]);

  useEffect(() => {
    if (!settings.codEnabled && paymentMethod === 'cod') {
      setPaymentMethod('upi');
    }
  }, [settings.codEnabled, paymentMethod]);

  const applySavedAddress = (saved: SavedAddress) => {
    const rawDigits = saved.phone.replace(/\D/g, '');
    const normalizedPhone =
      rawDigits.length === 12 && rawDigits.startsWith('91')
        ? rawDigits.slice(2)
        : rawDigits.slice(0, 10);
    const matchedState =
      INDIAN_STATES.find((s) => s.toLowerCase() === saved.state.trim().toLowerCase()) || '';
    setSelectedAddressId(saved.id);
    setCustomerName(saved.fullName);
    setPhone(normalizedPhone);
    setAddress(saved.address);
    setCity(saved.city);
    setState(matchedState);
    setPinCode(saved.pinCode.replace(/\D/g, '').slice(0, 6));
    setSaveAddress(false);
  };

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const eligibleSubtotal = items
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
    items.length === 0
      ? 0
      : isMember || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;
  const total = Math.max(0, subtotal - membershipDiscount - couponDiscount + shippingFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in to place your order.');
      return;
    }
    if (items.length === 0) {
      setError('Your shopping bag is empty.');
      return;
    }
    const cleanName = customerName.trim().slice(0, 120);
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    const cleanEmail = email.trim().slice(0, 200);
    const cleanAddress = address.trim().slice(0, 300);
    const cleanCity = city.trim().slice(0, 80);
    const cleanState = state.trim().slice(0, 80);
    const cleanPin = pinCode.replace(/\D/g, '').slice(0, 6);

    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!cleanAddress || !cleanCity || !cleanState) {
      setError('Please complete your full street address, city, and state.');
      return;
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    const methodPart = paymentReference.split(' · UTR ')[0];
    if (paymentMethod === 'upi' && methodPart.includes('(')) {
      const match = methodPart.match(/\(([^)]+)\)/);
      const upiHandle = match ? match[1] : '';
      if (!UPI_ID_REGEX.test(upiHandle)) {
        setError('Please enter a valid UPI ID (such as name@bank) or leave it blank.');
        return;
      }
    }
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        address: cleanAddress,
        city: cleanCity,
        state: cleanState,
        pinCode: cleanPin,
        deliveryInstructions: deliveryInstructions.trim().slice(0, 240),
        paymentMethod,
        paymentReference,
        saveAddress: saveAddress && !selectedAddressId,
      });
      setConfirmedOrder(order);
    } catch (err) {
      console.error('Order placement failed:', err);
      const msg = err instanceof Error ? err.message : '';
      const isFriendlyBusinessError =
        msg === ORDER_FAILURE_MESSAGE ||
        msg.includes('out of stock') ||
        msg.includes('no longer available') ||
        msg.includes('no longer offered') ||
        msg.includes('unit(s) available') ||
        msg.includes('Cash on Delivery is currently unavailable') ||
        msg.includes('shopping bag is empty') ||
        msg.includes('check all delivery');
      setError(isFriendlyBusinessError ? msg : ORDER_FAILURE_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#7A5E2C] mb-4" />
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A5E2C]">
          Order Recorded
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Thank You, {confirmedOrder.customerName}
        </h1>
        <p className="mt-3 text-sm text-[#292929]/80">
          Order ID: <strong className="tabular-nums">{confirmedOrder.id}</strong>
        </p>
        <p className="mt-2 text-xs text-[#292929]/70 max-w-md mx-auto leading-relaxed">
          Payment status is currently <strong>{confirmedOrder.paymentStatus.toUpperCase()}</strong> ({formatPaymentMethod(confirmedOrder.paymentMethod)}
          {confirmedOrder.paymentReference ? ` · ${confirmedOrder.paymentReference}` : ''}). Orders are never marked paid until payment is confirmed.
        </p>

        <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 text-left text-sm space-y-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#292929]/75">Subtotal</span>
            <span>{formatINR(confirmedOrder.subtotal)}</span>
          </div>
          {confirmedOrder.membershipDiscount > 0 && (
            <div className="flex justify-between text-[#7A5E2C]">
              <span>Privilege Discount</span>
              <span>−{formatINR(confirmedOrder.membershipDiscount)}</span>
            </div>
          )}
          {confirmedOrder.couponDiscount > 0 && (
            <div className="flex justify-between text-[#7A5E2C]">
              <span>Coupon ({confirmedOrder.couponCode})</span>
              <span>−{formatINR(confirmedOrder.couponDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#292929]/75">Shipping</span>
            <span>{confirmedOrder.shippingFee === 0 ? 'Free' : formatINR(confirmedOrder.shippingFee)}</span>
          </div>
          <div className="flex justify-between border-t border-[#111111]/15 pt-2 font-semibold">
            <span>Total</span>
            <span>{formatINR(confirmedOrder.total)}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <button
            onClick={onViewOrders}
            className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
          >
            View My Orders
          </button>
          <button
            onClick={onContinueShopping}
            className="border border-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
      <div className="border-b border-[#111111]/15 pb-6 mb-10">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A5E2C]">Secure Checkout</p>
        <h1 className="mt-1 font-editorial text-4xl font-medium">Complete Your Order</h1>
      </div>

      {!user ? (
        <div className="max-w-lg border border-[#111111]/15 bg-[#ECE6DA]/50 p-8 space-y-4">
          <p className="font-editorial text-2xl">Sign in to proceed</p>
          <p className="text-sm text-[#292929]/75">
            Sign in with Google or Email &amp; Password to securely link your order history, Privilege Membership discounts, and tracking updates to your account.
          </p>
          <button
            onClick={onSignIn}
            className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
          >
            Sign In to Continue
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center space-y-4">
          <p className="font-editorial text-3xl">Your bag is empty</p>
          <button
            onClick={onContinueShopping}
            className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] cursor-pointer"
          >
            Browse Collection
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-medium">Delivery Details</h2>

              {savedAddresses.length > 0 && (
                <div className="space-y-2 pb-2">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A5E2C]">
                    Saved Addresses — Tap to Autofill
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((saved) => (
                      <button
                        key={saved.id}
                        type="button"
                        onClick={() => applySavedAddress(saved)}
                        className={`text-left border p-3.5 cursor-pointer luxury-transition ${
                          selectedAddressId === saved.id
                            ? 'border-[#111111] bg-[#ECE6DA]'
                            : 'border-[#111111]/20 bg-white/55 hover:border-[#111111]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#7A5E2C] font-semibold">
                          <MapPin className="h-3 w-3" />
                          {saved.label}
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#111111]">
                          {saved.fullName} · {saved.phone}
                        </p>
                        <p className="mt-0.5 text-xs text-[#292929]/75 line-clamp-2">
                          {saved.address}, {saved.city}, {saved.state} — {saved.pinCode}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={customerName}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setCustomerName(e.target.value);
                    }}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    placeholder="10-digit mobile number"
                    title="Enter a valid 10-digit mobile number"
                    value={phone}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    }}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  maxLength={200}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Street Address *
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={300}
                  value={address}
                  onChange={(e) => {
                    setSelectedAddressId(null);
                    setAddress(e.target.value);
                  }}
                  className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    City *
                  </label>
                  <input
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setCity(e.target.value);
                    }}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    State *
                  </label>
                  <select
                    required
                    value={state}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setState(e.target.value);
                    }}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="">Select State / UT</option>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    PIN Code *
                  </label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    placeholder="6-digit PIN code"
                    title="Enter a valid 6-digit PIN code"
                    value={pinCode}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    }}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Landmark, preferred timing..."
                  maxLength={240}
                  className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              {!selectedAddressId && (
                <label className="flex items-center gap-2.5 text-xs text-[#292929]/80 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="accent-[#111111]"
                  />
                  <span>Save this delivery address to my account for faster checkout</span>
                </label>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-medium">Payment Method</h2>
              <PaymentMethodSelector
                value={paymentMethod}
                onChange={setPaymentMethod}
                onReferenceChange={handleReferenceChange}
                codEnabled={settings.codEnabled}
                theme="light"
              />
              <p className="text-xs text-[#292929]/75 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#7A5E2C]" />
                Orders remain marked Pending until verified payment confirmation.
              </p>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-5">
            <div className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 sm:p-8 space-y-5 sticky top-28">
              <h2 className="font-editorial text-2xl font-medium">Order Summary</h2>
              <ul className="divide-y divide-[#111111]/10">
                {items.map((item) => (
                  <li key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-12 object-cover object-top bg-[#ECE6DA]"
                    />
                    <div className="flex-1 min-w-0 text-sm">
                      <p className="font-medium truncate">{item.name}</p>
                      <p className="text-xs text-[#292929]/75">
                        Size {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-[#111111]/15 pt-4 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#292929]/75">Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {membershipDiscount > 0 && (
                  <div className="flex justify-between text-[#7A5E2C]">
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" />
                      Privilege ({settings.membershipDiscountPercent}%)
                    </span>
                    <span>−{formatINR(membershipDiscount)}</span>
                  </div>
                )}
                {appliedCoupon && !couponEligible && subtotal < appliedCoupon.minOrderAmount && (
                  <p className="text-[11px] text-red-700">
                    Coupon {appliedCoupon.code} requires minimum {formatINR(appliedCoupon.minOrderAmount)} subtotal.
                  </p>
                )}
                {appliedCoupon && !couponEligible && isMember && !appliedCoupon.stackableWithMembership && (
                  <p className="text-[11px] text-red-700">
                    Coupon {appliedCoupon.code} cannot be combined with your Privilege Membership discount.
                  </p>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#7A5E2C]">
                    <span>Coupon ({appliedCoupon?.code})</span>
                    <span>−{formatINR(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#292929]/75">Delivery</span>
                  <span>{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
                </div>
                <div className="flex justify-between border-t border-[#111111]/15 pt-3 text-base font-semibold">
                  <span>Total Payable</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>

              {error && <p className="text-xs text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#111111] py-4 text-xs uppercase tracking-[0.22em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
              >
                {submitting ? 'Placing Order...' : `Place Order · ${formatINR(total)}`}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
