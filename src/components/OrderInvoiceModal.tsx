import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { formatINR, formatPaymentMethod } from '../data/seed';
import { Order, SiteSettings } from '../types';
import { BrandMark } from './BrandMark';

interface OrderInvoiceModalProps {
  order: Order | null;
  settings: SiteSettings;
  onClose: () => void;
}

export function OrderInvoiceModal({
  order,
  settings,
  onClose,
}: OrderInvoiceModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice for order ${order.id}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto backdrop-blur-[2px]"
    >
      <div className="relative w-full max-w-2xl bg-[#F6F2EA] border border-[#111111]/20 shadow-2xl my-8">
        <div className="no-print flex items-center justify-between border-b border-[#111111]/15 px-6 py-4 bg-[#ECE6DA]/70">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6844B]">
            Tax Invoice &amp; Order Summary
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 text-[#111111]/70 hover:text-[#111111] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div id="vv-printable-invoice" className="p-6 sm:p-10 space-y-8 text-[#111111] bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#111111]/15 pb-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <BrandMark variant="monogram" className="h-8 w-8" />
                <BrandMark variant="wordmark" className="text-xl text-[#111111]" />
              </div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6844B]">
                Elevate Your Presence. Define Your Value.
              </p>
              <p className="text-xs text-[#292929]/70">
                {settings.businessEmail} · {settings.supportPhone}
              </p>
            </div>

            <div className="text-left sm:text-right text-xs space-y-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#292929]/60">
                Invoice / Receipt
              </p>
              <p className="font-semibold text-sm tabular-nums">{order.id}</p>
              <p className="text-[#292929]/75">
                Date:{' '}
                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              <p className="uppercase tracking-[0.12em] text-[#A6844B] font-semibold">
                Order: {order.orderStatus}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#292929]/60">
                Billed &amp; Shipped To
              </p>
              <p className="font-semibold text-sm">{order.customerName}</p>
              <p className="text-[#292929]/80">{order.address}</p>
              <p className="text-[#292929]/80">
                {order.city}, {order.state} — {order.pinCode}
              </p>
              <p className="text-[#292929]/75">
                Phone: {order.phone} · Email: {order.email}
              </p>
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#292929]/60">
                Payment &amp; Dispatch Details
              </p>
              <p className="font-medium">
                Method: {formatPaymentMethod(order.paymentMethod)}
              </p>
              {order.paymentReference && (
                <p className="text-[#292929]/80">Ref: {order.paymentReference}</p>
              )}
              <p className="uppercase tracking-[0.12em]">
                Payment Status: <strong>{order.paymentStatus}</strong>
              </p>
              {order.courierName && (
                <p className="text-[#292929]/80">
                  Courier: {order.courierName}
                  {order.trackingNumber ? ` · AWB ${order.trackingNumber}` : ''}
                </p>
              )}
              {order.estimatedDelivery && (
                <p className="text-[#292929]/80">Est. Delivery: {order.estimatedDelivery}</p>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border-t border-b border-[#111111]/15">
            <table className="w-full text-left text-xs sm:text-sm tabular-nums">
              <thead className="border-b border-[#111111]/15 text-[10px] uppercase tracking-[0.16em] text-[#292929]/70">
                <tr>
                  <th className="py-3 pr-4">Garment</th>
                  <th className="py-3 px-2">Size / Color</th>
                  <th className="py-3 px-2 text-center">Qty</th>
                  <th className="py-3 pl-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/10">
                {order.items.map((item) => (
                  <tr key={`${item.productId}-${item.size}-${item.color}`}>
                    <td className="py-3 pr-4 font-medium">{item.name}</td>
                    <td className="py-3 px-2 text-[#292929]/75">
                      {item.size} · {item.color}
                    </td>
                    <td className="py-3 px-2 text-center">{item.quantity}</td>
                    <td className="py-3 pl-4 text-right">
                      {formatINR(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-2 text-xs sm:text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#292929]/75">Subtotal (Incl. Taxes)</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {order.membershipDiscount > 0 && (
              <div className="flex justify-between text-[#A6844B]">
                <span>Privilege Discount</span>
                <span>−{formatINR(order.membershipDiscount)}</span>
              </div>
            )}
            {order.couponDiscount > 0 && (
              <div className="flex justify-between text-[#A6844B]">
                <span>Coupon ({order.couponCode || 'Applied'})</span>
                <span>−{formatINR(order.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#292929]/75">Shipping</span>
              <span>{order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[#111111]/20 pt-2 text-base font-semibold">
              <span>Grand Total</span>
              <span>{formatINR(order.total)}</span>
            </div>
          </div>

          <p className="border-t border-[#111111]/10 pt-4 text-center text-[11px] text-[#292929]/60">
            Thank you for choosing VALOREVITAE. This is an official order summary generated from your client account.
          </p>
        </div>
      </div>
    </div>
  );
}
