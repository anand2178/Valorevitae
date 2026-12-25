import { useEffect, useState } from 'react';
import { Crown, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { formatINR, MAX_ORDER_DISTINCT_ITEMS } from '../data/seed';
import { calculateCartTotals } from '../lib/commerce';
import { getCompactImageUrl } from '../lib/imageSrcSet';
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
  onBrowseCollection?: () => void;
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
  onBrowseCollection,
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

  const totals = calculateCartTotals(items, products, settings, isMember, appliedCoupon);
  const {
    subtotal,
    membershipDiscount,
    bundleDiscount,
    bundleUnitsNeeded,
    couponDiscount,
    shippingFee,
    amountForFreeDelivery,
    freeDeliveryProgress,
    total,
    potentialPrivilegeSavings,
  } = totals;
  const exceedsItemLimit = items.length > MAX_ORDER_DISTINCT_ITEMS;
  const bundleRule = settings.bundleRule;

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
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F6F2EA] text-[#111111] shadow-2xl border-l border-[#111111]/12 animate-vv-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#111111]/12 px-6 py-5">
          <div>
            <h2 className="font-editorial text-2xl font-medium">Shopping Bag</h2>
            <p className="text-xs text-[#292929]/70 mt-0.5 tabular-nums">
              {(() => {
                const count = items.reduce((s, i) => s + i.quantity, 0);
                return `${count} ${count === 1 ? 'item' : 'items'}`;
              })()}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#111111] hover:text-[#6E5221] cursor-pointer luxury-transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center py-12 text-center space-y-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C5A46D]/45 bg-[#ECE6DA]">
                <ShoppingBag className="h-6 w-6 text-[#6E5221]" />
              </div>
              <div className="space-y-1.5">
                <p className="font-editorial text-3xl text-[#111111]">
                  Your bag is waiting
                </p>
                <p className="text-sm text-[#292929]/75 max-w-xs mx-auto leading-relaxed">
                  Nothing in here yet — explore our tailored shirts and Signature Collection pieces to find your next staple.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseCollection?.();
                }}
                className="mt-2 bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <>
              {/* Free Delivery Progress Bar */}
              <div className="border border-[#111111]/12 bg-[#ECE6DA]/65 px-4 py-3 space-y-2">
                <div className="flex items-center gap-2 text-xs text-[#111111]">
                  <Truck className="h-3.5 w-3.5 text-[#6E5221] shrink-0" />
                  {isMember ? (
                    <span>Free delivery active with your Privilege Club membership.</span>
                  ) : amountForFreeDelivery === 0 ? (
                    <span className="font-medium text-[#6E5221]">
                      You&apos;ve unlocked free delivery on this order!
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatINR(amountForFreeDelivery)}</strong> more for free delivery.
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full bg-[#111111]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#C5A46D] transition-all duration-300"
                    style={{ width: `${freeDeliveryProgress}%` }}
                  />
                </div>
              </div>

              {/* Bundle Deal Notice */}
              {bundleRule?.enabled && bundleRule.discountPerItem > 0 && (
                <div className="border border-[#C5A46D]/45 bg-[#ECE6DA]/65 px-4 py-2.5 flex items-start gap-2 text-xs text-[#292929]">
                  <Tag className="h-3.5 w-3.5 text-[#6E5221] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-[#111111]">{bundleRule.label}</span>
                    {bundleDiscount > 0 ? (
                      <span className="block text-[#6E5221] font-medium">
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

              {/* Membership Nudge (shown for all non-members) */}
              {!isMember && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMembership();
                  }}
                  className="w-full flex items-center justify-between gap-3 bg-[#111111] px-4 py-3.5 text-left text-[#F6F2EA] border border-[#C5A46D]/60 cursor-pointer hover:bg-[#1E1E1E] luxury-transition"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Crown className="h-4 w-4 text-[#D4B77E] shrink-0 mt-0.5" />
                    <span className="text-xs leading-snug">
                      {potentialPrivilegeSavings > 0
                        ? `Join the Privilege Club for ₹${settings.membershipPrice} and save ₹${potentialPrivilegeSavings} on this order`
                        : `Join the Privilege Club for ₹${settings.membershipPrice} — ${settings.membershipDiscountPercent}% off eligible pieces + free delivery.`}
                    </span>
                  </div>
                  <span className="text-xs uppercase tracking-[0.12em] text-[#D4B77E] shrink-0 whitespace-nowrap font-medium">
                    {isSignedIn ? 'Join Now' : 'Join'}
                  </span>
                </button>
              )}

              <ul className="divide-y divide-[#111111]/10">
                {items.map((item, idx) => (
                  <li key={`${item.productId}-${item.size}-${item.color}`} className="py-4 flex gap-4">
                    <img
                      src={getCompactImageUrl(item.image)}
                      alt={item.name}
                      width={72}
                      height={96}
                      loading="lazy"
                      decoding="async"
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
                          className="text-[#292929]/60 hover:text-red-700 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#292929]/70 mt-0.5">{item.color}</p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label="Select size"
                            value={item.size}
                            onChange={(e) => onUpdateSize(idx, e.target.value)}
                            className="border border-[#111111]/25 bg-white px-2 py-1 text-xs focus:outline-none focus:border-[#6E5221]"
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

                          <div className="flex items-center border border-[#111111]/25 bg-white">
                            <button
                              onClick={() => onUpdateQty(idx, -1)}
                              aria-label="Decrease quantity"
                              className="p-1.5 hover:bg-[#ECE6DA] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQty(idx, 1)}
                              aria-label="Increase quantity"
                              className="p-1.5 hover:bg-[#ECE6DA] cursor-pointer"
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
                    className="flex-1 min-w-0 box-border border border-[#111111]/25 bg-white px-3 py-2 text-xs uppercase tracking-[0.12em] focus:outline-none focus:border-[#6E5221]"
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
          <div className="border-t border-[#111111]/12 px-6 py-5 bg-[#ECE6DA]/65 space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-[#292929]/75">Subtotal</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>

            {membershipDiscount > 0 && (
              <div className="flex justify-between text-sm text-[#6E5221] font-medium">
                <span>Privilege Discount ({settings.membershipDiscountPercent}%)</span>
                <span className="tabular-nums">−{formatINR(membershipDiscount)}</span>
              </div>
            )}

            {bundleDiscount > 0 && (
              <div className="flex justify-between text-sm text-[#6E5221] font-medium">
                <span>Bundle Deal</span>
                <span className="tabular-nums">−{formatINR(bundleDiscount)}</span>
              </div>
            )}

            {couponDiscount > 0 && (
              <div className="flex justify-between text-sm text-[#6E5221] font-medium">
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

            <div className="flex justify-between border-t border-[#111111]/12 pt-3 text-base font-semibold">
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
              className="mt-2 w-full bg-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] disabled:opacity-50 cursor-pointer luxury-transition"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
