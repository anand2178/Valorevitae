import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Crown,
  Gift,
  Lock,
  MessageCircle,
  Package,
  Percent,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  formatINR,
  formatMembershipDuration,
  formatPaymentMethod,
  getDaysInMonth,
  MONTH_NAMES,
} from '../data/seed';
import { Membership, PaymentMethod, Product, SiteSettings } from '../types';
import { MembershipCard } from '../components/MembershipCard';
import { PaymentMethodSelector, UPI_ID_REGEX } from '../components/PaymentMethodSelector';

interface MembershipPageProps {
  user: User | null;
  products: Product[];
  activeMembership: Membership | null;
  pendingMembership: Membership | null;
  settings: SiteSettings;
  onSignIn: () => Promise<void>;
  onSubmitEnrollment: (data: {
    customerName: string;
    phone: string;
    email: string;
    whatsappNumber: string;
    whatsappConsent: boolean;
    birthMonth: number;
    birthDay: number;
    paymentMethod: PaymentMethod;
    paymentReference?: string;
  }) => Promise<Membership>;
  onGoToAccount: () => void;
}

export function MembershipPage({
  user,
  products,
  activeMembership,
  pendingMembership,
  settings,
  onSignIn,
  onSubmitEnrollment,
  onGoToAccount,
}: MembershipPageProps) {
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentReference, setPaymentReference] = useState('Google Pay');
  const handleReferenceChange = useCallback((ref: string) => setPaymentReference(ref), []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRequest, setCreatedRequest] = useState<Membership | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const currentPending = user ? createdRequest || pendingMembership : null;

  const eligibleProducts = useMemo(
    () => products.filter((p) => p.membershipEligible && p.price > 0),
    [products]
  );
  const calculatorProducts = eligibleProducts.length > 0 ? eligibleProducts : products;
  const [selectedCalcProductId, setSelectedCalcProductId] = useState<string>(
    calculatorProducts[0]?.id || ''
  );

  useEffect(() => {
    if (
      calculatorProducts.length > 0 &&
      !calculatorProducts.some((p) => p.id === selectedCalcProductId)
    ) {
      setSelectedCalcProductId(calculatorProducts[0].id);
    }
  }, [calculatorProducts, selectedCalcProductId]);

  useEffect(() => {
    setCreatedRequest(null);
    setError(null);
    if (!user) return;
    setCustomerName((prev) => prev || user.displayName || '');
    setEmail((prev) => prev || user.email || '');
  }, [user]);

  const birthdayVoucherAmount = settings.membershipBirthdayVoucherAmount ?? 300;
  const guaranteeDays = settings.membershipGuaranteeDays ?? 14;
  const membershipPrice = settings.membershipPrice;
  const discountPercent = settings.membershipDiscountPercent;

  const benefits = [
    {
      icon: Percent,
      title: `Flat ${discountPercent}% off`,
      desc: 'Automatic savings applied at checkout across eligible VALOREVITAE pieces throughout your term.',
    },
    {
      icon: Truck,
      title: 'Free home delivery',
      desc: 'Shipping fees drop to ₹0 on every eligible order placed while your membership is active.',
    },
    {
      icon: Sparkles,
      title: 'First access to new drops and upcoming perfumes, handbags and accessories',
      desc: 'Priority entry before public release as our atelier expands beyond apparel.',
    },
    {
      icon: Lock,
      title: 'Members-only pieces',
      desc: 'Reserved small-batch garments available strictly to active Privilege Club members.',
    },
    {
      icon: Gift,
      title: `Birthday gift voucher of ₹${birthdayVoucherAmount} in the birthday month`,
      desc: 'Share only your birth day and month — your private voucher box unlocks in My Account during your birthday month.',
    },
    {
      icon: RefreshCw,
      title: 'One free size exchange per year with no return shipping fee',
      desc: 'Enjoy one complimentary size exchange each membership year with zero reverse shipping charges.',
    },
    {
      icon: MessageCircle,
      title: 'Priority WhatsApp support',
      desc: 'Direct concierge attention for sizing guidance, order tracking, and exchange requests.',
    },
    {
      icon: Package,
      title: 'Signature gift packaging',
      desc: 'Every member order arrives thoughtfully finished in VALOREVITAE signature presentation packaging.',
    },
  ];

  const comparisonProducts = useMemo(() => {
    return calculatorProducts.slice(0, 3);
  }, [calculatorProducts]);

  const selectedCalcProduct =
    calculatorProducts.find((p) => p.id === selectedCalcProductId) || calculatorProducts[0];

  const getRegularPrice = (p: Product) =>
    p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;

  const calcRegular = selectedCalcProduct ? getRegularPrice(selectedCalcProduct) : 0;
  const calcMember = Math.round(calcRegular * (1 - discountPercent / 100));
  const calcSaved = Math.max(0, calcRegular - calcMember);
  const calcCoverageRaw = membershipPrice > 0 ? calcSaved / membershipPrice : 0;
  const calcCoverageLabel =
    calcCoverageRaw >= 1
      ? `${calcCoverageRaw.toFixed(1)}×`
      : `${Math.round(calcCoverageRaw * 100)}%`;

  const faqs = [
    {
      q: 'When does my Privilege Club membership activate?',
      a: `Your membership never activates automatically on form submission. Once we verify your payment of ₹${membershipPrice}, we activate your card for ${formatMembershipDuration(settings.membershipDurationMonths)} and assign your sequential Member Number.`,
    },
    {
      q: `How does the ${guaranteeDays}-day savings refund guarantee work?`,
      a: `${guaranteeDays}-day refund if you do not save at least ₹${membershipPrice}. Message us on WhatsApp with your Member ID within the guarantee window if your eligible savings fall short.`,
    },
    {
      q: 'Is my birthday information kept private?',
      a: 'Yes. We ask only for your birth day and month (never your birth year) and store it strictly in your private account record — readable and editable only by you.',
    },
    {
      q: 'How do Members-only pieces work?',
      a: 'Garments marked "Members only" can only be added to bag and ordered while you hold an active Privilege Club membership.',
    },
  ];

  const maxBirthDays = birthMonth ? getDaysInMonth(Number(birthMonth)) : 31;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in first to link your membership to your account.');
      return;
    }
    const cleanName = customerName.trim().slice(0, 120);
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    const cleanEmail = email.trim().slice(0, 200);
    const cleanWhatsapp = whatsappNumber.replace(/\D/g, '').slice(0, 10);
    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || !/^[6-9]\d{9}$/.test(cleanWhatsapp)) {
      setError('Please enter valid 10-digit Indian mobile and WhatsApp numbers (starting with 6–9).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    const monthNum = Number(birthMonth);
    const dayNum = Number(birthDay);
    if (
      !Number.isInteger(monthNum) ||
      monthNum < 1 ||
      monthNum > 12 ||
      !Number.isInteger(dayNum) ||
      dayNum < 1 ||
      dayNum > getDaysInMonth(monthNum)
    ) {
      setError('Please select a valid birth month and day for your birthday voucher.');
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
      const m = await onSubmitEnrollment({
        customerName: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        whatsappNumber: cleanWhatsapp,
        whatsappConsent,
        birthMonth: monthNum,
        birthDay: dayNum,
        paymentMethod,
        paymentReference,
      });
      setCreatedRequest(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit membership request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#111111] text-[#F6F2EA] min-h-screen">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:py-24 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-[#D4B77E]">
              <Crown className="h-4 w-4" />
              <span className="text-xs uppercase tracking-[0.22em]">
                VALOREVITAE Privilege Club
              </span>
            </div>
            <h1 className="font-editorial text-5xl sm:text-6xl font-medium leading-[1.04] text-balance">
              Not Everyone Gets Access.
            </h1>
            <p className="text-sm sm:text-base text-[#F6F2EA]/80 leading-relaxed max-w-lg">
              Join the VALOREVITAE Privilege Club for flat {discountPercent}% off, free home delivery, members-only pieces, birthday vouchers, and priority concierge care.
            </p>
            <div className="pt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-editorial text-4xl sm:text-5xl text-[#D4B77E] tabular-nums">
                ₹{membershipPrice}
              </span>
              <span className="text-sm uppercase tracking-[0.2em] text-[#F6F2EA]/75">
                / {formatMembershipDuration(settings.membershipDurationMonths)}
              </span>
            </div>
            <p className="text-xs text-[#D4B77E] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {guaranteeDays}-day refund if you do not save at least ₹{membershipPrice}
            </p>
            <a
              href="#join-club"
              className="inline-block bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.22em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] luxury-transition"
            >
              Join The Privilege Club
            </a>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <MembershipCard
              membership={
                activeMembership ||
                currentPending || {
                  customerName: user?.displayName || 'YOUR NAME',
                  membershipId: 'VV-PRIV-MEMBER',
                  memberNumber: 42,
                  status: 'preview',
                }
              }
            />
          </div>
        </div>
      </section>

      {/* 8 Benefits */}
      <section className="border-t border-b border-[#C5A46D]/25 bg-[#161616]">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#C5A46D]/20 pb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                Eight Member Privileges
              </p>
              <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
                Everything Included in Your Membership
              </h2>
            </div>
            <p className="text-xs text-[#F6F2EA]/80 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#D4B77E] shrink-0" />
              {guaranteeDays}-day refund if you do not save at least ₹{membershipPrice}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="space-y-2.5">
                  <Icon className="h-5 w-5 text-[#D4B77E]" />
                  <h3 className="font-editorial text-xl font-medium text-[#F6F2EA] leading-snug">
                    {b.title}
                  </h3>
                  <p className="text-sm text-[#F6F2EA]/75 leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Savings Calculator & 3-Product Comparison Table */}
      {calculatorProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-16 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            {/* Savings Calculator */}
            <div className="lg:col-span-5 border border-[#C5A46D]/35 bg-[#1A1A1A] p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                  Savings Calculator
                </p>
                <h2 className="mt-1 font-editorial text-3xl font-medium">
                  See What You Save on One Piece
                </h2>
              </div>

              <div>
                <label
                  htmlFor="vv-calc-product"
                  className="block text-xs uppercase tracking-[0.16em] text-[#F6F2EA]/75 mb-1.5"
                >
                  Choose a Product
                </label>
                <select
                  id="vv-calc-product"
                  value={selectedCalcProduct?.id || ''}
                  onChange={(e) => setSelectedCalcProductId(e.target.value)}
                  className="w-full box-border border border-[#F6F2EA]/25 bg-[#111111] px-3.5 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                >
                  {calculatorProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatINR(getRegularPrice(p))})
                    </option>
                  ))}
                </select>
              </div>

              {selectedCalcProduct && (
                <div className="space-y-3 border-t border-[#C5A46D]/20 pt-4 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#F6F2EA]/75">Regular Price</span>
                    <span>₹{calcRegular.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-[#D4B77E] font-medium">
                    <span>Member Price ({discountPercent}% off)</span>
                    <span>₹{calcMember.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#C5A46D]/20 pt-3 text-base font-semibold">
                    <span>You Save</span>
                    <span className="text-[#D4B77E]">₹{calcSaved.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-xs text-[#F6F2EA]/80 leading-relaxed pt-1">
                    {calcCoverageRaw >= 1
                      ? `That single saving covers the ₹${membershipPrice} membership fee ${calcCoverageLabel} over (plus free home delivery).`
                      : `That single saving already covers ${calcCoverageLabel} of the ₹${membershipPrice} annual membership fee.`}
                  </p>
                </div>
              )}
            </div>

            {/* 3-Product Price Comparison Table */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                  Member Pricing Snapshot
                </p>
                <h2 className="mt-1 font-editorial text-3xl font-medium">
                  Regular vs. Member Price
                </h2>
              </div>

              <div className="overflow-x-auto border border-[#C5A46D]/30 bg-[#1A1A1A]">
                <table className="w-full text-left text-sm tabular-nums">
                  <thead className="border-b border-[#C5A46D]/25 text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                    <tr>
                      <th className="p-4">Piece</th>
                      <th className="p-4">Regular</th>
                      <th className="p-4">Member</th>
                      <th className="p-4 text-right">Saved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6F2EA]/10">
                    {comparisonProducts.map((p) => {
                      const reg = getRegularPrice(p);
                      const mem = Math.round(reg * (1 - discountPercent / 100));
                      const saved = Math.max(0, reg - mem);
                      return (
                        <tr key={p.id}>
                          <td className="p-4">
                            <div className="flex items-center gap-3 min-w-[180px]">
                              <img
                                src={p.images[0]}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="h-12 w-9 object-cover object-top bg-[#292929] shrink-0"
                              />
                              <span className="font-medium text-[#F6F2EA]">{p.name}</span>
                            </div>
                          </td>
                          <td className="p-4 text-[#F6F2EA]/75">₹{reg.toLocaleString('en-IN')}</td>
                          <td className="p-4 text-[#D4B77E] font-semibold">
                            ₹{mem.toLocaleString('en-IN')}
                          </td>
                          <td className="p-4 text-right text-[#F6F2EA]">
                            ₹{saved.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#F6F2EA]/70">
                Prices exclude delivery savings (free home delivery included for active members).
              </p>
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section */}
      <section className="border-t border-b border-[#C5A46D]/20 bg-[#161616]">
        <div className="mx-auto max-w-3xl px-6 py-14 lg:px-8 space-y-6">
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
              Good to Know
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-medium">
              Privilege Club FAQ
            </h2>
          </div>
          <div className="divide-y divide-[#C5A46D]/20 border-t border-b border-[#C5A46D]/20">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[#F6F2EA] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#D4B77E] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm text-[#F6F2EA]/75 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-center text-xs text-[#D4B77E]">
            {guaranteeDays}-day refund if you do not save at least ₹{membershipPrice}
          </p>
        </div>
      </section>

      {/* Enrollment Form */}
      <section id="join-club" className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <div className="border border-[#C5A46D]/40 bg-[#1A1A1A] p-6 sm:p-10">
          {user && activeMembership ? (
            <div className="text-center space-y-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C5A46D] text-[#D4B77E]">
                <Check className="h-6 w-6" />
              </div>
              <h2 className="font-editorial text-3xl font-medium">
                Your Membership Is Active
              </h2>
              <p className="text-sm text-[#F6F2EA]/80 max-w-md mx-auto">
                Your flat {discountPercent}% discount, free home delivery, and access to Members-only pieces are live.
              </p>
              <button
                onClick={onGoToAccount}
                className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                View My Digital Card
              </button>
            </div>
          ) : currentPending ? (
            <div className="space-y-5 text-center">
              <p className="text-xs uppercase tracking-[0.24em] text-[#D4B77E]">
                Enrollment Recorded · Pending Verification
              </p>
              <h2 className="font-editorial text-3xl font-medium">
                Complete Payment Verification
              </h2>
              <p className="text-sm text-[#F6F2EA]/80 leading-relaxed max-w-lg mx-auto">
                Your membership request <strong className="text-[#D4B77E]">{currentPending.membershipId}</strong> for <strong>₹{membershipPrice}</strong> ({formatPaymentMethod(currentPending.paymentMethod)}
                {currentPending.paymentReference ? ` · ${currentPending.paymentReference}` : ''}) has been saved with status <strong>Pending</strong>. Your sequential Member Number and benefits activate after verified payment confirmation.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={onGoToAccount}
                  className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  View Status in Account
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs uppercase tracking-[0.24em] text-[#D4B77E]">
                Membership Registration
              </p>
              <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
                Apply for Privilege Access
              </h2>
              <p className="mt-2 text-sm text-[#F6F2EA]/75">
                ₹{membershipPrice} for {formatMembershipDuration(settings.membershipDurationMonths)}. Never auto-activated without verified payment.
              </p>

              {!user ? (
                <div className="mt-8 border border-[#C5A46D]/25 bg-[#111111] p-6 text-center space-y-4">
                  <p className="text-sm text-[#F6F2EA]/80">
                    Sign in with Google or Email &amp; Password to bind your unique VALOREVITAE Privilege ID and Member Number to your account.
                  </p>
                  <button
                    onClick={onSignIn}
                    className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
                  >
                    Sign In to Continue
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="vv-mem-name" className="block text-xs uppercase tracking-[0.14em] text-[#F6F2EA]/80 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="vv-mem-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vv-mem-phone" className="block text-xs uppercase tracking-[0.14em] text-[#F6F2EA]/80 mb-1.5">
                        Registered Mobile *
                      </label>
                      <input
                        id="vv-mem-phone"
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[6-9][0-9]{9}"
                        title="Enter a valid 10-digit Indian mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit Indian mobile"
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="vv-mem-email" className="block text-xs uppercase tracking-[0.14em] text-[#F6F2EA]/80 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="vv-mem-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vv-mem-wa" className="block text-xs uppercase tracking-[0.14em] text-[#F6F2EA]/80 mb-1.5">
                        WhatsApp Number *
                      </label>
                      <input
                        id="vv-mem-wa"
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[6-9][0-9]{9}"
                        title="Enter a valid 10-digit Indian WhatsApp number"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit WhatsApp number"
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                  </div>

                  {/* Birthday (day and month only, private) */}
                  <div className="border border-[#C5A46D]/25 bg-[#111111] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                      <Gift className="h-3.5 w-3.5 shrink-0" />
                      Birthday (Day &amp; Month Only) *
                    </div>
                    <p className="text-xs text-[#F6F2EA]/75 leading-relaxed">
                      Used strictly to unlock your ₹{birthdayVoucherAmount} birthday voucher in My Account during your birthday month. Stored privately for your account only.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        required
                        aria-label="Birth month"
                        value={birthMonth}
                        onChange={(e) => {
                          const nextMonth = e.target.value;
                          setBirthMonth(nextMonth);
                          if (nextMonth && birthDay) {
                            const max = getDaysInMonth(Number(nextMonth));
                            if (Number(birthDay) > max) setBirthDay(String(max));
                          }
                        }}
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#1A1A1A] px-3 py-2.5 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      >
                        <option value="">Month</option>
                        {MONTH_NAMES.map((label, idx) => (
                          <option key={label} value={String(idx + 1)}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <select
                        required
                        aria-label="Birth day"
                        value={birthDay}
                        onChange={(e) => setBirthDay(e.target.value)}
                        className="w-full box-border border border-[#F6F2EA]/25 bg-[#1A1A1A] px-3 py-2.5 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      >
                        <option value="">Day</option>
                        {Array.from({ length: maxBirthDays }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={String(d)}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 text-xs text-[#F6F2EA]/80 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={whatsappConsent}
                      onChange={(e) => setWhatsappConsent(e.target.checked)}
                      className="mt-0.5 accent-[#C5A46D]"
                    />
                    <span>
                      I explicitly consent to receive VALOREVITAE new collection announcements, early access alerts, and member updates on my registered WhatsApp number. I understand I can opt out at any time from my account.
                    </span>
                  </label>

                  <div className="pt-2 space-y-2.5">
                    <p className="text-xs uppercase tracking-[0.14em] text-[#F6F2EA]/80">
                      Select Payment Method *
                    </p>
                    <PaymentMethodSelector
                      value={paymentMethod}
                      onChange={setPaymentMethod}
                      onReferenceChange={handleReferenceChange}
                      codEnabled={false}
                      theme="dark"
                    />
                  </div>

                  {error && <p className="text-xs text-red-400">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#C5A46D] py-4 text-xs uppercase tracking-[0.22em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] disabled:opacity-60 cursor-pointer luxury-transition"
                  >
                    {submitting
                      ? 'Preparing Membership...'
                      : `Proceed to Membership Checkout · ₹${membershipPrice}`}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
