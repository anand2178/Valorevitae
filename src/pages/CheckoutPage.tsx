import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  QrCode,
  Tag,
  Truck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { User } from 'firebase/auth';
import {
  formatINR,
  formatPaymentMethod,
  INDIAN_STATES,
  MAX_ORDER_DISTINCT_ITEMS,
} from '../data/seed';
import { calculateCartTotals } from '../lib/commerce';
import {
  CartItem,
  Coupon,
  Order,
  PaymentMethod,
  Product,
  SavedAddress,
  SiteSettings,
} from '../types';
import { PaymentMethodSelector, UPI_ID_REGEX } from '../components/PaymentMethodSelector';

const ORDER_FAILURE_MESSAGE =
  "We couldn't place your order. Please try again or message us on WhatsApp.";

interface CheckoutFieldErrors {
  customerName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  upi?: string;
}

interface CheckoutPageProps {
  user: User | null;
  items: CartItem[];
  products: Product[];
  savedAddresses: SavedAddress[];
  isMember: boolean;
  settings: SiteSettings;
  appliedCoupon: Coupon | null;
  onSignIn: () => Promise<void>;
  onContinueAsGuest: () => Promise<void>;
  onLinkGoogleAccount: () => Promise<void>;
  onTrackOrder: (orderId: string) => void;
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
  onSubmitOrderUtr: (order: Order, utr: string) => Promise<Order>;
  onContinueShopping: () => void;
  onViewOrders: () => void;
  onOpenMembership: () => void;
}

