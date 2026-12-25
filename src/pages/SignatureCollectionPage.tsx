import { useMemo, useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { AppRoute, Product, SiteSettings } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/ProductGridSkeleton';

interface SignatureCollectionPageProps {
  products: Product[];
  settings: SiteSettings;
  wishlist: string[];
  isMember: boolean;
  productRatings?: Record<string, { avg: number; count: number }>;
  searchQuery: string;
  isLoading?: boolean;
  onClearSearch: () => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onSubscribeWaitlist?: (email: string) => Promise<void>;
  onNavigate?: (route: AppRoute) => void;
  onGoToNewsletter?: () => void;
}

type SignatureTab = 'mens-exclusive' | 'womens-exclusive';

export function SignatureCollectionPage({
  products,
  settings,
  wishlist,
  isMember,
  productRatings,
  searchQuery,
  isLoading = false,
  onClearSearch,
  onToggleWishlist,
  onQuickAdd,
  onViewProduct,
  onNavigate,
  onGoToNewsletter,
}: SignatureCollectionPageProps) {
  const [activeTab, setActiveTab] = useState<SignatureTab>('mens-exclusive');
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [showFilters, setShowFilters] = useState(false);

  const activeCategoryFilter = activeTab === 'mens-exclusive' ? 'men' : 'women';

  const divisionBaseCount = useMemo(
    () =>
      products.filter(
        (p) =>
          p.subcategory === 'Signature Collection' &&
          p.category === activeCategoryFilter
      ).length,
    [products, activeCategoryFilter]
  );

  const visibleSignatureProducts = useMemo(() => {
    let list = products.filter(
      (p) =>
        p.subcategory === 'Signature Collection' &&
        p.category === activeCategoryFilter
    );

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    if (selectedSize !== 'ALL') {
      list = list.filter((p) => p.sizes.includes(selectedSize));
    }

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    return list;
  }, [products, activeCategoryFilter, searchQuery, selectedSize, sortBy]);

  const showToolbar = divisionBaseCount >= 4;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 min-h-[70vh]">
      {/* Page Header */}
      <div className="border-b border-[#111111]/12 pb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          VALOREVITAE Atelier
        </p>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium text-[#111111]">
          Signature Collection
        </h1>
        <p className="mt-3 text-sm text-[#292929]/80 max-w-2xl">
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
            onClick={() => {
              setActiveTab('mens-exclusive');
              setSelectedSize('ALL');
            }}
            className={`border px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
              activeTab === 'mens-exclusive'
                ? 'border-[#111111] bg-[#111111] text-[#D4B77E]'
                : 'border-[#111111]/25 bg-transparent text-[#111111] hover:border-[#111111]'
            }`}
          >
            Men&apos;s Exclusive Collection
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'womens-exclusive'}
            onClick={() => {
              setActiveTab('womens-exclusive');
              setSelectedSize('ALL');
            }}
            className={`border px-6 py-3 text-xs uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
              activeTab === 'womens-exclusive'
                ? 'border-[#111111] bg-[#111111] text-[#D4B77E]'
                : 'border-[#111111]/25 bg-transparent text-[#111111] hover:border-[#111111]'
            }`}
          >
            Women&apos;s Exclusive Collection
          </button>
        </div>

        {searchQuery && (
          <div className="mt-5 flex items-center gap-3 text-xs">
            <span className="text-[#292929]/75">
              Showing results for &ldquo;{searchQuery}&rdquo;
            </span>
            <button
              onClick={onClearSearch}
              className="underline text-[#6E5221] cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}
      </div>

      {/* Active Signature Division Products */}
      <div>
        {showToolbar && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 py-6 border-b border-[#111111]/10">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:text-[#6E5221] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                </button>
                <span className="text-xs text-[#292929]/70 tabular-nums">
                  {visibleSignatureProducts.length}{' '}
                  {visibleSignatureProducts.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>

              <select
                aria-label="Sort signature products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="border border-[#111111]/20 bg-white px-3 py-2 text-xs uppercase tracking-[0.14em] focus:outline-none focus:border-[#6E5221]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            {showFilters && (
              <div className="py-6 border-b border-[#111111]/10">
                <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/70 mb-2.5">
                  Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {(activeTab === 'mens-exclusive'
                    ? ['ALL', 'S', 'M', 'L', 'XL', 'XXL']
                    : ['ALL', '26', '28', '30', '32', '34', '36']
                  ).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
                        selectedSize === s
                          ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                          : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {s === 'ALL' ? 'All Sizes' : s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {isLoading ? (
          <ProductGridSkeleton count={3} />
        ) : visibleSignatureProducts.length === 0 ? (
          <div className="py-20 text-center border border-[#111111]/10 mt-8 bg-[#ECE6DA]/50 px-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium mb-2">
              {activeTab === 'mens-exclusive'
                ? "Men's Exclusive Collection"
                : "Women's Exclusive Collection"}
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
            {visibleSignatureProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                isMember={isMember}
                membershipDiscountPercent={settings.membershipDiscountPercent}
                averageRating={productRatings?.[product.id]?.avg}
                reviewCount={productRatings?.[product.id]?.count}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={onQuickAdd}
                onViewProduct={onViewProduct}
                onOpenMembership={onNavigate ? () => onNavigate('membership') : undefined}
              />
            ))}
          </div>
        )}

        {/* Upcoming pieces notice */}
        <div className="mt-16 border border-[#111111]/12 bg-[#ECE6DA]/60 px-6 py-8 sm:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#6E5221] font-medium">
              Atelier Releases
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111111]">
              More pieces arriving soon
            </h2>
            <p className="text-sm text-[#292929]/80 max-w-xl">
              Join our private dispatches for early notice when new limited-release menswear and womenswear pieces launch.
            </p>
          </div>
          {onGoToNewsletter && (
            <button
              type="button"
              onClick={onGoToNewsletter}
              className="inline-flex items-center justify-center gap-2 bg-[#111111] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition shrink-0"
            >
              Join Newsletter <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
