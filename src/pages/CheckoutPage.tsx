import { useState } from 'react';
import { CheckCircle2, Crown, Lock } from 'lucide-react';
import { User } from 'firebase/auth';
import { formatINR } from '../data/seed';
import { CartItem, Coupon, Order, PaymentMethod, SiteSettings } from '../types';

interface CheckoutPageProps {
  user: User | null;
  items: CartItem[];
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
  }) => Promise<Order>;
  onContinueShopping: () => void;
  onViewOrders: () => void;
}

export function CheckoutPage({
  user,
  items,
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.codEnabled ? 'razorpay' : 'razorpay'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const eligibleSubtotal = items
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
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pinCode: pinCode.trim(),
        deliveryInstructions: deliveryInstructions.trim(),
        paymentMethod,
      });
      setConfirmedOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#A6844B] mb-4" />
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
          Order Recorded
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Thank You, {confirmedOrder.customerName}
        </h1>
        <p className="mt-3 text-sm text-[#292929]/80">
          Order ID: <strong className="tabular-nums">{confirmedOrder.id}</strong>
        </p>
        <p className="mt-2 text-xs text-[#292929]/70 max-w-md mx-auto leading-relaxed">
          Payment status is currently <strong>{confirmedOrder.paymentStatus.toUpperCase()}</strong> ({confirmedOrder.paymentMethod.toUpperCase()}). Orders are never marked paid until payment is confirmed.
        </p>

        <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 text-left text-sm space-y-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#292929]/75">Subtotal</span>
            <span>{formatINR(confirmedOrder.subtotal)}</span>
          </div>
          {confirmedOrder.membershipDiscount > 0 && (
            <div className="flex justify-between text-[#A6844B]">
              <span>Privilege Discount</span>
              <span>−{formatINR(confirmedOrder.membershipDiscount)}</span>
            </div>
          )}
          {confirmedOrder.couponDiscount > 0 && (
            <div className="flex justify-between text-[#A6844B]">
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
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">Secure Checkout</p>
        <h1 className="mt-1 font-editorial text-4xl font-medium">Complete Your Order</h1>
      </div>

      {!user ? (
        <div className="max-w-lg border border-[#111111]/15 bg-[#ECE6DA]/50 p-8 space-y-4">
          <p className="font-editorial text-2xl">Sign in to proceed</p>
          <p className="text-sm text-[#292929]/75">
            Signing in securely links your order history, Privilege Membership discounts, and tracking updates to your account.
          </p>
          <button
            onClick={onSignIn}
            className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
          >
            Sign In with Google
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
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
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    State *
                  </label>
                  <input
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#292929]/70 mb-1">
                    PIN Code *
                  </label>
                  <input
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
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
                  className="w-full border border-[#111111]/25 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-editorial text-2xl font-medium">Payment Method</h2>
              <div className="space-y-2.5">
                {[
                  { id: 'razorpay', label: 'Razorpay (UPI, Cards, Net Banking, Wallets)' },
                  { id: 'upi', label: 'UPI Transfer' },
                  { id: 'card', label: 'Credit / Debit Card' },
                  { id: 'netbanking', label: 'Net Banking' },
                  ...(settings.codEnabled
                    ? [{ id: 'cod', label: 'Cash on Delivery (COD)' }]
                    : []),
                ].map((m) => (
                  <label
                    key={m.id}
                    className={`flex items-center gap-3 border px-4 py-3 text-sm cursor-pointer luxury-transition ${
                      paymentMethod === m.id
                        ? 'border-[#111111] bg-[#ECE6DA]'
                        : 'border-[#111111]/20 bg-white/50 hover:border-[#111111]/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id as PaymentMethod)}
                      className="accent-[#111111]"
                    />
                    <span>{m.label}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-[#292929]/65 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#A6844B]" />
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
                      <p className="text-xs text-[#292929]/65">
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
                  <div className="flex justify-between text-[#A6844B]">
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" />
                      Privilege ({settings.membershipDiscountPercent}%)
                    </span>
                    <span>−{formatINR(membershipDiscount)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#A6844B]">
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
