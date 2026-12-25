import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { getFirebaseDb } from '../lib/firebase';
import { buildOrderLookupKey } from '../lib/commerce';
import { formatINR } from '../data/seed';
import { AppRoute, OrderLookup, SiteSettings } from '../types';

interface OrderLookupPageProps {
  settings: SiteSettings;
  initialOrderId?: string;
  onNavigate: (route: AppRoute) => void;
}

const STEPS: { key: OrderLookup['orderStatus']; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const PAYMENT_LABELS: Record<OrderLookup['paymentMethod'], string> = {
  upi: 'UPI Transfer',
  debit_card: 'Debit Card (Manual)',
  credit_card: 'Credit Card (Manual)',
  netbanking: 'Net Banking (Manual)',
  wallets: 'Wallets (Manual)',
  cod: 'Cash on Delivery',
  card: 'Card (Manual)',
};

export function OrderLookupPage({
  settings,
  initialOrderId = '',
  onNavigate,
}: OrderLookupPageProps) {
  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderLookup | null>(null);

  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmedOrderId = orderId.trim().toUpperCase();
    const rawDigits = phone.replace(/\D/g, '');
    const cleanPhone =
      rawDigits.length === 12 && rawDigits.startsWith('91')
        ? rawDigits.slice(2)
        : rawDigits;

    if (!trimmedOrderId) {
      setError('Please enter your Order ID (for example VV-ORD-...).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number used at checkout (starting with 6–9).');
      return;
    }
    const lookupKey = buildOrderLookupKey(trimmedOrderId, cleanPhone);

    setLoading(true);
    try {
      const { db, doc, getDoc } = await getFirebaseDb();
      const snap = await getDoc(doc(db, 'orderLookups', lookupKey));
      if (!snap.exists()) {
        setError(
          'No matching order found. Please check your Order ID and 10-digit mobile number, or message us on WhatsApp.'
        );
        return;
      }
      setResult(snap.data() as OrderLookup);
    } catch (err) {
      console.error('Order lookup error:', err);
      setError(
        'We could not look up your order right now. Please try again or message us on WhatsApp.'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = result
    ? result.orderStatus === 'confirmed'
      ? 0
      : STEPS.findIndex((s) => s.key === result.orderStatus)
    : -1;

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 lg:px-8 space-y-10">
      <div className="border-b border-[#111111]/15 pb-6 text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Guest Order Tracking
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
          Track Your Order
        </h1>
        <p className="text-sm text-[#292929]/80 max-w-lg mx-auto">
          Enter your Order ID and the 10-digit phone number used at checkout to check live status and courier details.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lookup-order-id"
              className="block text-xs uppercase tracking-[0.14em] text-[#292929]/80 mb-1.5"
            >
              Order ID *
            </label>
            <input
              id="lookup-order-id"
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              placeholder="e.g. VV-ORD-M9X1AB-C3D4"
              className="w-full box-border border border-[#111111]/20 bg-[#ECE6DA]/80 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
            />
          </div>
          <div>
            <label
              htmlFor="lookup-phone"
              className="block text-xs uppercase tracking-[0.14em] text-[#292929]/80 mb-1.5"
            >
              10-Digit Mobile Number *
            </label>
            <input
              id="lookup-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9876543210"
              className="w-full box-border border border-[#111111]/20 bg-[#ECE6DA]/80 px-4 py-3 text-sm focus:outline-none focus:border-[#C5A46D]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#111111] px-8 py-3.5 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] disabled:opacity-60 cursor-pointer luxury-transition"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Checking...' : 'Find Order'}
        </button>

        {error && (
          <div className="border border-red-800/25 bg-red-50/80 px-4 py-3 text-xs text-red-900 space-y-2">
            <p>{error}</p>
            {cleanWa && (
              <a
                href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                  `Hi VALOREVITAE, I need help tracking order ${orderId || ''}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 underline font-medium text-[#111111]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#6E5221]" />
                Message us on WhatsApp
              </a>
            )}
          </div>
        )}
      </form>

      {result && (
        <div className="border border-[#111111]/15 bg-[#ECE6DA]/70 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#111111]/12 pb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#6E5221]">
                Order #{result.orderId}
              </p>
              <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-medium">
                Hi {result.customerFirstName}, here is your order
              </h2>
              <p className="mt-1 text-xs text-[#292929]/75">
                Placed on{' '}
                {new Date(result.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}{' '}
                · Delivering to {result.city}, {result.state}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-[0.14em] text-[#292929]/70">
                Total Amount
              </p>
              <p className="font-editorial text-2xl font-medium tabular-nums">
                {formatINR(result.total)}
              </p>
              <p className="mt-0.5 text-xs uppercase tracking-[0.12em] text-[#6E5221]">
                Payment:{' '}
                <span className="capitalize">
                  {result.paymentStatus}
                </span>{' '}
                · {PAYMENT_LABELS[result.paymentMethod] || result.paymentMethod}
              </p>
            </div>
          </div>

          {/* 4-step status timeline */}
          {result.orderStatus === 'cancelled' ? (
            <div className="flex items-center gap-3 border border-red-800/25 bg-red-50/70 px-4 py-3 text-sm text-red-900">
              <XCircle className="h-5 w-5 shrink-0" />
              <span>This order has been cancelled. Contact us if you have any questions.</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/75">
                  Order Progress
                </p>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#6E5221]">
                  Current: {result.orderStatus === 'confirmed' ? 'Placed · Confirmed' : result.orderStatus}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((step, idx) => {
                  const done = activeStepIdx >= idx;
                  const current = activeStepIdx === idx;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                          done
                            ? 'border-[#111111] bg-[#111111] text-[#D4B77E]'
                            : 'border-[#111111]/15 bg-[#F6F2EA] text-[#292929]/40'
                        } ${current ? 'ring-2 ring-[#C5A46D]/60 ring-offset-1 ring-offset-[#F6F2EA]' : ''}`}
                      >
                        {step.key === 'shipped' ? (
                          <Truck className="h-4 w-4" />
                        ) : step.key === 'packed' ? (
                          <Package className="h-4 w-4" />
                        ) : step.key === 'delivered' ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      <span
                        className={`text-[10px] sm:text-xs uppercase tracking-[0.1em] ${
                          done ? 'text-[#111111] font-medium' : 'text-[#292929]/45'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(result.courierName || result.trackingNumber || result.estimatedDelivery) && (
            <div className="border border-[#C5A46D]/40 bg-[#ECE6DA]/60 px-4 py-3 text-xs sm:text-sm flex flex-wrap gap-x-6 gap-y-2">
              {result.courierName && (
                <div>
                  <span className="text-[#292929]/70 uppercase tracking-[0.12em] text-[10px] block">
                    Courier
                  </span>
                  <span className="font-medium">{result.courierName}</span>
                </div>
              )}
              {result.trackingNumber && (
                <div>
                  <span className="text-[#292929]/70 uppercase tracking-[0.12em] text-[10px] block">
                    AWB / Tracking ID
                  </span>
                  <span className="font-medium tabular-nums">{result.trackingNumber}</span>
                </div>
              )}
              {result.estimatedDelivery && (
                <div>
                  <span className="text-[#292929]/70 uppercase tracking-[0.12em] text-[10px] block">
                    Estimated Delivery
                  </span>
                  <span className="font-medium">{result.estimatedDelivery}</span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/75">
              Items ({result.items.reduce((s, i) => s + i.quantity, 0)})
            </p>
            <div className="divide-y divide-[#111111]/10 border-t border-b border-[#111111]/10">
              {result.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.size}-${idx}`}
                  className="flex items-center gap-4 py-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    width={56}
                    height={72}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-18 w-14 object-cover object-top bg-[#111111] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#111111] truncate">{item.name}</p>
                    <p className="text-xs text-[#292929]/75">
                      {item.color} · Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium tabular-nums shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {cleanWa ? (
              <a
                href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                  `Hi VALOREVITAE, I have a question about order ${result.orderId}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#111111]/25 px-4 py-2 text-xs uppercase tracking-[0.14em] hover:border-[#111111] luxury-transition"
              >
                <MessageCircle className="h-4 w-4 text-[#6E5221]" />
                Need Help on WhatsApp
              </a>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-xs uppercase tracking-[0.16em] text-[#6E5221] hover:text-[#111111] underline cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
