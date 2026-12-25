import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Crown,
  Instagram,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatINR,
  formatMembershipDuration,
  MEN_CATEGORIES,
  SHOP_THE_LOOK_GALLERY,
} from '../data/seed';
import { AppRoute, Product, ProductReview, SiteSettings } from '../types';
import { getInstagramUrl, isSafeHttpUrl } from '../lib/socialLinks';
import { getCompactImageUrl, getResponsiveSrcSet } from '../lib/imageSrcSet';

interface HomePageProps {
  products: Product[];
  settings: SiteSettings;
  wishlist: string[];
  isMember: boolean;
  productRatings?: Record<string, { avg: number; count: number }>;
  approvedReviews?: ProductReview[];
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
  onSubscribeNewsletter: (
    email: string
  ) => Promise<{ couponCode?: string; alreadyClaimed?: boolean } | void>;
}

const HERO_SLIDES = [
  {
    src: '/assets/hd/hd_hero_slide_1.webp',
    alt: 'VALOREVITAE quiet luxury campaign editorial slide 1',
    position: 'object-[center_18%]',
  },
  {
    src: '/assets/hd/hd_hero_slide_2.webp',
    alt: 'VALOREVITAE quiet luxury campaign editorial slide 2',
    position: 'object-[center_18%]',
  },
  {
    src: '/assets/hd/hd_hero_slide_3.webp',
    alt: 'VALOREVITAE quiet luxury campaign editorial slide 3',
    position: 'object-[center_18%]',
  },
  {
    src: '/assets/hd/hd_hero_slide_4.webp',
    alt: 'VALOREVITAE quiet luxury campaign editorial slide 4',
    position: 'object-[center_18%]',
  },
] as const;

const UPCOMING_MAISON_LINES = [
  {
    id: 'Perfumes',
    title: 'Perfumes',
    kicker: 'Fine Fragrance',
    subtitle: 'Architectural glass flacons housing smoky oud, neroli, and warm amber extracts.',
    image: '/assets/hd/hd_perfumes_editorial.webp',
    alt: 'VALOREVITAE faceted crystal perfume flacon with matte obsidian cap on travertine stone',
  },
  {
    id: 'Handbags',
    title: 'Handbags',
    kicker: 'Leather Goods',
    subtitle: 'Structured full-grain calfskin silhouettes finished with brushed champagne-gold hardware.',
    image: '/assets/hd/hd_handbags_editorial.webp',
    alt: 'VALOREVITAE structured black leather top-handle handbag on warm travertine plinth',
  },
  {
    id: 'Accessories',
    title: 'Accessories',
    kicker: 'Atelier Accents',
    subtitle: 'Printed silk-twill scarves, obsidian leather belts, and sculpted acetate eyewear.',
    image: '/assets/hd/hd_accessories_editorial.webp',
    alt: 'VALOREVITAE silk scarf, obsidian leather belt, and tortoiseshell sunglasses',
  },
] as const;

const PHILOSOPHY_ITEMS = [
  {
    num: '01.',
    title: 'Timeless Aesthetics',
    desc: 'Balanced proportions and restrained palettes shaped to endure beyond seasonal shifts.',
  },
  {
    num: '02.',
    title: 'Quiet Luxury',
    desc: 'Confidence expressed through hand-feel, drape, and woven details rather than loud branding.',
  },
  {
    num: '03.',
    title: 'Elevated Craftsmanship',
    desc: 'Single-needle seams, reinforced collars, and careful hand finishing on every small-batch release.',
  },
  {
    num: '04.',
    title: 'Natural Breathability',
    desc: 'Long-staple cotton-linen weaves and mercerized sateens chosen for comfort in warm Indian climates.',
  },
  {
    num: '05.',
    title: 'Small-Batch Editions',
    desc: 'Numbered production runs that keep every silhouette distinctive and thoughtfully stocked.',
  },
  {
    num: '06.',
    title: 'Direct Client Care',
    desc: 'Dedicated sizing guidance, swift exchanges, and personal support directly on WhatsApp.',
  },
] as const;

