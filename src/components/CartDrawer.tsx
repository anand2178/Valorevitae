import { useEffect, useState } from 'react';
import { Crown, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  calculateCartPrivilegeSavings,
  formatINR,
  MAX_ORDER_DISTINCT_ITEMS,
} from '../data/seed';
import { CartItem, Coupon, Product, SiteSettings } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  products: Product[];
  isMember: boolean;
  isSignedIn: boolean;
  settings: SiteSettings;
  appliedCoupon: Coupon | null;
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onUpdateSize: (index: number, size: string) => void;
  onRemoveItem: (index: number) => void;
  onApplyCoupon: (code: string) => Promise<string | null>;
  onClearCoupon: () => void;
  onProceedCheckout: () => void;
  onOpenMembership: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  products,
  isMember,
  isSignedIn,
  settings,
  appliedCoupon,
  onClose,
  onUpdateQty,
  onUpdateSize,
  onRemoveItem,
  onApplyCoupon,
  onClearCoupon,
  onProceedCheckout,
  onOpenMembership,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const eligibleSubtotal = items
    .filter((i) => i.membershipEligible)
    .reduce((sum, i) => sum + i.price * i.quantity, 0);

  const membershipDiscount = isMember
    ? Math.round(eligibleSubtotal * (settings.membershipDiscountPercent / 100))
    : 0;

  let couponDiscount = 0;
  if (appliedCoupon && appliedCoupon.active && (!isMember || appliedCoupon.stackableWithMembership)) {
    if (subtotal >= appliedCoupon.minOrderAmount) {
      couponDiscount = Math.round(subtotal * (appliedCoupon.discountPercent / 100));
    }
  }

  const shippingFee =
    items.length === 0
      ? 0
      : isMember || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;

  const total = Math.max(0, subtotal - membershipDiscount - couponDiscount + shippingFee);
  const exceedsItemLimit = items.length > MAX_ORDER_DISTINCT_ITEMS;
  const potentialPrivilegeSavings =
    !isMember && items.length > 0
      ? calculateCartPrivilegeSavings(items, settings).totalSavings
      : 0;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponMsg(null);
    const err = await onApplyCoupon(couponInput.trim().toUpperCase());
    if (err) {
      setCouponMsg(err);
    } else {
      setCouponInput('');
    }
    setApplying(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F6F2EA] text-[#111111] shadow-2xl border-l border-[#111111]/15">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#111111]/15 px-6 py-5">
          <div>
            <h2 className="font-editorial text-2xl font-medium">Shopping Bag</h2>
            <p className="text-xs text-[#292929]/75 mt-0.5">
              {items.reduce((s, i) => s + i.quantity, 0)} item(s)
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-editorial text-2xl text-[#111111]/80 mb-2">
                Your bag is currently empty
              </p>
              <p className="text-sm text-[#292929]/75">
                Explore the signature collection to curate your wardrobe.
              </p>
            </div>
          ) : (
            <>
              {!isMember && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenMembership();
                  }}
                  className="w-full flex items-center justify-between gap-3 bg-[#111111] px-4 py-3.5 text-left text-[#F6F2EA] border border-[#C5A46D]/60 cursor-pointer hover:bg-[#292929] luxury-transition"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Crown className="h-4 w-4 text-[#D4B77E] shrink-0 mt-0.5" />
                    <span className="text-xs leading-snug">
                      {isSignedIn && potentialPrivilegeSavings > 0
                        ? `Add the Privilege Club for Rs ${settings.membershipPrice} and save Rs ${potentialPrivilegeSavings} on this order.`
                        : `Save ${settings.membershipDiscountPercent}% + free delivery with Privilege Club (Rs ${settings.membershipPrice}).`}
                    </span>
                  </div>
                  <span className="text-xs uppercase tracking-[0.12em] text-[#D4B77E] shrink-0 whitespace-nowrap font-medium">
                    {isSignedIn ? 'Explore Club' : 'Join'}
                  </span>
                </button>
              )}

              <ul className="divide-y divide-[#111111]/10">
                {items.map((item, idx) => (
                  <li key={`${item.productId}-${item.size}-${item.color}`} className="py-4 flex gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-24 w-18 object-cover object-top bg-[#ECE6DA] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-editorial text-lg leading-tight truncate">
                          {item.name}
                        </h3>
                        <button
                          onClick={() => onRemoveItem(idx)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#292929]/75 hover:text-red-700 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#292929]/75 mt-0.5">{item.color}</p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label="Select size"
                            value={item.size}
                            onChange={(e) => onUpdateSize(idx, e.target.value)}
                            className="border border-[#111111]/25 bg-transparent px-2 py-1 text-xs focus:outline-none focus:border-[#111111]"
                          >
                            {(() => {
                              const matchedProd = products.find((p) => p.id === item.productId);
                              const availableSizes = matchedProd
                                ? Array.from(new Set([...matchedProd.sizes, item.size]))
                                : [item.size];
                              return availableSizes.map((s) => {
                                const sizeAvail = matchedProd
                                  ? matchedProd.sizeStock &&
                                    typeof matchedProd.sizeStock[s] === 'number'
                                    ? matchedProd.sizeStock[s]
                                    : matchedProd.stock
                                  : 1;
                                const isOutOfStock = s !== item.size && sizeAvail <= 0;
                                return (
                                  <option key={s} value={s} disabled={isOutOfStock}>
                                    {isOutOfStock ? `${s} (Out of stock)` : s}
                                  </option>
                                );
                              });
                            })()}
                          </select>

                          <div className="flex items-center border border-[#111111]/25">
                            <button
                              onClick={() => onUpdateQty(idx, -1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 hover:bg-[#111111]/5 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQty(idx, 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 hover:bg-[#111111]/5 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <span className="text-sm font-medium tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Coupon form */}
              <div className="pt-2">
                <form onSubmit={handleApply} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 min-w-0 box-border border border-[#111111]/25 bg-white/60 px-3 py-2 text-xs uppercase tracking-[0.12em] focus:outline-none focus:border-[#111111]"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="border border-[#111111] px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition shrink-0"
                  >
                    {applying ? 'Applying...' : 'Apply'}
                  </button>
                </form>
                {couponMsg && <p className="mt-1.5 text-xs text-red-700">{couponMsg}</p>}
                {appliedCoupon && (
                  <div className="mt-2 space-y-1 text-xs text-[#292929]">
                    <div className="flex items-center justify-between">
                      <span>
                        Coupon <strong>{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                      </span>
                      <button
                        onClick={onClearCoupon}
                        className="underline text-[#6E5221] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    {subtotal < appliedCoupon.minOrderAmount && (
                      <p className="text-xs text-red-700">
                        Add {formatINR(appliedCoupon.minOrderAmount - subtotal)} more to activate {appliedCoupon.code}.
                      </p>
                    )}
                    {isMember && !appliedCoupon.stackableWithMembership && (
                      <p className="text-xs text-red-700">
                        Coupon {appliedCoupon.code} cannot be combined with your Privilege Membership discount.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer totals */}
        {items.length > 0 && (
          <div className="border-t border-[#111111]/15 px-6 py-5 bg-[#ECE6DA]/60 space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-[#292929]/75">Subtotal</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>

            {membershipDiscount > 0 && (
              <div className="flex justify-between text-sm text-[#7A5E2C]">
                <span>Privilege Discount ({settings.membershipDiscountPercent}%)</span>
                <span className="tabular-nums">−{formatINR(membershipDiscount)}</span>
              </div>
            )}

            {couponDiscount > 0 && (
              <div className="flex justify-between text-sm text-[#7A5E2C]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="tabular-nums">−{formatINR(couponDiscount)}</span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-[#292929]/75">Delivery</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
              </span>
            </div>

            <div className="flex justify-between border-t border-[#111111]/15 pt-3 text-base font-semibold">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatINR(total)}</span>
            </div>

            {exceedsItemLimit && (
              <p className="text-xs text-red-700">
                Maximum {MAX_ORDER_DISTINCT_ITEMS} distinct items are allowed per order.
              </p>
            )}

            <button
              onClick={onProceedCheckout}
              disabled={exceedsItemLimit}
              className="mt-2 w-full bg-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-50 cursor-pointer luxury-transition"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
