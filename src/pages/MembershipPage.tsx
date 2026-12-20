import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Crown,
  MessageCircle,
  Percent,
  Sparkles,
  Truck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { formatMembershipDuration, formatPaymentMethod } from '../data/seed';
import { Membership, PaymentMethod, SiteSettings } from '../types';
import { MembershipCard } from '../components/MembershipCard';
import { PaymentMethodSelector, UPI_ID_REGEX } from '../components/PaymentMethodSelector';

interface MembershipPageProps {
  user: User | null;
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
    paymentMethod: PaymentMethod;
    paymentReference?: string;
  }) => Promise<Membership>;
  onGoToAccount: () => void;
}

export function MembershipPage({
  user,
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentReference, setPaymentReference] = useState('Google Pay');
  const handleReferenceChange = useCallback((ref: string) => setPaymentReference(ref), []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRequest, setCreatedRequest] = useState<Membership | null>(null);
  const currentPending = user ? createdRequest || pendingMembership : null;

  useEffect(() => {
    setCreatedRequest(null);
    setError(null);
    if (!user) return;
    setCustomerName((prev) => prev || user.displayName || '');
    setEmail((prev) => prev || user.email || '');
  }, [user]);

  const benefits = [
    {
      icon: Percent,
      title: `Flat ${settings.membershipDiscountPercent}% Discount`,
      desc: 'Automatically applied at checkout on eligible VALOREVITAE pieces throughout your active term.',
    },
    {
      icon: Truck,
      title: 'Free Home Delivery',
      desc: 'Shipping fees automatically drop to ₹0 on every eligible order during your active membership.',
    },
    {
      icon: Sparkles,
      title: 'Exclusive Early Access',
      desc: 'Priority entry to new apparel drops as well as our upcoming Perfumes, Handbags & Accessories launches.',
    },
    {
      icon: MessageCircle,
      title: 'Exclusive WhatsApp Updates',
      desc: 'Opt-in dispatches for new arrivals, private releases, and member announcements. Opt out anytime.',
    },
  ];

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
    if (!cleanName || !/^\d{10}$/.test(cleanPhone) || !/^\d{10}$/.test(cleanWhatsapp)) {
      setError('Please enter your full name and valid 10-digit mobile & WhatsApp numbers.');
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const m = await onSubmitEnrollment({
        customerName: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        whatsappNumber: cleanWhatsapp,
        whatsappConsent,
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
            <div className="inline-flex items-center gap-2 text-[#C5A46D]">
              <Crown className="h-4 w-4" />
              <span className="text-[11px] uppercase tracking-[0.26em]">
                VALOREVITAE Privilege Membership
              </span>
            </div>
            <h1 className="font-editorial text-5xl sm:text-6xl font-medium leading-[1.04] text-balance">
              Not Everyone Gets Access.
            </h1>
            <p className="text-sm sm:text-base text-[#F6F2EA]/75 leading-relaxed max-w-lg">
              Step into a world of exclusive privileges with VALOREVITAE PRIVILEGE MEMBERSHIP. Enjoy priority tailoring releases, member pricing, and complimentary delivery.
            </p>
            <div className="pt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-editorial text-4xl sm:text-5xl text-[#C5A46D] tabular-nums">
                ₹{settings.membershipPrice}
              </span>
              <span className="text-sm uppercase tracking-[0.2em] text-[#F6F2EA]/70">
                / {formatMembershipDuration(settings.membershipDurationMonths)}
              </span>
            </div>
            <a
              href="#join-club"
              className="inline-block bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.22em] font-semibold text-[#111111] hover:bg-[#F6F2EA] luxury-transition"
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
                  status: 'preview',
                }
              }
            />
          </div>
        </div>
      </section>

      {/* 4 Benefits */}
      <section className="border-t border-b border-[#C5A46D]/20 bg-[#181818]">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="space-y-3">
                  <Icon className="h-6 w-6 text-[#C5A46D]" />
                  <h2 className="font-editorial text-2xl font-medium text-[#F6F2EA]">
                    {b.title}
                  </h2>
                  <p className="text-sm text-[#F6F2EA]/70 leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Enrollment Form */}
      <section id="join-club" className="mx-auto max-w-3xl px-6 py-20 lg:px-8">
        <div className="border border-[#C5A46D]/40 bg-[#161616] p-8 sm:p-10">
          {user && activeMembership ? (
            <div className="text-center space-y-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C5A46D] text-[#C5A46D]">
                <Check className="h-6 w-6" />
              </div>
              <h2 className="font-editorial text-3xl font-medium">
                Your Membership Is Active
              </h2>
              <p className="text-sm text-[#F6F2EA]/75 max-w-md mx-auto">
                Your flat {settings.membershipDiscountPercent}% discount and free home delivery are automatically applied at checkout.
              </p>
              <button
                onClick={onGoToAccount}
                className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
              >
                View My Digital Card
              </button>
            </div>
          ) : currentPending ? (
            <div className="space-y-5 text-center">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
                Enrollment Recorded · Pending Verification
              </p>
              <h2 className="font-editorial text-3xl font-medium">
                Complete Payment Verification
              </h2>
              <p className="text-sm text-[#F6F2EA]/75 leading-relaxed max-w-lg mx-auto">
                Your membership request <strong className="text-[#C5A46D]">{currentPending.membershipId}</strong> for <strong>₹{settings.membershipPrice}</strong> ({formatPaymentMethod(currentPending.paymentMethod)}
                {currentPending.paymentReference ? ` · ${currentPending.paymentReference}` : ''}) has been saved with status <strong>Pending</strong>. Membership benefits activate after verified payment confirmation.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={onGoToAccount}
                  className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  View Status in Account
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
                Membership Registration
              </p>
              <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
                Apply for Privilege Access
              </h2>
              <p className="mt-2 text-sm text-[#F6F2EA]/70">
                ₹{settings.membershipPrice} for {formatMembershipDuration(settings.membershipDurationMonths)}. Never auto-activated without verified payment.
              </p>

              {!user ? (
                <div className="mt-8 border border-[#C5A46D]/25 bg-[#111111] p-6 text-center space-y-4">
                  <p className="text-sm text-[#F6F2EA]/80">
                    Sign in with Google or Email &amp; Password to bind your unique VALOREVITAE Privilege ID to your account.
                  </p>
                  <button
                    onClick={onSignIn}
                    className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
                  >
                    Sign In to Continue
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/70 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/70 mb-1.5">
                        Registered Mobile *
                      </label>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter a valid 10-digit mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit mobile number"
                        className="w-full border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/70 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/70 mb-1.5">
                        WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter a valid 10-digit WhatsApp number"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit WhatsApp number"
                        className="w-full border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C5A46D]"
                      />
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
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/70">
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
                    className="w-full bg-[#C5A46D] py-4 text-xs uppercase tracking-[0.22em] font-semibold text-[#111111] hover:bg-[#F6F2EA] disabled:opacity-60 cursor-pointer luxury-transition"
                  >
                    {submitting
                      ? 'Preparing Membership...'
                      : `Proceed to Membership Checkout · ₹${settings.membershipPrice}`}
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