export function HomePage({
  products,
  settings,
  approvedReviews = [],
  onViewProduct,
  onNavigate,
  onSubscribeNewsletter,
}: HomePageProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroVideoFailed, setHeroVideoFailed] = useState(false);
  const [showFabricDetails, setShowFabricDetails] = useState(false);
  const [email, setEmail] = useState('');
  const [subStatus, setSubStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [subErrorMsg, setSubErrorMsg] = useState<string | null>(null);
  const [subCouponCode, setSubCouponCode] = useState<string | null>(null);
  const [subAlreadyClaimed, setSubAlreadyClaimed] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [selectedUpcoming, setSelectedUpcoming] = useState<string | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [waitlistErrorMsg, setWaitlistErrorMsg] = useState<string | null>(null);
  const [waitlistCouponCode, setWaitlistCouponCode] = useState<string | null>(null);

  const rawHeroVideoUrl = (settings.heroVideoUrl || '').trim();
  const isHeroVideoSafe =
    Boolean(rawHeroVideoUrl) &&
    (rawHeroVideoUrl.startsWith('/assets/') || isSafeHttpUrl(rawHeroVideoUrl));
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const showHeroVideo = isHeroVideoSafe && !heroVideoFailed && !prefersReducedMotion;

  const verifiedApprovedReviews = approvedReviews.filter(
    (rev) => (rev.status || 'approved') === 'approved' && rev.verifiedBuyer === true
  );

  useEffect(() => {
    setHeroVideoFailed(false);
  }, [rawHeroVideoUrl]);

  useEffect(() => {
    if (showHeroVideo || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [showHeroVideo, prefersReducedMotion]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubStatus('loading');
    setSubErrorMsg(null);
    setSubCouponCode(null);
    setSubAlreadyClaimed(false);
    try {
      const res = await onSubscribeNewsletter(email.trim());
      if (res && res.couponCode) setSubCouponCode(res.couponCode);
      if (res && res.alreadyClaimed) setSubAlreadyClaimed(true);
      setEmail('');
      setSubStatus('success');
    } catch (err) {
      setSubErrorMsg(
        err instanceof Error ? err.message : 'We could not save your email right now. Please try again.'
      );
      setSubStatus('error');
    }
  };

  const handleWaitlistSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistStatus('loading');
    setWaitlistErrorMsg(null);
    setWaitlistCouponCode(null);
    try {
      const res = await onSubscribeNewsletter(waitlistEmail.trim());
      if (res && res.couponCode) setWaitlistCouponCode(res.couponCode);
      setWaitlistEmail('');
      setWaitlistStatus('success');
    } catch (err) {
      setWaitlistErrorMsg(
        err instanceof Error ? err.message : 'Unable to save your email right now. Please try again.'
      );
      setWaitlistStatus('error');
    }
  };

  return (
    <div className="bg-[#F6F2EA] text-[#111111]">
      {/* 1. Full-Bleed Editorial Hero (Optional Looping Video or 4-Slide HD Carousel) */}
      <section className="relative h-[82vh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-[#111111] text-[#F6F2EA]">
        {showHeroVideo ? (
          <video
            src={rawHeroVideoUrl}
            poster={HERO_SLIDES[0].src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setHeroVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
          />
        ) : (
          HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={idx === 0 ? '/assets/resp/hd_hero_slide_1-1024.webp' : getCompactImageUrl(slide.src)}
              srcSet={getResponsiveSrcSet(slide.src)}
              sizes="100vw"
              alt={slide.alt}
              width={1376}
              height={768}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={idx === 0 ? 'high' : 'low'}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 h-full w-full object-cover ${slide.position} transition-opacity duration-1000 ease-in-out ${
                idx === activeSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/25" />

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-16 sm:pb-20 lg:px-8">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs uppercase tracking-[0.26em] text-[#D4B77E]">
              VALOREVITAE · Quiet Luxury Atelier
            </p>
            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-[64px] font-medium leading-[1.06] tracking-tight text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="text-sm sm:text-base text-[#F6F2EA]/85 max-w-xl leading-relaxed">
              {settings.heroSubheadline}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] cursor-pointer luxury-transition"
              >
                Shop Collection
              </button>
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="border border-[#F6F2EA]/60 bg-black/25 backdrop-blur-[2px] px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#D4B77E] cursor-pointer luxury-transition"
              >
                Signature Series
              </button>
            </div>
          </div>

          {/* Slide indicators (hidden when hero video is active) */}
          {!showHeroVideo && (
            <div className="mt-10 flex items-center gap-2.5" role="tablist" aria-label="Hero slides">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={`Show slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-[2px] cursor-pointer transition-all duration-500 ${
                    idx === activeSlide ? 'w-12 bg-[#C5A46D]' : 'w-6 bg-[#F6F2EA]/45 hover:bg-[#F6F2EA]/80'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Service Promise Strip */}
      <section className="border-b border-[#111111]/10 bg-[#ECE6DA]/60">
        <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center sm:justify-start">
              <Truck className="h-4 w-4 text-[#6E5221] shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#111111]">
                  Free Delivery
                </p>
                <p className="text-xs text-[#292929]/75">
                  On orders above {formatINR(settings.freeShippingThreshold)}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center sm:justify-start">
              <RefreshCw className="h-4 w-4 text-[#6E5221] shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#111111]">
                  {settings.exchangeDays}-Day Exchange
                </p>
                <p className="text-xs text-[#292929]/75">
                  Easy size exchanges across India
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center sm:justify-start">
              <Banknote className="h-4 w-4 text-[#6E5221] shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#111111]">
                  {settings.codEnabled ? 'Cash on Delivery' : 'Verified Payments'}
                </p>
                <p className="text-xs text-[#292929]/75">
                  {settings.codEnabled ? 'UPI, manual transfer & COD' : 'UPI & manual transfer'}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center sm:justify-start">
              <ShieldCheck className="h-4 w-4 text-[#6E5221] shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-semibold text-[#111111]">
                  Pan-India Dispatch
                </p>
                <p className="text-xs text-[#292929]/75">
                  Delivered in {settings.deliveryDaysRange} business days
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three Divisions — Men, Signature Series, Women */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch">
          {/* Men */}
          <div
            className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[460px] cursor-pointer"
            onClick={() => onNavigate('men')}
          >
            <img
              src={getCompactImageUrl('/assets/hd/hd_men_featured.webp')}
              srcSet={getResponsiveSrcSet('/assets/hd/hd_men_featured.webp')}
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
              alt="VALOREVITAE Men's Exclusive Collection"
              width={896}
              height={1050}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                Menswear Atelier
              </p>
              <h2 className="mt-1 font-editorial text-4xl sm:text-5xl font-medium leading-none">
                Men
              </h2>
              <p className="mt-3 text-xs text-[#F6F2EA]/80 leading-relaxed max-w-md">
                {MEN_CATEGORIES.join(' · ')}
              </p>
              <span className="mt-5 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] group-hover:text-[#D4B77E] luxury-transition">
                Explore Men <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Signature Series */}
          <div
            className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[460px] cursor-pointer"
            onClick={() => onNavigate('collections')}
          >
            <img
              src={getCompactImageUrl('/assets/hd/hd_signature_series.webp')}
              srcSet={getResponsiveSrcSet('/assets/hd/hd_signature_series.webp')}
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
              alt="VALOREVITAE Signature Series luxury editorial campaign"
              width={896}
              height={1200}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                Limited Editorial Release
              </p>
              <h2 className="mt-1 font-editorial text-4xl sm:text-5xl font-medium leading-none">
                Signature Series
              </h2>
              <p className="mt-3 text-xs text-[#F6F2EA]/80 leading-relaxed max-w-md">
                Brushed heritage plaids, cotton-linen weaves &amp; small-batch evening statements.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] group-hover:text-[#D4B77E] luxury-transition">
                Explore Signature <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          {/* Women */}
          <div
            className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[460px] md:col-span-2 lg:col-span-1 cursor-pointer"
            onClick={() => onNavigate('women-exclusive')}
          >
            <img
              src={getCompactImageUrl('/assets/hd/woman_monochrome_coord_hd.webp')}
              srcSet={getResponsiveSrcSet('/assets/hd/woman_monochrome_coord_hd.webp')}
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 100vw, 33vw"
              alt="VALOREVITAE Women's Exclusive Collection"
              width={896}
              height={1200}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                Womenswear Collection
              </p>
              <h2 className="mt-1 font-editorial text-4xl sm:text-5xl font-medium leading-none">
                Women
              </h2>
              <p className="mt-3 text-xs text-[#F6F2EA]/80 leading-relaxed">
                Explore signature women&apos;s denim now, with tailored silhouettes expanding soon.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] group-hover:text-[#D4B77E] luxury-transition">
                Explore Women&apos;s <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. The Atelier Story Teaser */}
      <section className="border-y border-[#111111]/10 bg-[#ECE6DA]/45">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 overflow-hidden bg-[#111111]">
            <img
              src={getCompactImageUrl('/assets/hd/hero_couple_courtyard_hd.webp')}
              srcSet={getResponsiveSrcSet('/assets/hd/hero_couple_courtyard_hd.webp')}
              sizes="(max-width: 1023px) 100vw, 50vw"
              alt="VALOREVITAE atelier campaign in a sunlit courtyard"
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover object-top"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
              The Atelier Story
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-medium leading-tight text-[#111111]">
              Crafted With Restraint. Worn With Presence.
            </h2>
            <p className="text-sm sm:text-base text-[#292929]/80 leading-relaxed">
              VALOREVITAE began with a simple standard: modern Indian menswear and womenswear shaped in calm natural tones, breathable weaves, and disciplined tailoring — designed to outlast fleeting trends.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                Read Our Story <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track-order')}
                className="inline-flex items-center gap-2 border border-[#111111]/35 px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#111111] hover:border-[#6E5221] hover:text-[#6E5221] cursor-pointer luxury-transition"
              >
                Track an Order
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Upcoming Maison Expansion — Perfumes, Handbags & Accessories */}
      <section id="upcoming-collections" className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Next Chapters · Coming Soon
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium text-[#111111]">
              Upcoming Maison Expansion
            </h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#292929]/70">
            Private Waitlist Preview
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 items-stretch">
          {UPCOMING_MAISON_LINES.map((item) => {
            const isSelected = selectedUpcoming === item.id;
            return (
              <article
                key={item.id}
                className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px]"
              >
                <img
                  src={getCompactImageUrl(item.image)}
                  srcSet={getResponsiveSrcSet(item.image)}
                  sizes="(max-width: 767px) 100vw, 33vw"
                  alt={item.alt}
                  width={896}
                  height={1200}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/40 to-black/15" />

                <div className="relative z-10 mt-auto p-7 flex flex-col items-start">
                  <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E]">
                    {item.kicker}
                  </p>
                  <h3 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium leading-none">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-[#F6F2EA]/80 leading-relaxed">
                    {item.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUpcoming((prev) => (prev === item.id ? null : item.id));
                      setWaitlistStatus('idle');
                    }}
                    className={`mt-5 inline-flex items-center gap-2 border px-5 py-2.5 text-xs uppercase tracking-[0.18em] cursor-pointer luxury-transition ${
                      isSelected
                        ? 'border-[#C5A46D] bg-[#C5A46D] text-[#111111] font-semibold'
                        : 'border-[#F6F2EA]/50 bg-black/35 text-[#F6F2EA] hover:border-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#111111]'
                    }`}
                  >
                    Notify Me <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {selectedUpcoming && (
          <div className="mt-6 border border-[#C5A46D]/50 bg-[#ECE6DA] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 animate-vv-fade">
            <div className="max-w-lg">
              <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
                {selectedUpcoming} · Private Waitlist
              </p>
              <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-medium text-[#111111]">
                Notify Me When {selectedUpcoming} Launches
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#292929]/80">
                Leave your email for priority release notice when {selectedUpcoming.toLowerCase()} enters the collection.
              </p>
            </div>

            <div className="w-full lg:w-auto lg:min-w-[380px]">
              <form onSubmit={handleWaitlistSubscribe} className="flex flex-col sm:flex-row gap-3 w-full">
                <input
                  type="email"
                  required
                  aria-label={`Email address for ${selectedUpcoming} launch updates`}
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 border border-[#111111]/25 bg-white px-4 py-3 text-sm text-[#111111] focus:outline-none focus:border-[#6E5221]"
                />
                <button
                  type="submit"
                  disabled={waitlistStatus === 'loading'}
                  className="bg-[#111111] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer luxury-transition"
                >
                  {waitlistStatus === 'loading' ? 'Saving...' : 'Join Waitlist'}
                </button>
              </form>
              {waitlistStatus === 'success' && (
                <p className="mt-2.5 text-xs text-[#292929]">
                  Registered for {selectedUpcoming} launch updates.
                  {waitlistCouponCode ? (
                    <>
                      {' '}First-order code: <strong className="text-[#6E5221]">{waitlistCouponCode}</strong> ({settings.newsletterDiscountPercent}% off).
                    </>
                  ) : null}
                </p>
              )}
              {waitlistStatus === 'error' && (
                <p className="mt-2.5 text-xs text-red-700">
                  {waitlistErrorMsg || 'Unable to save your email right now. Please try again.'}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 6. Signature Collection Editorial Banner */}
      <section className="relative overflow-hidden bg-[#111111] text-[#F6F2EA]">
        <img
          src={getCompactImageUrl('/assets/hd/hd_signature_banner.webp')}
          srcSet={getResponsiveSrcSet('/assets/hd/hd_signature_banner.webp')}
          sizes="100vw"
          alt="VALOREVITAE Signature Collection woven fabric editorial banner"
          width={1024}
          height={1024}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="relative z-10 mx-auto max-w-5xl px-6 py-20 sm:py-24 text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.26em] text-[#D4B77E]">
            Textile Standard
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl font-medium">
            Signature Collection Fabrics
          </h2>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-[#F6F2EA]/85 leading-relaxed">
            Every Signature Series garment is cut from breathable natural blends — selected for structured drape, refined matte lustre, and lasting comfort across seasons.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowFabricDetails((prev) => !prev)}
              className="border border-[#C5A46D] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              {showFabricDetails ? 'Hide Fabric Notes' : 'Explore Our Fabrics'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="bg-[#C5A46D] px-7 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] cursor-pointer luxury-transition"
            >
              Shop Signature Series
            </button>
          </div>

          {showFabricDetails && (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3 text-left border-t border-[#C5A46D]/30 pt-8">
              <div className="space-y-1.5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#D4B77E]">
                  Cotton-Linen Blends
                </p>
                <p className="text-xs text-[#F6F2EA]/80 leading-relaxed">
                  High-airflow long-staple yarns pre-washed for softness while preserving collar structure.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#D4B77E]">
                  Brushed Heritage Twill
                </p>
                <p className="text-xs text-[#F6F2EA]/80 leading-relaxed">
                  Medium-weight yarn-dyed checks finished with subtle surface brushing for evening poise.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#D4B77E]">
                  Heavyweight Indigo Denim
                </p>
                <p className="text-xs text-[#F6F2EA]/80 leading-relaxed">
                  Crisp structured silhouettes reinforced with tonal bar-tacks and antique brushed hardware.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7. Brand Philosophy (01. – 06.) */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mb-12 text-center max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
            Our Standard
          </p>
          <h2 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium text-[#111111]">
            The VALOREVITAE Philosophy
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#111111]/12 pt-10">
          {PHILOSOPHY_ITEMS.map((item) => (
            <div key={item.num} className="space-y-2.5 border-b border-[#111111]/10 pb-8">
              <span className="font-editorial text-2xl text-[#6E5221] tabular-nums">
                {item.num}
              </span>
              <h3 className="font-editorial text-2xl font-medium text-[#111111]">
                {item.title}
              </h3>
              <p className="text-sm text-[#292929]/75 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Verified Client Reviews (renders ONLY when approved verified-buyer reviews exist) */}
      {verifiedApprovedReviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
          <div className="mb-8 border-b border-[#111111]/12 pb-5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Verified Buyers
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium text-[#111111]">
              Customer Reviews
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {verifiedApprovedReviews.slice(0, 3).map((rev) => {
              const matchedProd = products.find((p) => p.id === rev.productId);
              return (
                <article
                  key={rev.id}
                  className="border border-[#111111]/12 bg-[#ECE6DA]/50 p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= rev.rating
                                ? 'fill-[#C5A46D] text-[#C5A46D]'
                                : 'text-[#111111]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#292929]/65">
                        {formatDisplayDate(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#292929]/85 leading-relaxed line-clamp-4">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <div className="border-t border-[#111111]/10 pt-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-medium text-[#111111] flex items-center gap-1.5">
                        <span>{rev.authorName}</span>
                        {rev.verifiedBuyer && (
                          <BadgeCheck className="h-3.5 w-3.5 text-[#6E5221]" aria-label="Verified buyer" />
                        )}
                      </p>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#292929]/60 mt-0.5">
                        Fit: {rev.fitRating}
                      </p>
                    </div>
                    {matchedProd && (
                      <button
                        type="button"
                        onClick={() => onViewProduct(matchedProd)}
                        className="text-xs underline text-[#6E5221] hover:text-[#111111] cursor-pointer text-right"
                      >
                        {matchedProd.name}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 9. Privilege Club Editorial Callout */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 bg-[#111111] border border-[#C5A46D]/50 text-[#F6F2EA] px-8 py-12 sm:px-12">
          <div className="max-w-xl space-y-2.5">
            <div className="flex items-center gap-2 text-[#D4B77E]">
              <Crown className="h-4 w-4" />
              <span className="text-xs uppercase tracking-[0.22em]">
                VALOREVITAE Privilege Club
              </span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium">
              Not Everyone Gets Access.
            </h2>
            <p className="text-sm text-[#F6F2EA]/80 leading-relaxed">
              Flat {settings.membershipDiscountPercent}% off eligible purchases, free home delivery, early access to new drops, and opt-in WhatsApp launch dispatches for {formatMembershipDuration(settings.membershipDurationMonths)}.
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end shrink-0 gap-3">
            <p className="font-editorial text-4xl text-[#D4B77E] tabular-nums">
              ₹{settings.membershipPrice}{' '}
              <span className="font-sans text-xs text-[#F6F2EA]/70 uppercase tracking-[0.14em]">
                / {formatMembershipDuration(settings.membershipDurationMonths)}
              </span>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('membership')}
              className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] cursor-pointer luxury-transition"
            >
              Join The Club
            </button>
          </div>
        </div>
      </section>

      {/* 10. The World of VALOREVITAE Lookbook Gallery */}
      <section className="mx-auto max-w-7xl px-6 pb-16 lg:px-8">
        <div className="mb-8 border-b border-[#111111]/12 pb-5">
          <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
            Lookbook
          </p>
          <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium text-[#111111]">
            The World of VALOREVITAE
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {SHOP_THE_LOOK_GALLERY.map((look, idx) => {
            const matchedProduct = products.find((p) => p.id === look.productId);
            return (
              <button
                key={look.src}
                type="button"
                onClick={() => {
                  if (matchedProduct) {
                    onViewProduct(matchedProduct);
                  } else {
                    onNavigate('shop');
                  }
                }}
                className="group relative aspect-[3/4] overflow-hidden bg-[#ECE6DA] text-left cursor-pointer"
                aria-label={`View ${look.label}`}
              >
                <img
                  src={getCompactImageUrl(look.src)}
                  srcSet={getResponsiveSrcSet(look.src)}
                  sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 15vw"
                  alt={`VALOREVITAE ${look.label} editorial look ${idx + 1}`}
                  width={896}
                  height={1200}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 luxury-transition flex flex-col justify-end p-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#D4B77E]">
                    View Piece
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#F6F2EA] line-clamp-2">
                    {look.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated Instagram link block */}
        <div className="mt-10 border border-[#111111]/12 bg-[#ECE6DA]/60 px-6 py-8 sm:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center border border-[#C5A46D]/60 bg-[#111111] text-[#D4B77E] shrink-0">
              <Instagram className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
                On Instagram
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111111]">
                Follow @valorevitae.clothing
              </h3>
              <p className="text-xs sm:text-sm text-[#292929]/75">
                Styling stories, tailoring close-ups, and early previews of upcoming atelier drops.
              </p>
            </div>
          </div>
          <a
            href={getInstagramUrl(settings.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition shrink-0 whitespace-nowrap"
          >
            <Instagram className="h-4 w-4" />
            Follow on Instagram
          </a>
        </div>
      </section>

      {/* 11. Newsletter */}
      <section id="newsletter" className="border-t border-[#111111]/12 bg-[#ECE6DA]">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
            Private Dispatches
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl font-medium text-[#111111]">
            Enter the World of VALOREVITAE
          </h2>
          <p className="mx-auto max-w-lg text-sm text-[#292929]/80 leading-relaxed">
            Receive quiet notice ahead of new releases, seasonal archive openings
            {settings.newsletterOfferEnabled
              ? `, and a single-use ${settings.newsletterDiscountPercent}% first-order code.`
              : '.'}
          </p>

          <form
            onSubmit={handleSubscribe}
            className="mx-auto flex max-w-md flex-col sm:flex-row gap-3 pt-2"
          >
            <input
              type="email"
              required
              aria-label="Email address for VALOREVITAE newsletter"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 border border-[#111111]/25 bg-white px-4 py-3 text-sm text-[#111111] focus:outline-none focus:border-[#6E5221]"
            />
            <button
              type="submit"
              disabled={subStatus === 'loading'}
              className="bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] disabled:opacity-60 cursor-pointer luxury-transition shrink-0"
            >
              {subStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>

          {subStatus === 'success' && (
            <div className="pt-2 space-y-2.5">
              <p className="text-xs text-[#292929]">
                {subAlreadyClaimed
                  ? 'You are already subscribed — check your earlier code for your first-order offer.'
                  : 'Welcome to the VALOREVITAE private list.'}
              </p>
              {subCouponCode && (
                <div className="inline-flex flex-wrap items-center justify-center gap-3 border border-[#C5A46D]/60 bg-[#111111] px-5 py-3 text-[#F6F2EA]">
                  <span className="text-xs uppercase tracking-[0.16em] text-[#D4B77E]">
                    {settings.newsletterDiscountPercent}% Off Code:
                  </span>
                  <strong className="text-sm tracking-[0.16em] tabular-nums">
                    {subCouponCode}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(subCouponCode).catch(() => {});
                      setCopiedCoupon(true);
                      window.setTimeout(() => setCopiedCoupon(false), 1800);
                    }}
                    className="border border-[#C5A46D]/60 px-2.5 py-1 text-xs uppercase tracking-[0.14em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer"
                  >
                    {copiedCoupon ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}

          {subStatus === 'error' && (
            <p className="text-xs text-red-700">
              {subErrorMsg || 'We could not save your email right now. Please try again.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