export function CheckoutPage({
  user,
  items,
  products,
  savedAddresses,
  isMember,
  settings,
  appliedCoupon,
  onSignIn,
  onContinueAsGuest,
  onLinkGoogleAccount,
  onTrackOrder,
  onPlaceOrder,
  onSubmitOrderUtr,
  onContinueShopping,
  onViewOrders,
  onOpenMembership,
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
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [showUtrForm, setShowUtrForm] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [utrSaving, setUtrSaving] = useState(false);
  const [utrError, setUtrError] = useState<string | null>(null);
  const [utrSaved, setUtrSaved] = useState(false);
  const [copiedField, setCopiedField] = useState<'upi' | 'orderId' | null>(null);
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkMsg, setLinkMsg] = useState<string | null>(null);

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

  const clearFieldError = (key: keyof CheckoutFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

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
    setFieldErrors({});
    setError(null);
  };

  const totals = calculateCartTotals(items, products, settings, isMember, appliedCoupon);
  const {
    subtotal,
    membershipDiscount,
    bundleDiscount,
    bundleUnitsNeeded,
    couponEligible,
    couponDiscount,
    shippingFee,
    amountForFreeDelivery,
    freeDeliveryProgress,
    total,
    potentialPrivilegeSavings,
  } = totals;
  const exceedsItemLimit = items.length > MAX_ORDER_DISTINCT_ITEMS;
  const bundleRule = settings.bundleRule;
  const isGuestUser = Boolean(user?.isAnonymous);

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
    if (exceedsItemLimit) {
      setError(`Please keep up to ${MAX_ORDER_DISTINCT_ITEMS} distinct items per order.`);
      return;
    }

    const cleanName = customerName.trim().slice(0, 120);
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    const cleanEmail = email.trim().slice(0, 200);
    const cleanAddress = address.trim().slice(0, 300);
    const cleanCity = city.trim().slice(0, 80);
    const cleanState = state.trim().slice(0, 80);
    const cleanPin = pinCode.replace(/\D/g, '').slice(0, 6);

    const nextErrors: CheckoutFieldErrors = {};
    if (!cleanName) {
      nextErrors.customerName = 'Please enter your full name.';
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!cleanAddress) {
      nextErrors.address = 'Please enter your street address.';
    }
    if (!cleanCity) {
      nextErrors.city = 'Please enter your city.';
    }
    if (!cleanState) {
      nextErrors.state = 'Please select your state or union territory.';
    }
    if (!/^[1-9]\d{5}$/.test(cleanPin)) {
      nextErrors.pinCode = 'Enter a valid 6-digit Indian PIN code.';
    }

    const methodPart = paymentReference.split(' · UTR ')[0];
    if (paymentMethod === 'upi' && methodPart.includes('(')) {
      const match = methodPart.match(/\(([^)]+)\)/);
      const upiHandle = match ? match[1] : '';
      if (!UPI_ID_REGEX.test(upiHandle)) {
        nextErrors.upi = 'Enter a valid UPI ID (such as name@bank) or leave it blank.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields above before placing your order.');
      return;
    }

    setFieldErrors({});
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Order placement failed:', err);
      const msg = err instanceof Error ? err.message : '';
      const isFriendlyBusinessError =
        msg === ORDER_FAILURE_MESSAGE ||
        msg.includes('out of stock') ||
        msg.includes('no longer available') ||
        msg.includes('no longer offered') ||
        msg.includes('unit(s) available') ||
        msg.includes('distinct items per order') ||
        msg.includes('Cash on Delivery is currently unavailable') ||
        msg.includes('shopping bag is empty') ||
        msg.includes('check all delivery') ||
        msg.includes('outside the allowed range') ||
        msg.includes('Privilege Club members only') ||
        msg.includes('Please sign in') ||
        msg.includes('already used this coupon') ||
        msg.includes('already been redeemed') ||
        msg.includes('coupon code is no longer valid');
      setError(isFriendlyBusinessError ? msg : ORDER_FAILURE_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const merchantUpiId = (settings.upiId || '').trim();
    const merchantQrUrl = (settings.upiQrUrl || '').trim();
    const isUpiOrder = confirmedOrder.paymentMethod === 'upi';
    const upiPayUri = merchantUpiId
      ? `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(
          'VALOREVITAE'
        )}&am=${encodeURIComponent(
          String(confirmedOrder.total)
        )}&cu=INR&tn=${encodeURIComponent(confirmedOrder.id)}`
      : '';
    const adminWaDigits = (settings.whatsappNumber || '').replace(/[^\d]/g, '');
    const customerEmail = confirmedOrder.email;
    const itemSummary = confirmedOrder.items
      .map((i) => `${i.name} (${i.size}, x${i.quantity})`)
      .join(', ');
    const orderMessage = [
      `Hello VALOREVITAE,`,
      `Order ID: ${confirmedOrder.id}`,
      `Customer: ${confirmedOrder.customerName} (${confirmedOrder.phone})`,
      `Items: ${itemSummary}`,
      `Total: ${formatINR(confirmedOrder.total)}`,
      `Payment: ${formatPaymentMethod(confirmedOrder.paymentMethod)} (${confirmedOrder.paymentStatus.toUpperCase()})`,
      confirmedOrder.paymentReference ? `Ref: ${confirmedOrder.paymentReference}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const waNotifyUrl = adminWaDigits
      ? `https://wa.me/${adminWaDigits}?text=${encodeURIComponent(orderMessage)}`
      : '';
    const isCodOrder = confirmedOrder.paymentMethod === 'cod';
    const customerMailtoUrl = `mailto:${encodeURIComponent(
      customerEmail
    )}?subject=${encodeURIComponent(
      `VALOREVITAE Order Receipt — ${confirmedOrder.id}`
    )}&body=${encodeURIComponent(
      `${orderMessage}\n\n${
        isCodOrder
          ? 'Please keep the exact amount ready at delivery. Our team will confirm your order on WhatsApp before dispatch.'
          : 'Thank you for shopping with VALOREVITAE. Your payment will be confirmed after manual verification.'
      }`
    )}`;
    const adminMailtoUrl = settings.businessEmail
      ? `mailto:${encodeURIComponent(
          settings.businessEmail
        )}?subject=${encodeURIComponent(
          `New Order Placed — ${confirmedOrder.id} (${formatINR(confirmedOrder.total)})`
        )}&body=${encodeURIComponent(orderMessage)}`
      : '';

    const copyText = async (value: string, field: 'upi' | 'orderId') => {
      try {
        await navigator.clipboard.writeText(value);
        setCopiedField(field);
        window.setTimeout(() => setCopiedField(null), 1800);
      } catch {
        // clipboard unavailable
      }
    };

    const handleUtrSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setUtrError(null);
      const cleanUtr = utrInput.trim().replace(/\s+/g, '');
      if (cleanUtr.length < 6 || cleanUtr.length > 40) {
        setUtrError('Please enter a valid UTR / transaction reference (6–40 characters).');
        return;
      }
      setUtrSaving(true);
      try {
        const updatedOrder = await onSubmitOrderUtr(confirmedOrder, cleanUtr);
        setConfirmedOrder(updatedOrder);
        setUtrSaved(true);
        setShowUtrForm(false);
        setUtrInput('');
      } catch (err) {
        console.error('UTR save failed:', err);
        setUtrError(
          "We couldn't save your UTR reference. Please share it on WhatsApp."
        );
      } finally {
        setUtrSaving(false);
      }
    };

    return (
      <div className="mx-auto max-w-2xl px-6 py-16 pb-28 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#6E5221] mb-4" />
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Order Recorded
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">
          Thank You, {confirmedOrder.customerName}
        </h1>
        <p className="mt-3 text-sm text-[#292929]/85">
          Order ID: <strong className="tabular-nums">{confirmedOrder.id}</strong>
        </p>
        <p className="mt-3 text-sm text-[#111111] max-w-lg mx-auto leading-relaxed font-medium">
          {isCodOrder
            ? `Order placed. Please keep ${formatINR(confirmedOrder.total)} ready at delivery. We will confirm your order on WhatsApp before dispatch.`
            : isUpiOrder
            ? 'Your order is confirmed once your payment is verified. Complete your UPI payment below and tap "I have paid" to enter your UTR reference.'
            : 'Your order is confirmed once your payment is verified.'}
        </p>
        <p className="mt-2 text-xs text-[#292929]/75 max-w-md mx-auto leading-relaxed">
          Payment status:{' '}
          <strong className="capitalize">{confirmedOrder.paymentStatus}</strong> (
          {formatPaymentMethod(confirmedOrder.paymentMethod)}
          {confirmedOrder.paymentReference ? ` · ${confirmedOrder.paymentReference}` : ''}).{' '}
          {isCodOrder
            ? 'Payable on delivery.'
            : 'Orders remain Pending until verified.'}
        </p>

        {/* UPI Payment Instructions, QR Code & UTR Submission */}
        {isUpiOrder && (
          <div className="mt-8 border border-[#C5A46D] bg-[#111111] text-[#F6F2EA] p-6 sm:p-8 text-left space-y-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D4B77E]">
              <QrCode className="h-4 w-4 shrink-0" />
              Complete Your UPI Payment
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="bg-white vv-keep-light p-3 shrink-0">
                {merchantQrUrl ? (
                  <img
                    src={merchantQrUrl}
                    alt={`VALOREVITAE UPI QR code for order ${confirmedOrder.id}`}
                    className="h-40 w-40 object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : upiPayUri ? (
                  <QRCodeSVG
                    value={upiPayUri}
                    size={160}
                    bgColor="#FFFFFF"
                    fgColor="#111111"
                    level="M"
                  />
                ) : (
                  <div className="h-40 w-40 flex items-center justify-center text-center text-xs text-[#111111] px-2">
                    UPI QR is being configured. Message us on WhatsApp to receive the payment QR.
                  </div>
                )}
              </div>

              <div className="flex-1 w-full space-y-3 text-sm tabular-nums">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                    Exact Amount to Pay
                  </p>
                  <p className="font-editorial text-3xl font-medium text-[#F6F2EA]">
                    {formatINR(confirmedOrder.total)}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                    Merchant UPI ID
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2 border border-[#F6F2EA]/20 bg-[#161616] px-3 py-2">
                    <span className="text-xs sm:text-sm break-all text-[#F6F2EA]">
                      {merchantUpiId || 'Will be shared on WhatsApp'}
                    </span>
                    {merchantUpiId && (
                      <button
                        type="button"
                        onClick={() => copyText(merchantUpiId, 'upi')}
                        className="inline-flex items-center gap-1 text-xs text-[#D4B77E] hover:text-[#F6F2EA] cursor-pointer shrink-0"
                        aria-label="Copy Merchant UPI ID"
                      >
                        {copiedField === 'upi' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedField === 'upi' ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                    Payment Note (Enter Order ID)
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2 border border-[#F6F2EA]/20 bg-[#161616] px-3 py-2">
                    <span className="text-xs sm:text-sm font-medium text-[#F6F2EA]">{confirmedOrder.id}</span>
                    <button
                      type="button"
                      onClick={() => copyText(confirmedOrder.id, 'orderId')}
                      className="inline-flex items-center gap-1 text-xs text-[#D4B77E] hover:text-[#F6F2EA] cursor-pointer shrink-0"
                      aria-label="Copy Order ID for payment note"
                    >
                      {copiedField === 'orderId' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedField === 'orderId' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {upiPayUri && (
              <a
                href={upiPayUri}
                className="w-full inline-flex items-center justify-center gap-2 border border-[#C5A46D] py-3 text-xs uppercase tracking-[0.18em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open UPI App ({formatINR(confirmedOrder.total)})
              </a>
            )}

            {!merchantUpiId && !merchantQrUrl && waNotifyUrl && (
              <a
                href={waNotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 border border-[#C5A46D] py-3 text-xs uppercase tracking-[0.18em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Request UPI QR on WhatsApp
              </a>
            )}

            {utrSaved ? (
              <div className="border border-[#C5A46D]/60 bg-[#161616] px-4 py-3 text-xs text-[#D4B77E]">
                Thank you — your UTR reference has been recorded. Your order is confirmed once your payment is verified.
              </div>
            ) : !showUtrForm ? (
              <button
                type="button"
                onClick={() => setShowUtrForm(true)}
                className="w-full bg-[#C5A46D] py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                I have paid
              </button>
            ) : (
              <form onSubmit={handleUtrSubmit} className="space-y-3 border-t border-[#F6F2EA]/15 pt-4">
                <label
                  htmlFor="vv-postorder-utr"
                  className="block text-xs uppercase tracking-[0.14em] text-[#D4B77E]"
                >
                  Enter 12-Digit UTR / Transaction Reference *
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="vv-postorder-utr"
                    type="text"
                    required
                    maxLength={40}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 432198765432"
                    className="flex-1 box-border border border-[#F6F2EA]/25 bg-[#161616] px-3.5 py-2.5 text-sm text-[#F6F2EA] placeholder:text-[#F6F2EA]/50 focus:outline-none focus:border-[#C5A46D]"
                  />
                  <button
                    type="submit"
                    disabled={utrSaving}
                    className="bg-[#C5A46D] px-6 py-2.5 text-xs uppercase tracking-[0.18em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] disabled:opacity-60 cursor-pointer luxury-transition whitespace-nowrap"
                  >
                    {utrSaving ? 'Saving...' : 'Submit UTR'}
                  </button>
                </div>
                {utrError && (
                  <p className="text-xs text-red-400" role="alert">
                    {utrError}
                  </p>
                )}
              </form>
            )}
          </div>
        )}

        <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 text-left text-sm space-y-2 tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#292929]/75">Subtotal</span>
            <span>{formatINR(confirmedOrder.subtotal)}</span>
          </div>
          {confirmedOrder.membershipDiscount > 0 && (
            <div className="flex justify-between text-[#6E5221]">
              <span>Privilege Discount</span>
              <span>−{formatINR(confirmedOrder.membershipDiscount)}</span>
            </div>
          )}
          {Boolean(confirmedOrder.bundleDiscount && confirmedOrder.bundleDiscount > 0) && (
            <div className="flex justify-between text-[#6E5221]">
              <span>Bundle Deal</span>
              <span>−{formatINR(confirmedOrder.bundleDiscount || 0)}</span>
            </div>
          )}
          {confirmedOrder.couponDiscount > 0 && (
            <div className="flex justify-between text-[#6E5221]">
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

        {/* Customer confirmation & admin notification links */}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {waNotifyUrl && (
            <a
              href={waNotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[#111111]/30 bg-white px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#111111] hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Send Confirmation on WhatsApp
            </a>
          )}
          <a
            href={customerMailtoUrl}
            className="inline-flex items-center gap-2 border border-[#111111]/25 px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] luxury-transition"
          >
            <Mail className="h-3.5 w-3.5" />
            Save Receipt by Email
          </a>
          {adminMailtoUrl && (
            <a
              href={adminMailtoUrl}
              className="inline-flex items-center gap-2 border border-[#111111]/25 px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] luxury-transition"
            >
              <Mail className="h-3.5 w-3.5" />
              Notify Store by Email
            </a>
          )}
        </div>

        {/* Post-order guest account upgrade prompt */}
        {(confirmedOrder.isGuest || user?.isAnonymous) && (
          <div className="mt-8 border border-[#C5A46D]/60 bg-[#ECE6DA]/70 p-6 text-left space-y-3">
            <p className="text-xs uppercase tracking-[0.18em] text-[#6E5221] font-medium">
              Optional · Save Your Order History
            </p>
            <h2 className="font-editorial text-2xl font-medium text-[#111111]">
              Create an account to track orders
            </h2>
            <p className="text-xs text-[#292929]/80 leading-relaxed">
              Link Google to save order <strong>{confirmedOrder.id}</strong> under your account, or use your Order ID and mobile number anytime on our Track Order page.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {user?.isAnonymous && (
                <button
                  type="button"
                  disabled={linkLoading}
                  onClick={async () => {
                    setLinkLoading(true);
                    setLinkMsg(null);
                    try {
                      await onLinkGoogleAccount();
                      setLinkMsg('Account created and linked to this order!');
                    } catch (err) {
                      console.error('Google account link failed:', err);
                      const msg = err instanceof Error ? err.message : '';
                      const isSafeFriendly =
                        msg.startsWith('This Google account already exists') ||
                        msg.startsWith('Sign-in is temporarily unavailable') ||
                        msg.startsWith('Your browser blocked') ||
                        msg.startsWith('Network problem');
                      setLinkMsg(
                        isSafeFriendly
                          ? msg
                          : 'Could not link account right now. You can still track using your Order ID and phone number.'
                      );
                    } finally {
                      setLinkLoading(false);
                    }
                  }}
                  className="bg-[#111111] px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
                >
                  {linkLoading ? 'Linking...' : 'Continue with Google'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onTrackOrder(confirmedOrder.id)}
                className="border border-[#111111]/30 px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-[#111111] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                Track This Order
              </button>
            </div>
            {linkMsg && <p className="text-xs text-[#6E5221]">{linkMsg}</p>}
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {user && !user.isAnonymous ? (
            <button
              onClick={onViewOrders}
              className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] cursor-pointer luxury-transition"
            >
              View My Orders
            </button>
          ) : (
            <button
              onClick={() => onTrackOrder(confirmedOrder.id)}
              className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] cursor-pointer luxury-transition"
            >
              Track Order
            </button>
          )}
          <button
            onClick={onContinueShopping}
            className="border border-[#111111]/30 px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const inputBase = (hasError?: boolean) =>
    `w-full max-w-full box-border min-w-0 border px-3.5 py-2.5 text-sm bg-[#ECE6DA]/75 focus:outline-none ${
      hasError
        ? 'border-red-700 focus:border-red-800'
        : 'border-[#111111]/20 focus:border-[#C5A46D]'
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-12 pb-28 lg:px-8 overflow-x-clip">
      <div className="border-b border-[#111111]/15 pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Secure Checkout
        </p>
        <h1 className="mt-1 font-editorial text-4xl font-medium">Complete Your Order</h1>
      </div>

      {!user ? (
        <div className="max-w-xl border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 sm:p-8 space-y-5">
          <div>
            <p className="font-editorial text-3xl font-medium">How would you like to check out?</p>
            <p className="mt-2 text-sm text-[#292929]/80 leading-relaxed">
              Check out quickly as a guest without creating an account, or sign in with Google to save addresses and view order history automatically.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={guestLoading}
              onClick={async () => {
                setGuestLoading(true);
                setGuestError(null);
                try {
                  await onContinueAsGuest();
                } catch (err) {
                  console.error('Guest sign-in failed:', err);
                  setGuestError(
                    'Guest checkout is temporarily unavailable. Please sign in with Google or message us on WhatsApp.'
                  );
                } finally {
                  setGuestLoading(false);
                }
              }}
              className="flex-1 bg-[#111111] px-6 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
            >
              {guestLoading ? 'Starting...' : 'Continue as Guest'}
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="flex-1 border border-[#111111]/30 px-6 py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              Sign In with Google / Email
            </button>
          </div>
          {guestError && (
            <p className="text-xs text-red-700" role="alert">
              {guestError}
            </p>
          )}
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
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 w-full min-w-0"
        >
          {/* Left: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-8 min-w-0">
            <div className="space-y-4 min-w-0">
              <h2 className="font-editorial text-2xl font-medium">Delivery Details</h2>

              {savedAddresses.length > 0 && (
                <div className="space-y-2 pb-2">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#6E5221] font-medium">
                    Saved Addresses — Tap to Autofill
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((saved) => (
                      <button
                        key={saved.id}
                        type="button"
                        onClick={() => applySavedAddress(saved)}
                        className={`w-full box-border text-left border p-3.5 cursor-pointer luxury-transition ${
                          selectedAddressId === saved.id
                            ? 'border-[#111111]/30 bg-[#111111]'
                            : 'border-[#111111]/15 bg-[#ECE6DA]/55 hover:border-[#111111]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#6E5221] font-semibold">
                          <MapPin className="h-3.5 w-3.5" />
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
                <div className="min-w-0">
                  <label htmlFor="vv-co-name" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="vv-co-name"
                    required
                    maxLength={120}
                    aria-invalid={Boolean(fieldErrors.customerName)}
                    value={customerName}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setCustomerName(e.target.value);
                      clearFieldError('customerName');
                    }}
                    className={inputBase(Boolean(fieldErrors.customerName))}
                  />
                  {fieldErrors.customerName && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {fieldErrors.customerName}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <label htmlFor="vv-co-phone" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="vv-co-phone"
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    placeholder="10-digit Indian mobile"
                    value={phone}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      clearFieldError('phone');
                    }}
                    onBlur={() => {
                      const clean = phone.replace(/\D/g, '');
                      if (clean && !/^[6-9]\d{9}$/.test(clean)) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          phone: 'Enter a valid 10-digit Indian mobile number (starting with 6–9).',
                        }));
                      }
                    }}
                    className={inputBase(Boolean(fieldErrors.phone))}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="vv-co-email" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                  Email Address *
                </label>
                <input
                  id="vv-co-email"
                  required
                  type="email"
                  maxLength={200}
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  onBlur={() => {
                    const clean = email.trim();
                    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        email: 'Enter a valid email address.',
                      }));
                    }
                  }}
                  className={inputBase(Boolean(fieldErrors.email))}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-700" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <label htmlFor="vv-co-address" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                  Street Address *
                </label>
                <textarea
                  id="vv-co-address"
                  required
                  rows={2}
                  maxLength={300}
                  aria-invalid={Boolean(fieldErrors.address)}
                  value={address}
                  onChange={(e) => {
                    setSelectedAddressId(null);
                    setAddress(e.target.value);
                    clearFieldError('address');
                  }}
                  className={inputBase(Boolean(fieldErrors.address))}
                />
                {fieldErrors.address && (
                  <p className="mt-1 text-xs text-red-700" role="alert">
                    {fieldErrors.address}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="min-w-0">
                  <label htmlFor="vv-co-city" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                    City *
                  </label>
                  <input
                    id="vv-co-city"
                    required
                    maxLength={80}
                    aria-invalid={Boolean(fieldErrors.city)}
                    value={city}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setCity(e.target.value);
                      clearFieldError('city');
                    }}
                    className={inputBase(Boolean(fieldErrors.city))}
                  />
                  {fieldErrors.city && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {fieldErrors.city}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <label htmlFor="vv-co-state" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                    State *
                  </label>
                  <select
                    id="vv-co-state"
                    required
                    aria-invalid={Boolean(fieldErrors.state)}
                    value={state}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setState(e.target.value);
                      clearFieldError('state');
                    }}
                    className={`${inputBase(Boolean(fieldErrors.state))} text-[#111111] truncate`}
                  >
                    <option value="">Select State / UT</option>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.state && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {fieldErrors.state}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <label htmlFor="vv-co-pin" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                    PIN Code *
                  </label>
                  <input
                    id="vv-co-pin"
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-invalid={Boolean(fieldErrors.pinCode)}
                    placeholder="6-digit PIN code"
                    value={pinCode}
                    onChange={(e) => {
                      setSelectedAddressId(null);
                      setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      clearFieldError('pinCode');
                    }}
                    onBlur={() => {
                      const clean = pinCode.replace(/\D/g, '');
                      if (clean && !/^[1-9]\d{5}$/.test(clean)) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          pinCode: 'Enter a valid 6-digit Indian PIN code.',
                        }));
                      }
                    }}
                    className={inputBase(Boolean(fieldErrors.pinCode))}
                  />
                  {fieldErrors.pinCode && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {fieldErrors.pinCode}
                    </p>
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="vv-co-instructions" className="block text-xs uppercase tracking-[0.12em] text-[#292929]/80 mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="vv-co-instructions"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Landmark, preferred timing..."
                  maxLength={240}
                  className={inputBase(false)}
                />
              </div>

              {!isGuestUser && !selectedAddressId && (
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

            <div className="space-y-4 min-w-0">
              <h2 className="font-editorial text-2xl font-medium">Payment Method</h2>
              <PaymentMethodSelector
                value={paymentMethod}
                onChange={(method) => {
                  setPaymentMethod(method);
                  clearFieldError('upi');
                }}
                onReferenceChange={(ref) => {
                  handleReferenceChange(ref);
                  clearFieldError('upi');
                }}
                codEnabled={settings.codEnabled}
                theme="light"
              />
              {fieldErrors.upi && (
                <p className="text-xs text-red-700" role="alert">
                  {fieldErrors.upi}
                </p>
              )}
              <p className="text-xs text-[#292929]/80 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#6E5221] shrink-0" />
                Your order is confirmed once your payment is verified.
              </p>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-5 min-w-0">
            <div className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-5 sm:p-8 space-y-5 lg:sticky lg:top-28 box-border">
              <h2 className="font-editorial text-2xl font-medium">Order Summary</h2>

              {/* Free Delivery Bar */}
              <div className="border border-[#111111]/12 bg-[#ECE6DA]/60 px-3.5 py-2.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-[#111111]">
                  <Truck className="h-3.5 w-3.5 text-[#6E5221] shrink-0" />
                  {isMember ? (
                    <span>Free delivery active with Privilege Club.</span>
                  ) : amountForFreeDelivery === 0 ? (
                    <span className="font-medium text-[#6E5221]">
                      Free delivery unlocked!
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatINR(amountForFreeDelivery)}</strong> more for free delivery.
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#C5A46D] transition-all duration-300"
                    style={{ width: `${freeDeliveryProgress}%` }}
                  />
                </div>
              </div>

              {/* Bundle Deal notice */}
              {bundleRule?.enabled && bundleRule.discountPerItem > 0 && (
                <div className="border border-[#C5A46D]/45 bg-[#ECE6DA]/60 px-3.5 py-2 flex items-start gap-2 text-xs text-[#292929]">
                  <Tag className="h-3.5 w-3.5 text-[#6E5221] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-[#111111]">{bundleRule.label}</span>
                    {bundleDiscount > 0 ? (
                      <span className="block text-[#6E5221]">
                        Bundle applied — saving {formatINR(bundleDiscount)}!
                      </span>
                    ) : bundleUnitsNeeded > 0 ? (
                      <span className="block text-[#292929]/75">
                        Add {bundleUnitsNeeded} more eligible{' '}
                        {bundleUnitsNeeded === 1 ? 'item' : 'items'} to unlock this deal.
                      </span>
                    ) : null}
                  </div>
                </div>
              )}

              {!isMember && potentialPrivilegeSavings > 0 && (
                <div className="border border-[#C5A46D] bg-white px-4 py-3.5 text-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Crown className="h-4 w-4 text-[#6E5221] shrink-0 mt-0.5" />
                    <p className="text-xs leading-snug">
                      Join the Privilege Club for ₹{settings.membershipPrice} and save ₹{potentialPrivilegeSavings} on this order
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMembership}
                    className="border border-[#C5A46D] px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-[#6E5221] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition shrink-0 whitespace-nowrap"
                  >
                    Join Privilege Club
                  </button>
                </div>
              )}
              {exceedsItemLimit && (
                <p className="text-xs text-red-700 border border-red-700/30 bg-red-50 px-3 py-2">
                  Maximum {MAX_ORDER_DISTINCT_ITEMS} distinct items are allowed per order. Please remove extra items in your bag.
                </p>
              )}
              <ul className="divide-y divide-[#111111]/10">
                {items.map((item) => (
                  <li key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-12 object-cover object-top bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-sm">
                      <p className="font-medium truncate">{item.name}</p>
                      <p className="text-xs text-[#292929]/75">
                        Size {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm tabular-nums shrink-0">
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
                  <div className="flex justify-between text-[#6E5221]">
                    <span className="inline-flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5" />
                      Privilege ({settings.membershipDiscountPercent}%)
                    </span>
                    <span>−{formatINR(membershipDiscount)}</span>
                  </div>
                )}
                {bundleDiscount > 0 && (
                  <div className="flex justify-between text-[#6E5221]">
                    <span>Bundle Deal</span>
                    <span>−{formatINR(bundleDiscount)}</span>
                  </div>
                )}
                {appliedCoupon && !couponEligible && subtotal < appliedCoupon.minOrderAmount && (
                  <p className="text-xs text-red-700">
                    Coupon {appliedCoupon.code} requires minimum {formatINR(appliedCoupon.minOrderAmount)} subtotal.
                  </p>
                )}
                {appliedCoupon && !couponEligible && isMember && !appliedCoupon.stackableWithMembership && (
                  <p className="text-xs text-red-700">
                    Coupon {appliedCoupon.code} cannot be combined with your Privilege Membership discount.
                  </p>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#6E5221]">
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

              {error && (
                <p className="text-xs text-red-700" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || exceedsItemLimit}
                className="w-full bg-[#111111] py-4 text-xs uppercase tracking-[0.22em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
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
