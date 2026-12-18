import { useMemo, useState } from 'react';
import { ArrowRight, Check, Crown, SlidersHorizontal } from 'lucide-react';
import { AppRoute, Product, SiteSettings } from '../types';
import { ProductCard } from '../components/ProductCard';

interface SignatureCollectionPageProps {
  products: Product[];
  settings: SiteSettings;
  wishlist: string[];
  isMember: boolean;
  searchQuery: string;
  onClearSearch: () => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onSubscribeWaitlist: (email: string) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

type SignatureTab = 'mens-exclusive' | 'woman-exclusive';

const WOMAN_SIGNATURE_SILHOUETTES = [
  'Structured Atelier Blazers',
  'Silk-Linen Evening Shirts',
  'High-Waist Tailored Trousers',
  'Architectural Draped Gowns',
  'Monochrome Monogram Co-ord Sets',
];

export function SignatureCollectionPage({
  products,
  settings,
  wishlist,
  isMember,
  searchQuery,
  onClearSearch,
  onToggleWishlist,
  onQuickAdd,
  onViewProduct,
  onSubscribeWaitlist,
  onNavigate,
}: SignatureCollectionPageProps) {
  const [activeTab, setActiveTab] = useState<SignatureTab>('mens-exclusive');
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [showFilters, setShowFilters] = useState(false);

  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [waitlistError, setWaitlistError] = useState<string | null>(null);

  const mensSignatureProducts = useMemo(() => {
    let list = products.filter(
      (p) => p.subcategory === 'Signature Collection' && p.category === 'men'
    );

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    if (selectedSize !== 'ALL') {
      list = list.filter((p) => p.sizes.includes(selectedSize));
    }

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return list;
  }, [products, searchQuery, selectedSize, sortBy]);

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistStatus('loading');
    setWaitlistError(null);
    try {
      await onSubscribeWaitlist(waitlistEmail.trim());
      setWaitlistEmail('');
      setWaitlistStatus('success');
    } catch (err) {
      setWaitlistError(
        err instanceof Error ? err.message : 'Unable to register right now. Please try again.'
      );
      setWaitlistStatus('error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 min-h-[70vh]">
      {/* Page Header */}
      <div className="border-b border-[#111111]/15 pb-8">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
          VALOREVITAE Atelier
        </p>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium">
          Signature Collection
        </h1>
        <p className="mt-3 text-sm text-[#292929]/75 max-w-2xl">
          Limited-release atelier pieces crafted in small batches for elevated evening and formal presence.
        </p>

        {/* Exclusive Collection Tabs */}
        <div
          role="tablist"
          aria-label="Signature Collection Divisions"
          className="mt-8 flex flex-wrap gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mens-exclusive'}
            onClick={() => setActiveTab('mens-exclusive')}
            className={`border px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
              activeTab === 'mens-exclusive'
                ? 'border-[#111111] bg-[#111111] text-[#C5A46D]'
                : 'border-[#111111]/25 bg-transparent text-[#111111] hover:border-[#111111]'
            }`}
          >
            Mens Exclusive Collection
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'woman-exclusive'}
            onClick={() => setActiveTab('woman-exclusive')}
            className={`border px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
              activeTab === 'woman-exclusive'
                ? 'border-[#111111] bg-[#111111] text-[#C5A46D]'
                : 'border-[#111111]/25 bg-transparent text-[#111111] hover:border-[#111111]'
            }`}
          >
            Woman Exclusive Collection
          </button>
        </div>

        {searchQuery && activeTab === 'mens-exclusive' && (
          <div className="mt-5 flex items-center gap-3 text-xs">
            <span className="text-[#292929]/70">
              Showing results for &ldquo;{searchQuery}&rdquo;
            </span>
            <button
              onClick={onClearSearch}
              className="underline text-[#A6844B] cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Mens Exclusive Collection */}
      {activeTab === 'mens-exclusive' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 py-6 border-b border-[#111111]/10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:text-[#A6844B] cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </button>
              <span className="text-xs text-[#292929]/60 tabular-nums">
                {mensSignatureProducts.length}{' '}
                {mensSignatureProducts.length === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            <select
              aria-label="Sort signature products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="border border-[#111111]/20 bg-transparent px-3 py-2 text-xs uppercase tracking-[0.14em] focus:outline-none focus:border-[#111111]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>

          {showFilters && (
            <div className="py-6 border-b border-[#111111]/10">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70 mb-2.5">
                Size
              </p>
              <div className="flex flex-wrap gap-2">
                {['ALL', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
                      selectedSize === s
                        ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                        : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    {s === 'ALL' ? 'All Sizes' : s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mensSignatureProducts.length === 0 ? (
            <div className="py-20 text-center border border-[#111111]/10 mt-8 bg-[#ECE6DA]/40 px-6">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B] mb-2">
                Mens Exclusive Collection
              </p>
              <h2 className="font-editorial text-3xl font-medium">
                No pieces match your current filter
              </h2>
              <p className="mt-3 text-sm text-[#292929]/75 max-w-md mx-auto">
                Reset your size filter or search query to view available limited-release garments.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {mensSignatureProducts.map((product) => (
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
          )}
        </div>
      )}

      {/* Tab 2: Woman Exclusive Collection */}
      {activeTab === 'woman-exclusive' && (
        <div className="mt-10 bg-[#111111] text-[#F6F2EA] border border-[#C5A46D]/30 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[420px] lg:min-h-[560px] bg-[#181818]">
              <img
                src="/src/assets/images/woman_exclusive_indian_model_1797455675925.jpg"
                alt="VALOREVITAE Woman Exclusive Collection Indian model wearing burgundy draped gown and ivory bolero"
                width={896}
                height={1200}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#C5A46D]">
                    Signature Womenswear
                  </p>
                  <p className="font-editorial text-2xl text-[#F6F2EA]">
                    Woman Exclusive Collection
                  </p>
                </div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#C5A46D]">
                  Coming Soon
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-6">
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#C5A46D]">
                Coming Soon · Private Atelier Release
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-[1.08]">
                Woman Exclusive Collection
              </h2>
              <p className="text-sm sm:text-base text-[#F6F2EA]/75 leading-relaxed max-w-xl">
                Designed in limited runs with refined monochrome tailoring, draped evening silks, and structured blazers crafted to make every customer feel truly elevated.
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tracking-[0.16em] uppercase text-[#C5A46D]/90 border-t border-b border-[#F6F2EA]/12 py-4">
                {WOMAN_SIGNATURE_SILHOUETTES.map((item, idx) => (
                  <span key={item} className="inline-flex items-center gap-4">
                    <span>{item}</span>
                    {idx < WOMAN_SIGNATURE_SILHOUETTES.length - 1 && (
                      <span aria-hidden="true" className="text-[#F6F2EA]/25">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>

              <div className="border border-[#C5A46D]/35 bg-[#181818] p-6">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
                  Private Launch List
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#F6F2EA]/70">
                  Register your email for first-hour notification when the Woman Exclusive Collection opens.
                </p>

                {waitlistStatus === 'success' ? (
                  <div className="mt-4 flex items-center gap-2 text-sm text-[#C5A46D]">
                    <Check className="h-4 w-4" />
                    <span>You are registered on the Woman Exclusive launch list.</span>
                  </div>
                ) : (
                  <form onSubmit={handleWaitlistSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
                    <input
                      type="email"
                      required
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="flex-1 border border-[#F6F2EA]/25 bg-[#111111] px-4 py-3 text-sm text-[#F6F2EA] placeholder:text-[#F6F2EA]/40 focus:outline-none focus:border-[#C5A46D]"
                    />
                    <button
                      type="submit"
                      disabled={waitlistStatus === 'loading'}
                      className="bg-[#C5A46D] px-7 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#F6F2EA] disabled:opacity-60 cursor-pointer luxury-transition whitespace-nowrap"
                    >
                      {waitlistStatus === 'loading' ? 'Saving...' : 'Notify Me'}
                    </button>
                  </form>
                )}
                {waitlistStatus === 'error' && (
                  <p className="mt-2 text-xs text-red-400">
                    {waitlistError || 'Unable to register right now. Please try again.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onNavigate('membership')}
                  className="inline-flex items-center gap-2 border border-[#C5A46D] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  <Crown className="h-4 w-4" />
                  Early Access via Privilege Club (₹{settings.membershipPrice})
                </button>
                <button
                  onClick={() => setActiveTab('mens-exclusive')}
                  className="inline-flex items-center gap-2 border border-[#F6F2EA]/30 px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:border-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  View Mens Exclusive
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
