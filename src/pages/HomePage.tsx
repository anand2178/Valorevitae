import { useEffect, useState } from 'react';
import { ArrowRight, Crown, Instagram } from 'lucide-react';
import {
  formatMembershipDuration,
  MEN_CATEGORIES,
  SHOP_THE_LOOK_GALLERY,
} from '../data/seed';
import { AppRoute, Product, SiteSettings } from '../types';
import { getInstagramUrl } from '../lib/socialLinks';
const HERO_SLIDES = [
  {
    src: '/assets/hd/hd_hero_slide_1.webp',
    alt: 'VALOREVITAE luxury fashion duo in sunlit travertine stone colonnade',
  },
  {
    src: '/assets/hd/hd_hero_slide_2.webp',
    alt: 'VALOREVITAE sandstone palace terrace luxury couple campaign at sunset',
  },
  {
    src: '/assets/hd/hd_hero_slide_3.webp',
    alt: 'VALOREVITAE dark honed-travertine and brushed-brass gallery luxury duo',
  },
  {
    src: '/assets/hd/hd_hero_slide_4.webp',
    alt: 'VALOREVITAE twilight limestone courtyard luxury fashion editorial',
  },
];

const SLIDE_TRANSLATE_CLASSES = [
  'translate-x-0',
  '-translate-x-full',
  '-translate-x-[200%]',
  '-translate-x-[300%]',
];

interface HomePageProps {
  products: Product[];
  settings: SiteSettings;
  wishlist: string[];
  isMember: boolean;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
  onSubscribeNewsletter: (
    email: string
  ) => Promise<{ couponCode?: string; alreadyClaimed?: boolean } | void>;
}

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
    subtitle: 'Structured full-grain calfskin silhouettes finished with brushed champagne hardware.',
    image: '/assets/hd/hd_handbags_editorial.webp',
    alt: 'VALOREVITAE structured black leather top-handle handbag on warm travertine plinth',
  },
  {
    id: 'Accessories',
    title: 'Accessories',
    kicker: 'Atelier Accents',
    subtitle: 'Printed silk-twill scarves, obsidian leather belts, and sculpted acetate eyewear.',
    image: '/assets/hd/hd_accessories_editorial.webp',
    alt: 'VALOREVITAE silk scarf, obsidian leather belt with brass buckle, and tortoiseshell sunglasses',
  },
] as const;

