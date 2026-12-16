import { useState } from 'react';
import { ArrowRight, Crown, Instagram } from 'lucide-react';
import {
  INSTAGRAM_GALLERY,
  MEN_CATEGORIES,
} from '../data/seed';
import { AppRoute, Product, SiteSettings } from '../types';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  products: Product[];
  settings: SiteSettings;
  wishlist: string[];
  isMember: boolean;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
  onSubscribeNewsletter: (email: string) => Promise<void>;
}

export function HomePage({
  products,
  settings,
  wishlist,
  isMember,
  onToggleWishlist,
  onQuickAdd,
  onViewProduct,
  onNavigate,
  onSubscribeNewsletter,
}: HomePageProps) {
  const [email, setEmail] = useState('');
  const [subStatus, setSubStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 6);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubStatus('loading');
    try {
      await onSubscribeNewsletter(email.trim());
      setEmail('');
      setSubStatus('success');
    } catch {
      setSubStatus('error');
    }
  };

  return (
    <div className="bg-[#F6F2EA] text-[#111111]">
      {/* 1. Full-screen Cinematic Hero */}
      <section className="relative min-h-[78vh] lg:min-h-[86vh] w-full overflow-hidden bg-[#111111] flex items-end">
        <img
          src="/src/assets/images/hero_luxury_campaign_1797456588491.jpg"
          alt="VALOREVITAE luxury tailored outfit campaign in golden-hour stone colonnade"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[72%_20%] lg:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-14 pt-32 sm:pb-20 lg:px-8 animate-vv-fade">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C5A46D] mb-4">
              Elevate Your Presence. Define Your Value.
            </p>
            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-medium text-[#F6F2EA] leading-[1.05] text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#F6F2EA]/85 max-w-lg leading-relaxed">
              {settings.heroSubheadline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => onNavigate('men')}
                className="bg-[#F6F2EA] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#C5A46D] cursor-pointer luxury-transition"
              >
                Shop Men
              </button>
              <button
                onClick={() => onNavigate('new-arrivals')}
                className="border border-[#F6F2EA]/70 bg-black/20 backdrop-blur-[2px] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer luxury-transition"
              >
                New Arrivals
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Collection (Men) */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6844B]">
              Curated Wardrobe
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
              Featured Collection
            </h2>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#111111] hover:text-[#A6844B] cursor-pointer luxury-transition"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 items-stretch">
          {/* Men's Casual Shirts */}
          <div className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px]">
            <img
              src="/assets/aistudio/IMG-20261216-WA0030_b019f252.jpg"
              alt="VALOREVITAE Men's Casualwear Collection"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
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
              src="/assets/aistudio/IMG-20261217-WA0001_b3b77868.jpg"
              alt="VALOREVITAE Signature Series luxury editorial campaign"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-[56%_15%] transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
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

          {/* Woman Exclusive Collection — Coming Soon */}
          <div className="group relative flex flex-col overflow-hidden bg-[#111111] text-[#F6F2EA] min-h-[420px] md:col-span-2 lg:col-span-1">
            <img
              src="/src/assets/images/woman_monochrome_coord_1797457005997.jpg"
              alt="VALOREVITAE Woman tailored monochrome monogram co-ord set preview"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
            <div className="relative z-10 mt-auto p-8">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
                Coming Soon · Inaugural Womenswear
              </p>
              <h3 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium leading-tight">
                Woman
              </h3>
              <p className="mt-3 text-xs text-[#F6F2EA]/75 leading-relaxed">
                Tailored blazers, silk-linen shirts, architectural dresses, and monochrome co-ord sets—arriving soon.
              </p>
              <button
                onClick={() => onNavigate('women-exclusive')}
                className="mt-6 inline-flex items-center gap-2 border-b border-[#C5A46D] pb-1 text-xs uppercase tracking-[0.2em] text-[#C5A46D] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
              >
                Join Private Waitlist <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. New Arrivals Grid */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6844B]">
              Signature Release · ₹1,500
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
              New Arrivals
            </h2>
          </div>
          <button
            onClick={() => onNavigate('new-arrivals')}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#111111] hover:text-[#A6844B] cursor-pointer luxury-transition"
          >
            Shop All Pieces <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {newArrivals.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              isMember={isMember}
              membershipDiscountPercent={settings.membershipDiscountPercent}
              onToggleWishlist={onToggleWishlist}
              onQuickAdd={onQuickAdd}
              onViewProduct={onViewProduct}
            />
          ))}
        </div>
      </section>

      {/* 4. Signature Collection Editorial Banner */}
      <section className="bg-[#111111] text-[#F6F2EA] my-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative min-h-[380px] lg:min-h-[520px] overflow-hidden">
            <img
              src="/assets/aistudio/IMG-20261216-WA0035_f2638ba4.jpg"
              alt="VALOREVITAE woven collar label craftsmanship detail"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center px-8 py-14 sm:px-14 lg:px-16">
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#C5A46D]">
              Signature Collection
            </p>
            <h2 className="mt-3 font-editorial text-4xl sm:text-5xl font-medium leading-[1.1] text-balance">
              The Art of Elegance.
            </h2>
            <p className="mt-5 text-sm text-[#F6F2EA]/75 leading-relaxed max-w-md">
              Designed for individuals who believe confidence is the ultimate style statement. Every garment balances architectural checks, breathable cotton-linen weaves, and the restrained detail of our obsidian-and-gold collar crest.
            </p>
            <div className="mt-8">
              <button
                onClick={() => onNavigate('collections')}
                className="bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
              >
                Discover The Collection
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Brand Philosophy & Why VALOREVITAE */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#A6844B]">
            Brand Philosophy
          </p>
          <h2 className="mt-3 font-editorial text-4xl sm:text-5xl font-medium text-balance">
            Not Just What You Wear. Who You Are.
          </h2>
          <p className="mt-6 text-sm sm:text-base text-[#292929]/80 leading-relaxed">
            VALOREVITAE offers luxury outfits designed to make every customer feel truly elevated. Built on the conviction that true sophistication requires no excess, every piece unites thoughtfully selected fabrics, composed proportions, and enduring silhouettes for quiet permanence.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#111111]/12 pt-12">
          {[
            { num: '01', title: 'Selected Fabrics', desc: 'Breathable cotton-linen blends chosen for natural texture, comfort, and graceful drape.' },
            { num: '02', title: 'Refined Tailoring', desc: 'Clean shoulder geometry, structured collars, and balanced hems made to move with you.' },
            { num: '03', title: 'Timeless Design', desc: 'Composed palettes of terracotta, pine, slate indigo, and crimson that outlast fleeting trends.' },
            { num: '04', title: 'Attention to Detail', desc: 'Reinforced seams, tonal buttons, and the woven VALOREVITAE collar emblem.' },
            { num: '05', title: 'Everyday Comfort', desc: 'Pre-washed finishes engineered for long days from morning meetings to evening gatherings.' },
            { num: '06', title: 'Direct Client Care', desc: 'Accessible WhatsApp and phone support for sizing guidance, order tracking, and care inquiries.' },
          ].map((item) => (
            <div key={item.num} className="space-y-2">
              <span className="font-editorial text-xl text-[#A6844B] tabular-nums">{item.num}.</span>
              <h3 className="font-editorial text-2xl font-medium text-[#111111]">{item.title}</h3>
              <p className="text-sm text-[#292929]/75 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Privilege Membership Editorial Callout */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 bg-[#111111] border border-[#C5A46D]/60 px-8 py-12 sm:px-12 text-[#F6F2EA]">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-[#C5A46D] mb-2">
              <Crown className="h-4 w-4" />
              <span className="text-[11px] uppercase tracking-[0.22em]">
                VALOREVITAE Privilege Club
              </span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium">
              Not Everyone Gets Access.
            </h2>
            <p className="mt-3 text-sm text-[#F6F2EA]/75 leading-relaxed">
              Enjoy a flat {settings.membershipDiscountPercent}% discount on eligible purchases, free home delivery, early collection access, and WhatsApp launch dispatches for {settings.membershipDurationMonths} months.
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end shrink-0 gap-3">
            <p className="font-editorial text-3xl text-[#C5A46D] tabular-nums">
              ₹{settings.membershipPrice}{' '}
              <span className="text-sm text-[#F6F2EA]/70 font-sans">/ 6 months</span>
            </p>
            <button
              onClick={() => onNavigate('membership')}
              className="bg-[#C5A46D] px-8 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
            >
              Join The Privilege Club
            </button>
          </div>
        </div>
      </section>

      {/* 7. The World of VALOREVITAE (Gallery) */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6844B]">
              Editorial Journal
            </p>
            <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium">
              The World of VALOREVITAE
            </h2>
          </div>
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#111111] hover:text-[#A6844B] luxury-transition"
            >
              <Instagram className="h-4 w-4" />
              Follow on Instagram
            </a>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {INSTAGRAM_GALLERY.map((src, idx) => (
            <button
              key={src}
              onClick={() => onNavigate('shop')}
              className="group relative aspect-[3/4] overflow-hidden bg-[#ECE6DA] cursor-pointer"
              aria-label={`View lookbook image ${idx + 1}`}
            >
              <img
                src={src}
                alt={`VALOREVITAE editorial look ${idx + 1}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      </section>

      {/* 8. Newsletter */}
      <section className="border-t border-[#111111]/12 bg-[#ECE6DA]/60 px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
            Private Dispatches
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium">
            Enter The World of VALOREVITAE
          </h2>
          <p className="mt-3 text-sm text-[#292929]/75">
            Receive quiet notices for new collection releases and seasonal arrivals.
          </p>
          <form onSubmit={handleSubscribe} className="mt-8 flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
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
          {subStatus === 'success' && (
            <p className="mt-3 text-xs text-[#292929]">
              Thank you for entering the world of VALOREVITAE.
            </p>
          )}
          {subStatus === 'error' && (
            <p className="mt-3 text-xs text-red-700">
              We could not save your email right now. Please try again.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
