import { useEffect, useState } from 'react';
import { Banknote, QrCode } from 'lucide-react';
import { PaymentMethod } from '../types';

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  onReferenceChange: (reference: string) => void;
  codEnabled?: boolean;
  theme?: 'light' | 'dark';
}

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Other UPI App'];

export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/;

export function PaymentMethodSelector({
  value,
  onChange,
  onReferenceChange,
  codEnabled = false,
  theme = 'light',
}: PaymentMethodSelectorProps) {
  const [upiApp, setUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('');

  const isDark = theme === 'dark';

  useEffect(() => {
    let ref = '';
    if (value === 'upi') {
      const cleanUpi = upiId.trim();
      ref = cleanUpi ? `${upiApp} (${cleanUpi})` : upiApp;
    } else if (value === 'cod') {
      ref = 'Cash / UPI QR on Delivery';
    }
    onReferenceChange(ref.slice(0, 110));
  }, [value, upiApp, upiId, onReferenceChange]);

  const options: {
    id: PaymentMethod;
    title: string;
    subtitle: string;
    icon: typeof QrCode;
  }[] = [
    {
      id: 'upi',
      title: 'UPI (Direct Payment)',
      subtitle:
        'Pay via Google Pay, PhonePe, Paytm or BHIM using our UPI ID or QR code on the next screen.',
      icon: QrCode,
    },
    ...(codEnabled
      ? [
          {
            id: 'cod' as PaymentMethod,
            title: 'Cash on Delivery (COD)',
            subtitle: 'Pay via cash or UPI QR at your doorstep upon delivery.',
            icon: Banknote,
          },
        ]
      : []),
  ];

  const chipClass = (active: boolean) =>
    isDark
      ? `border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
          active
            ? 'border-[#C5A46D] bg-[#C5A46D] text-[#111111] font-semibold'
            : 'border-[#F6F2EA]/25 text-[#F6F2EA]/85 hover:border-[#C5A46D]/70'
        }`
      : `border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
          active
            ? 'border-[#111111] bg-[#111111] text-[#F6F2EA] font-medium'
            : 'border-[#111111]/25 bg-white text-[#111111] hover:border-[#111111]'
        }`;

  return (
    <div className="space-y-2.5 w-full min-w-0">
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = value === opt.id;
        return (
          <div
            key={opt.id}
            className={`border luxury-transition w-full max-w-full min-w-0 overflow-hidden box-border ${
              isDark
                ? selected
                  ? 'border-[#C5A46D] bg-[#1A1A1A]'
                  : 'border-[#F6F2EA]/20 bg-[#111111]/55 hover:border-[#C5A46D]/60'
                : selected
                ? 'border-[#111111] bg-[#ECE6DA]/70'
                : 'border-[#111111]/15 bg-white/80 hover:border-[#111111]/45'
            }`}
          >
            <label className="flex items-start gap-3.5 px-4 py-3.5 cursor-pointer">
              <input
                type="radio"
                name={`paymentMethod-${theme}`}
                checked={selected}
                onChange={() => onChange(opt.id)}
                className={`mt-1 shrink-0 ${isDark ? 'accent-[#C5A46D]' : 'accent-[#111111]'}`}
              />
              <Icon
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  isDark ? 'text-[#D4B77E]' : 'text-[#6E5221]'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium ${
                    isDark ? 'text-[#F6F2EA]' : 'text-[#111111]'
                  }`}
                >
                  {opt.title}
                </p>
                <p
                  className={`text-xs mt-0.5 leading-relaxed ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  {opt.subtitle}
                </p>
              </div>
            </label>

            {selected && opt.id === 'upi' && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-3 ${
                  isDark ? 'border-[#F6F2EA]/10' : 'border-[#111111]/10'
                }`}
              >
                <div>
                  <p
                    className={`text-xs uppercase tracking-[0.14em] mb-2 ${
                      isDark ? 'text-[#F6F2EA]/80' : 'text-[#292929]/80'
                    }`}
                  >
                    Preferred UPI App (Optional)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setUpiApp(app)}
                        className={chipClass(upiApp === app)}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor={`vv-upi-id-${theme}`}
                    className={`block text-xs uppercase tracking-[0.14em] mb-1.5 ${
                      isDark ? 'text-[#F6F2EA]/80' : 'text-[#292929]/80'
                    }`}
                  >
                    Your UPI ID / VPA (Optional)
                  </label>
                  <input
                    id={`vv-upi-id-${theme}`}
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okicici"
                    maxLength={80}
                    className={`w-full max-w-full min-w-0 box-border border px-3 py-2 text-xs focus:outline-none ${
                      isDark
                        ? 'border-[#F6F2EA]/25 bg-[#111111] text-[#F6F2EA] focus:border-[#C5A46D]'
                        : 'border-[#111111]/25 bg-white text-[#111111] focus:border-[#6E5221]'
                    }`}
                  />
                  {upiId.trim() && !UPI_ID_REGEX.test(upiId.trim()) && (
                    <p className={`mt-1 text-xs ${isDark ? 'text-[#D4B77E]' : 'text-red-700'}`}>
                      Enter a valid UPI ID format such as name@bank.
                    </p>
                  )}
                </div>
                <p
                  className={`text-xs leading-relaxed ${
                    isDark ? 'text-[#D4B77E]' : 'text-[#6E5221]'
                  }`}
                >
                  After placing your order, you will see our UPI ID, QR code, and an &ldquo;I have paid&rdquo; button to submit your UTR reference.
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