export function HomePage({
  products,
  settings,
  onViewProduct,
  onNavigate,
  onSubscribeNewsletter,
}: HomePageProps) {
  const [email, setEmail] = useState('');
  const [subStatus, setSubStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [subErrorMsg, setSubErrorMsg] = useState<string | null>(null);
  const [subCouponCode, setSubCouponCode] = useState<string | null>(null);
  const [subAlreadyClaimed, setSubAlreadyClaimed] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<number[]>([0]);
  const [selectedUpcoming, setSelectedUpcoming] = useState<string | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [waitlistErrorMsg, setWaitlistErrorMsg] = useState<string | null>(null);
  const [waitlistCouponCode, setWaitlistCouponCode] = useState<string | null>(null);
  const [showMaterialDetails, setShowMaterialDetails] = useState(false);

  useEffect(() => {
    const nextIdx = (heroIndex + 1) % HERO_SLIDES.length;
    const preloadTimer = window.setTimeout(() => {
      setLoadedSlides((prev) =>
        prev.includes(nextIdx) && prev.includes(heroIndex)
          ? prev
          : Array.from(new Set([...prev, heroIndex, nextIdx]))
      );
    }, 1500);
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => {
      window.clearTimeout(preloadTimer);
      window.clearInterval(timer);
    };
  }, [heroIndex]);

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
      {/* 1. Full-screen Cinematic Hero Carousel (slides left every 3s, fixed editorial copy) */}
      <section className="relative min-h-[78vh] lg:min-h-[86vh] w-full overflow-hidden bg-[#111111] flex items-end">
        <div
          className={`absolute inset-0 flex h-full w-full transition-transform duration-1000 ease-in-out ${SLIDE_TRANSLATE_CLASSES[heroIndex]}`}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <div key={slide.src} className="relative h-full w-full shrink-0">
              {(idx === 0 || loadedSlides.includes(idx)) && (
                <img
                  src={slide.src}
                  alt={slide.alt}
                  width={1376}
                  height={768}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding={idx === 0 ? 'sync' : 'async'}
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-[66%_20%] lg:object-center"
                />
              )}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-14 pt-32 sm:pb-20 lg:px-8 animate-vv-fade flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.26em] text-[#D4B77E] mb-4 font-medium">
              Elevate Your Presence. Define Your Value.
            </p>
            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-medium text-[#F6F2EA] leading-[1.05] text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#F6F2EA]/85 max-w-lg leading-relaxed">
              {settings.heroSubheadline}
            </p>
          </div>

          <div className="flex items-center gap-2 pb-1" aria-label="Hero campaign slides">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => {
                  setLoadedSlides((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
                  setHeroIndex(idx);
                }}
                aria-label={`View hero campaign ${idx + 1}`}
                className={`h-[2px] cursor-pointer luxury-transition ${
                  heroIndex === idx
                    ? 'w-8 bg-[#C5A46D]'
                    : 'w-4 bg-[#F6F2EA]/35 hover:bg-[#F6F2EA]/70'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Collection (Men) */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Curated Wardrobe
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
              Featured Collection
            </h2>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 items-stretch">
          {/* Men's Casual Shirts */}
          <div className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px]">
            <img
              src="/assets/hd/hd_men_featured.webp"
              alt="VALOREVITAE Men's Casualwear Collection"
              width={896}
              height={1050}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E] font-medium">
                Menswear Atelier
              </p>
              <h3 className="mt-2 font-editorial text-4xl font-medium">Men</h3>
              <p className="mt-3 text-xs text-[#F6F2EA]/75 leading-relaxed max-w-md">
                {MEN_CATEGORIES.join(' · ')}
              </p>
              <button
                onClick={() => onNavigate('men')}
                className="mt-6 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:text-[#C5A46D] cursor-pointer luxury-transition"
              >
                Explore Men <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Heritage Signature Shirts */}
          <div className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px]">
            <img
              src="/assets/hd/hd_signature_series.webp"
              alt="VALOREVITAE Signature Series luxury editorial campaign"
              width={896}
              height={1200}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E] font-medium">
                Limited Editorial Release
              </p>
              <h3 className="mt-2 font-editorial text-4xl font-medium">Signature Series</h3>
              <p className="mt-3 text-xs text-[#F6F2EA]/75 leading-relaxed max-w-md">
                Checkered cotton-linen &amp; brushed heritage plaid shirts crafted for composed everyday presence.
              </p>
              <button
                onClick={() => onNavigate('collections')}
                className="mt-6 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:text-[#C5A46D] cursor-pointer luxury-transition"
              >
                Explore Signature <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Women's Exclusive Collection */}
          <div className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px] md:col-span-2 lg:col-span-1">
            <img
              src="/assets/hd/woman_monochrome_coord_hd.webp"
              alt="VALOREVITAE Women's tailored monochrome monogram co-ord set preview"
              width={896}
              height={1200}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E] font-medium">
                Womenswear Collection
              </p>
              <h3 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium leading-tight">
                Women
              </h3>
              <p className="mt-3 text-xs text-[#F6F2EA]/75 leading-relaxed">
                Explore signature women&apos;s denim now, with tailored blazers, silk-linen shirts, and co-ord sets expanding soon.
              </p>
              <button
                onClick={() => onNavigate('women-exclusive')}
                className="mt-6 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#C5A46D] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
              >
                Explore Women&apos;s <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Upcoming Maison Categories — Perfumes, Handbags & Accessories */}
      <section id="upcoming-collections" className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Maison Expansion · Coming Soon
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium text-balance">
              Perfumes, Handbags &amp; Accessories
            </h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#292929]/75 whitespace-nowrap shrink-0">
            Private Preview
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 items-stretch">
          {UPCOMING_MAISON_LINES.map((item) => {
            const isSelected = selectedUpcoming === item.id;
            return (
              <article
                key={item.id}
                className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[440px]"
              >
                <div className="absolute inset-0 bg-[#ECE6DA]">
                  <img
                    src={item.image}
                    alt={item.alt}
                    width={896}
                    height={1200}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

                <div className="relative z-10 mt-auto p-8 flex flex-col items-start">
                  <p className="text-xs uppercase tracking-[0.22em] text-[#D4B77E] font-medium">
                    {item.kicker}
                  </p>
                  <h3 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium leading-tight">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-xs text-[#F6F2EA]/80 leading-relaxed">
                    {item.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUpcoming((prev) => (prev === item.id ? null : item.id));
                      setWaitlistStatus('idle');
                    }}
                    className={`mt-6 inline-flex items-center gap-2 border px-6 py-2.5 text-xs uppercase tracking-[0.2em] font-medium whitespace-nowrap shrink-0 cursor-pointer luxury-transition ${
                      isSelected
                        ? 'border-[#C5A46D] bg-[#C5A46D] text-[#111111]'
                        : 'border-[#C5A46D]/75 bg-[#111111]/80 text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#111111]'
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
          <div className="mt-8 border border-[#111111]/15 bg-[#ECE6DA]/65 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 animate-vv-fade">
            <div className="max-w-lg">
              <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
                {selectedUpcoming} · Private Waitlist
              </p>
              <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-medium text-[#111111]">
                Notify Me When {selectedUpcoming} Launches
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#292929]/75">
                Leave your email to receive priority release notice when our {selectedUpcoming.toLowerCase()} collection opens.
              </p>
            </div>

            <div className="w-full lg:w-auto lg:min-w-[400px]">
              <form
                onSubmit={handleWaitlistSubscribe}
                className="flex flex-col sm:flex-row gap-3 w-full"
              >
                <input
                  type="email"
                  required
                  aria-label={`Email address for ${selectedUpcoming} launch updates`}
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 border border-[#111111]/25 bg-[#F6F2EA] px-4 py-3 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  disabled={waitlistStatus === 'loading'}
                  className="bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer luxury-transition"
                >
                  {waitlistStatus === 'loading' ? 'Saving...' : 'Notify Me'}
                </button>
              </form>
              {waitlistStatus === 'success' && (
                <p className="mt-2.5 text-xs text-[#292929]">
                  You are registered for {selectedUpcoming} launch updates.
                  {waitlistCouponCode ? (
                    <>
                      {' '}First-order code: <strong>{waitlistCouponCode}</strong> ({settings.newsletterDiscountPercent}% off).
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

      {/* 4. Signature Collection Editorial Banner */}
      <section className="bg-[#111111] text-[#F6F2EA] my-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative min-h-[380px] lg:min-h-[520px] overflow-hidden">
            <img
              src="/assets/hd/hd_signature_banner.webp"
              alt="VALOREVITAE warm ivory tailored cotton-linen shirt with obsidian-and-gold collar label"
              width={1024}
              height={1024}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center px-8 py-14 sm:px-14 lg:px-16">
            <p className="text-xs uppercase tracking-[0.24em] text-[#D4B77E] font-medium">
              Signature Collection · Atelier Standard
            </p>
            <h2 className="mt-3 font-editorial text-4xl sm:text-5xl font-medium leading-[1.1] text-balance">
              We Don&apos;t Design Clothes. We Design Status Symbols.
            </h2>
            <p className="mt-5 text-sm text-[#F6F2EA]/80 leading-relaxed max-w-lg">
              Every VALOREVITAE garment begins with exceptional fabric. Woven from long-staple breathable cotton-linen and mercerized cotton-sateen, our textiles deliver a crisp architectural drape, natural airflow, and enduring softness against the skin—finished with high-density stitching, horn-style buttons, and our woven obsidian-and-gold collar crest.
            </p>
            <div className="mt-8">
              <button
                type="button"
                aria-expanded={showMaterialDetails}
                onClick={() => setShowMaterialDetails((prev) => !prev)}
                className="bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.22em] font-semibold text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
              >
                THE MATERIAL
              </button>

              {showMaterialDetails && (
                <div className="mt-6 border-t border-[#C5A46D]/30 pt-5 space-y-3 text-xs text-[#F6F2EA]/80 leading-relaxed animate-vv-fade">
                  <div>
                    <span className="uppercase tracking-[0.18em] text-[#C5A46D] font-medium">
                      01 · Noble Natural Fibers:
                    </span>{' '}
                    Pre-washed cotton-linen checks and mercerized sateen retain sharp collar lines without stiffness and resist everyday creasing.
                  </div>
                  <div>
                    <span className="uppercase tracking-[0.18em] text-[#C5A46D] font-medium">
                      02 · Precision Construction:
                    </span>{' '}
                    Reinforced single-needle seams, contoured cuffs, and durable tonal buttons built to hold their form season after season.
                  </div>
                  <div>
                    <span className="uppercase tracking-[0.18em] text-[#C5A46D] font-medium">
                      03 · Quiet Presence:
                    </span>{' '}
                    Finished with our signature obsidian-and-gold collar emblem—crafted to elevate every room you walk into.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Brand Philosophy & Why VALOREVITAE */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
            Brand Philosophy
          </p>
          <h2 className="mt-3 font-editorial text-4xl sm:text-5xl font-medium text-balance">
            Not Just What You Wear. Who You Are.
          </h2>
          <p className="mt-6 text-sm sm:text-base text-[#292929]/85 leading-relaxed">
            Built on the conviction that true sophistication requires no excess, every VALOREVITAE silhouette pairs thoughtfully selected natural fabrics with balanced proportions and quiet permanence across menswear and womenswear.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#111111]/12 pt-12">
          {[
            { num: '01', title: 'Selected Fabrics', desc: 'Breathable cotton-linen blends chosen for natural texture, comfort, and graceful drape.' },
            { num: '02', title: 'Refined Tailoring', desc: 'Clean shoulder geometry, structured collars, and balanced hems made to move with you.' },
            { num: '03', title: 'Timeless Design', desc: 'Composed palettes of terracotta, pine, slate indigo, and crimson that outlast fleeting trends.' },
            { num: '04', title: 'Attention to Detail', desc: 'Reinforced seams, tonal buttons, and the woven VALOREVITAE collar emblem.' },
            { num: '05', title: 'Everyday Comfort', desc: 'Pre-washed finishes engineered for long days from morning meetings to evening gatherings.' },
            { num: '06', title: 'Small-Batch Production', desc: 'Every release is produced in focused atelier runs to preserve fabric character and finish.' },
          ].map((item) => (
            <div key={item.num} className="space-y-2">
              <span className="font-editorial text-xl text-[#6E5221] tabular-nums">{item.num}.</span>
              <h3 className="font-editorial text-2xl font-medium text-[#111111]">{item.title}</h3>
              <p className="text-sm text-[#292929]/80 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Privilege Membership Editorial Callout */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 bg-[#111111] border border-[#D4B77E]/60 px-8 py-12 sm:px-12 text-[#F6F2EA]">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-[#D4B77E] mb-2">
              <Crown className="h-4 w-4" />
              <span className="text-xs uppercase tracking-[0.22em] font-medium">
                VALOREVITAE Privilege Club
              </span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium">
              Not Everyone Gets Access.
            </h2>
            <p className="mt-3 text-sm text-[#F6F2EA]/80 leading-relaxed">
              Enjoy a flat {settings.membershipDiscountPercent}% discount on eligible purchases, free home delivery, early access to new seasonal drops, and opt-in WhatsApp launch dispatches for {formatMembershipDuration(settings.membershipDurationMonths)}.
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end shrink-0 gap-3">
            <p className="font-editorial text-3xl text-[#D4B77E] tabular-nums">
              ₹{settings.membershipPrice}{' '}
              <span className="text-sm text-[#F6F2EA]/80 font-sans">
                / {formatMembershipDuration(settings.membershipDurationMonths)}
              </span>
            </p>
            <button
              onClick={() => onNavigate('membership')}
              className="bg-[#D4B77E] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
            >
              Join The Privilege Club
            </button>
          </div>
        </div>
      </section>

      {/* 7. The World of VALOREVITAE (Shop the Look Gallery) */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Editorial Journal · Shop The Look
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
              The World of VALOREVITAE
            </h2>
          </div>
          <a
            href={getInstagramUrl(settings.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#111111] hover:text-[#7A5E2C] luxury-transition"
          >
            <Instagram className="h-4 w-4" />
            Follow on Instagram
          </a>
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
                aria-label={`Shop ${look.label}`}
              >
                <img
                  src={look.src}
                  alt={`VALOREVITAE ${look.label} editorial look ${idx + 1}`}
                  width={896}
                  height={1200}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 luxury-transition flex flex-col justify-end p-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#D4B77E] font-medium">
                    Shop This Look
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#F6F2EA] line-clamp-2">
                    {look.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 8. Newsletter */}
      <section
        id="newsletter"
        className="border-t border-[#111111]/12 bg-[#ECE6DA]/60 px-6 py-20 lg:px-8"
      >
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
            Private Dispatches
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium">
            Enter The World of VALOREVITAE
          </h2>
          <p className="mt-3 text-sm text-[#292929]/80">
            Receive quiet notices for new menswear and womenswear releases, limited atelier drops, and seasonal arrivals.
          </p>
          <form onSubmit={handleSubscribe} className="mt-8 flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              aria-label="Email address for newsletter"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 border border-[#111111]/25 bg-[#F6F2EA] px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={subStatus === 'loading'}
              className="bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
            >
              {subStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
          {settings.newsletterOfferEnabled && (
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[#6E5221] font-medium">
              Get {settings.newsletterDiscountPercent}% off your first order upon signup
            </p>
          )}
          {subStatus === 'success' && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-[#292929]">
                {subAlreadyClaimed
                  ? 'You are already subscribed — check your inbox or previous code for your first-order offer.'
                  : 'Thank you for entering the world of VALOREVITAE.'}
              </p>
              {subCouponCode && (
                <div className="inline-flex flex-wrap items-center justify-center gap-3 border border-[#C5A46D] bg-[#111111] px-5 py-3 text-[#F6F2EA]">
                  <span className="text-xs uppercase tracking-[0.14em] text-[#D4B77E]">
                    Your {settings.newsletterDiscountPercent}% Off Code:
                  </span>
                  <strong className="text-sm tracking-[0.14em] tabular-nums">
                    {subCouponCode}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(subCouponCode).catch(() => {});
                      setCopiedCoupon(true);
                      window.setTimeout(() => setCopiedCoupon(false), 1800);
                    }}
                    className="border border-[#D4B77E]/60 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-[#D4B77E] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer"
                  >
                    {copiedCoupon ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}
          {subStatus === 'error' && (
            <p className="mt-3 text-xs text-red-700">
              {subErrorMsg || 'We could not save your email right now. Please try again.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
