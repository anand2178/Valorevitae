import { useState } from 'react';
import { ArrowRight, Check, Crown } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seed';
import { getCompactImageUrl, getResponsiveSrcSet } from '../lib/imageSrcSet';
import { AppRoute, SiteSettings } from '../types';

interface WomenComingSoonPageProps {
  settings: SiteSettings;
  onSubscribeWaitlist: (
    email: string
  ) => Promise<{ couponCode?: string; alreadyClaimed?: boolean } | void>;
  onNavigate: (route: AppRoute) => void;
}

const UPCOMING_SILHOUETTES = [
  'Structured Atelier Blazers',
  'Silk-Linen Shirts',
  'High-Waist Tailored Trousers',
  'Architectural Midi & Evening Dresses',
  'Monochrome Co-ord Sets',
  'Refined Office Essentials',
];

export function WomenComingSoonPage({
  settings,
  onSubscribeWaitlist,
  onNavigate,
}: WomenComingSoonPageProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    setErrorMsg(null);
    setCouponCode(null);
    try {
      const res = await onSubscribeWaitlist(email.trim());
      if (res && res.couponCode) setCouponCode(res.couponCode);
      setEmail('');
      setStatus('success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register right now. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="bg-[#111111] text-[#F6F2EA] min-h-[82vh]">
      <section className="mx-auto max-w-7xl px-6 py-14 lg:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-stretch">
          {/* Left: Editorial Portrait */}
          <div className="lg:col-span-5 relative min-h-[440px] lg:min-h-[620px] overflow-hidden bg-[#161616] border border-[#C5A46D]/25">
            <img
              src={getCompactImageUrl('/assets/hd/woman_monochrome_coord_hd.webp')}
              srcSet={getResponsiveSrcSet('/assets/hd/woman_monochrome_coord_hd.webp')}
              sizes="(max-width: 1023px) 100vw, 42vw"
              alt="VALOREVITAE Women's tailored monochrome monogram co-ord set preview"
              width={896}
              height={1200}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-[#D4B77E]">
                  Womenswear Chapter
                </p>
                <p className="font-editorial text-2xl text-[#F6F2EA]">
                  Women
                </p>
              </div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#D4B77E]">
                Now Expanding
              </span>
            </div>
          </div>

          {/* Right: Editorial Copy & Waitlist */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-7">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_URL}
                alt="VALOREVITAE Official Crest"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-12 w-auto object-contain"
              />
              <span className="text-xs uppercase tracking-[0.26em] text-[#D4B77E]">
                Women&apos;s Exclusive Collection
              </span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-balance">
              Women
            </h1>

            <p className="text-sm sm:text-base text-[#F6F2EA]/75 leading-relaxed max-w-xl">
              Crafted with the same architectural restraint and breathable luxury fabrics that define VALOREVITAE. Explore our signature women&apos;s pieces now, with upcoming blazers, shirts, dresses, and co-ord sets in final atelier preparation.
            </p>

            {/* Upcoming categories */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tracking-[0.16em] uppercase text-[#D4B77E]/90 border-t border-b border-[#F6F2EA]/12 py-4">
              {UPCOMING_SILHOUETTES.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-4">
                  <span>{item}</span>
                  {idx < UPCOMING_SILHOUETTES.length - 1 && (
                    <span aria-hidden="true" className="text-[#F6F2EA]/25">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>

            {/* Private Waitlist Form */}
            <div className="border border-[#C5A46D]/40 bg-[#161616] p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                Private Launch List
              </p>
              <h2 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-medium">
                Be First When Doors Open
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#F6F2EA]/70">
                Leave your email to receive notice when new Women&apos;s silhouettes arrive.
              </p>

              {status === 'success' ? (
                <div className="mt-5 space-y-2 text-sm text-[#D4B77E]">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>You are registered on the Women&apos;s launch list.</span>
                  </div>
                  {couponCode && (
                    <p className="text-xs text-[#F6F2EA]/85">
                      Welcome gift — use code <strong className="text-[#D4B77E] tracking-[0.12em]">{couponCode}</strong> for {settings.newsletterDiscountPercent}% off your first order.
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    required
                    aria-label="Email address for Women's collection updates"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] placeholder:text-[#F6F2EA]/70 focus:outline-none focus:border-[#C5A46D]"
                  />
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="bg-[#C5A46D] px-7 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] disabled:opacity-60 cursor-pointer luxury-transition whitespace-nowrap"
                  >
                    {status === 'loading' ? 'Saving...' : 'Notify Me'}
                  </button>
                </form>
              )}

              {status === 'error' && (
                <p className="mt-3 text-xs text-red-400">
                  {errorMsg || 'Unable to register right now. Please try again.'}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={() => onNavigate('collections')}
                className="inline-flex items-center gap-2 bg-[#C5A46D] px-6 py-3 text-xs uppercase tracking-[0.18em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                Shop Women&apos;s Signature
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onNavigate('membership')}
                className="inline-flex items-center gap-2 border border-[#C5A46D] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                <Crown className="h-4 w-4" />
                Privilege Club (₹{settings.membershipPrice})
              </button>
              <button
                onClick={() => onNavigate('men')}
                className="inline-flex items-center gap-2 border border-[#F6F2EA]/30 px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:border-[#F6F2EA]/35 cursor-pointer luxury-transition"
              >
                Explore Men&apos;s Exclusive Collection
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
