import { useEffect, useState } from 'react';
import {
  Banknote,
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PaymentMethod } from '../types';

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  onReferenceChange: (reference: string) => void;
  codEnabled?: boolean;
  theme?: 'light' | 'dark';
}

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Other UPI App'];
const DEBIT_NETWORKS = ['Visa', 'Mastercard', 'RuPay'];
const CREDIT_NETWORKS = ['Visa', 'Mastercard', 'RuPay', 'American Express'];
const NETBANKING_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Other Indian Bank',
];
const WALLET_PROVIDERS = ['Paytm Wallet', 'PhonePe Wallet', 'Amazon Pay'];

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
  const [utrRef, setUtrRef] = useState('');
  const [debitNetwork, setDebitNetwork] = useState('Visa');
  const [creditNetwork, setCreditNetwork] = useState('Visa');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [walletName, setWalletName] = useState('Paytm Wallet');

  const isDark = theme === 'dark';

  useEffect(() => {
    let ref = '';
    const cleanUtr = utrRef.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (value === 'upi') {
      const cleanUpi = upiId.trim();
      ref = cleanUpi ? `${upiApp} (${cleanUpi})` : upiApp;
    } else if (value === 'debit_card') {
      ref = `${debitNetwork} Debit`;
    } else if (value === 'credit_card') {
      ref = `${creditNetwork} Credit`;
    } else if (value === 'netbanking') {
      ref = bankName;
    } else if (value === 'wallets') {
      ref = walletName;
    } else if (value === 'razorpay') {
      ref = 'Razorpay Gateway';
    } else if (value === 'cod') {
      ref = 'Cash / UPI QR on Delivery';
    }
    if (value !== 'cod' && cleanUtr) {
      ref = `${ref} · UTR ${cleanUtr}`;
    }
    onReferenceChange(ref.slice(0, 110));
  }, [
    value,
    upiApp,
    upiId,
    utrRef,
    debitNetwork,
    creditNetwork,
    bankName,
    walletName,
    onReferenceChange,
  ]);

  const options: {
    id: PaymentMethod;
    title: string;
    subtitle: string;
    icon: typeof Smartphone;
  }[] = [
    {
      id: 'upi',
      title: 'UPI',
      subtitle: 'Google Pay, PhonePe, Paytm, BHIM & UPI ID',
      icon: Smartphone,
    },
    {
      id: 'debit_card',
      title: 'Debit Card',
      subtitle: 'Visa, Mastercard & RuPay Debit Cards',
      icon: CreditCard,
    },
    {
      id: 'credit_card',
      title: 'Credit Card',
      subtitle: 'Visa, Mastercard, RuPay & American Express',
      icon: CreditCard,
    },
    {
      id: 'netbanking',
      title: 'Net Banking',
      subtitle: 'HDFC, ICICI, SBI, Axis, Kotak & Major Banks',
      icon: Landmark,
    },
    {
      id: 'wallets',
      title: 'Mobile Wallets',
      subtitle: 'Paytm Wallet, PhonePe Wallet & Amazon Pay',
      icon: Wallet,
    },
    {
      id: 'razorpay',
      title: 'Razorpay Checkout',
      subtitle: 'Unified Gateway (UPI, Cards, Net Banking, Wallets)',
      icon: ShieldCheck,
    },
    ...(codEnabled
      ? [
          {
            id: 'cod' as PaymentMethod,
            title: 'Cash on Delivery (COD)',
            subtitle: 'Pay via cash or UPI QR at your doorstep',
            icon: Banknote,
          },
        ]
      : []),
  ];

  const chipClass = (active: boolean) =>
    isDark
      ? `border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
          active
            ? 'border-[#C5A46D] bg-[#C5A46D] text-[#111111] font-medium'
            : 'border-[#F6F2EA]/20 text-[#F6F2EA]/80 hover:border-[#C5A46D]/60'
        }`
      : `border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
          active
            ? 'border-[#111111] bg-[#111111] text-[#F6F2EA] font-medium'
            : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
        }`;

  return (
    <div className="space-y-2.5">
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = value === opt.id;
        return (
          <div
            key={opt.id}
            className={`border luxury-transition ${
              isDark
                ? selected
                  ? 'border-[#C5A46D] bg-[#111111]'
                  : 'border-[#F6F2EA]/18 bg-[#111111]/55 hover:border-[#C5A46D]/50'
                : selected
                ? 'border-[#111111] bg-[#ECE6DA]'
                : 'border-[#111111]/20 bg-white/50 hover:border-[#111111]/50'
            }`}
          >
            <label className="flex items-start gap-3.5 px-4 py-3.5 cursor-pointer">
              <input
                type="radio"
                name={`paymentMethod-${theme}`}
                checked={selected}
                onChange={() => onChange(opt.id)}
                className={`mt-1 ${isDark ? 'accent-[#C5A46D]' : 'accent-[#111111]'}`}
              />
              <Icon
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  isDark ? 'text-[#C5A46D]' : 'text-[#7A5E2C]'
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
                  className={`text-xs mt-0.5 ${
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
                    className={`text-[10px] uppercase tracking-[0.16em] mb-2 ${
                      isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                    }`}
                  >
                    Select UPI App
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
                    className={`block text-[10px] uppercase tracking-[0.16em] mb-1.5 ${
                      isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                    }`}
                  >
                    UPI ID / VPA (Optional)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okicici"
                    maxLength={80}
                    className={`w-full border px-3 py-2 text-xs focus:outline-none ${
                      isDark
                        ? 'border-[#F6F2EA]/25 bg-[#161616] text-[#F6F2EA] focus:border-[#C5A46D]'
                        : 'border-[#111111]/25 bg-white text-[#111111] focus:border-[#111111]'
                    }`}
                  />
                  {upiId.trim() && !UPI_ID_REGEX.test(upiId.trim()) && (
                    <p className={`mt-1 text-[11px] ${isDark ? 'text-[#C5A46D]' : 'text-[#7A5E2C]'}`}>
                      Enter a valid UPI ID format such as name@bank.
                    </p>
                  )}
                </div>
              </div>
            )}

            {selected && opt.id === 'debit_card' && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-2.5 ${
                  isDark ? 'border-[#F6F2EA]/10' : 'border-[#111111]/10'
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-[0.16em] ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  Debit Card Network
                </p>
                <div className="flex flex-wrap gap-2">
                  {DEBIT_NETWORKS.map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setDebitNetwork(net)}
                      className={chipClass(debitNetwork === net)}
                    >
                      {net}
                    </button>
                  ))}
                </div>
                <p
                  className={`text-[11px] flex items-start gap-1.5 leading-relaxed ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  <Lock className={`h-3 w-3 shrink-0 mt-0.5 ${isDark ? 'text-[#C5A46D]' : 'text-[#7A5E2C]'}`} />
                  Card numbers and CVV are entered only during encrypted gateway authorization and are never stored on our servers.
                </p>
              </div>
            )}

            {selected && opt.id === 'credit_card' && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-2.5 ${
                  isDark ? 'border-[#F6F2EA]/10' : 'border-[#111111]/10'
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-[0.16em] ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  Credit Card Network
                </p>
                <div className="flex flex-wrap gap-2">
                  {CREDIT_NETWORKS.map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setCreditNetwork(net)}
                      className={chipClass(creditNetwork === net)}
                    >
                      {net}
                    </button>
                  ))}
                </div>
                <p
                  className={`text-[11px] flex items-start gap-1.5 leading-relaxed ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  <Lock className={`h-3 w-3 shrink-0 mt-0.5 ${isDark ? 'text-[#C5A46D]' : 'text-[#7A5E2C]'}`} />
                  Card numbers, expiry, and CVV are handled exclusively via encrypted 3D Secure gateway authorization and never stored.
                </p>
              </div>
            )}

            {selected && opt.id === 'netbanking' && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-2 ${
                  isDark ? 'border-[#F6F2EA]/10' : 'border-[#111111]/10'
                }`}
              >
                <label
                  className={`block text-[10px] uppercase tracking-[0.16em] ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  Select Bank
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className={`w-full border px-3 py-2 text-xs focus:outline-none ${
                    isDark
                      ? 'border-[#F6F2EA]/25 bg-[#161616] text-[#F6F2EA] focus:border-[#C5A46D]'
                      : 'border-[#111111]/25 bg-white text-[#111111] focus:border-[#111111]'
                  }`}
                >
                  {NETBANKING_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selected && opt.id === 'wallets' && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-2 ${
                  isDark ? 'border-[#F6F2EA]/10' : 'border-[#111111]/10'
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-[0.16em] ${
                    isDark ? 'text-[#F6F2EA]/75' : 'text-[#292929]/75'
                  }`}
                >
                  Select Wallet
                </p>
                <div className="flex flex-wrap gap-2">
                  {WALLET_PROVIDERS.map((wallet) => (
                    <button
                      key={wallet}
                      type="button"
                      onClick={() => setWalletName(wallet)}
                      className={chipClass(walletName === wallet)}
                    >
                      {wallet}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {value !== 'cod' && (
        <div
          className={`border px-4 py-3.5 space-y-1.5 ${
            isDark
              ? 'border-[#F6F2EA]/18 bg-[#111111]/65'
              : 'border-[#111111]/20 bg-white/60'
          }`}
        >
          <label
            className={`block text-[10px] uppercase tracking-[0.16em] ${
              isDark ? 'text-[#F6F2EA]/70' : 'text-[#292929]/75'
            }`}
          >
            Transaction / UTR Reference (Optional — speeds up verification)
          </label>
          <input
            type="text"
            value={utrRef}
            onChange={(e) => setUtrRef(e.target.value)}
            placeholder="e.g. 432198765432 or Razorpay ref"
            maxLength={40}
            className={`w-full border px-3 py-2 text-xs focus:outline-none ${
              isDark
                ? 'border-[#F6F2EA]/25 bg-[#161616] text-[#F6F2EA] focus:border-[#C5A46D]'
                : 'border-[#111111]/25 bg-white text-[#111111] focus:border-[#111111]'
            }`}
          />
        </div>
      )}
    </div>
  );
}
