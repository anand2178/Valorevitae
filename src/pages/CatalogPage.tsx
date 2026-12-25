import { useMemo, useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { MEN_CATEGORIES } from '../data/seed';
import { Product, SiteSettings } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/ProductGridSkeleton';

interface CatalogPageProps {
  title: string;
  subtitle: string;
  categoryFilter?: 'all' | 'men' | 'new' | 'signature';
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
  onOpenMembership?: () => void;
  onGoToNewsletter?: () => void;
}

export function CatalogPage({
  title,
  subtitle,
  categoryFilter = 'all',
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
  onOpenMembership,
  onGoToNewsletter,
}: CatalogPageProps) {
  const [selectedSize, setSelectedSize] = useState<string>('ALL');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [showFilters, setShowFilters] = useState(false);

  const baseCount = useMemo(() => {
    let list = [...products];
    if (categoryFilter === 'men') {
      list = list.filter(
        (p) =>
          p.category === 'men' &&
          !p.subcategory.toLowerCase().includes('signature') &&
          p.id !== 'vv-imperial-tusker-signature-shirt'
      );
    }
    if (categoryFilter === 'new') list = list.filter((p) => p.isNewArrival);
    if (categoryFilter === 'signature') {
      list = list.filter((p) => p.subcategory === 'Signature Collection');
    }
    return list.length;
  }, [products, categoryFilter]);

  const filtered = useMemo(() => {
    let list = [...products];

    if (categoryFilter === 'men') {
      list = list.filter(
        (p) =>
          p.category === 'men' &&
          !p.subcategory.toLowerCase().includes('signature') &&
          p.id !== 'vv-imperial-tusker-signature-shirt'
      );
    }
    if (categoryFilter === 'new') list = list.filter((p) => p.isNewArrival);
    if (categoryFilter === 'signature') {
      list = list.filter((p) => p.subcategory === 'Signature Collection');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    if (selectedSize !== 'ALL') {
      list = list.filter((p) => p.sizes.includes(selectedSize));
    }

    if (selectedSubcategory !== 'ALL') {
      list = list.filter((p) => p.subcategory === selectedSubcategory);
    }

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    return list;
  }, [products, categoryFilter, searchQuery, selectedSize, selectedSubcategory, sortBy]);

  const subcategories = useMemo(() => {
    const base = Array.from(new Set([...MEN_CATEGORIES, ...products.map((p) => p.subcategory)]));
    return categoryFilter === 'men'
      ? base.filter((sub) => !sub.toLowerCase().includes('signature'))
      : base;
  }, [products, categoryFilter]);

  const showToolbar = baseCount >= 4;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 min-h-[65vh]">
      {/* Page header */}
      <div className="border-b border-[#111111]/12 pb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          VALOREVITAE Collection
        </p>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium text-[#111111]">
          {title}
        </h1>
        <p className="mt-3 text-sm text-[#292929]/80 max-w-2xl">{subtitle}</p>
        {searchQuery && (
          <div className="mt-4 flex items-center gap-3 text-xs">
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

      {/* Filter & Sort toolbar (shown only when collection has 4 or more pieces) */}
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
                {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            <select
              aria-label="Sort products"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#111111]/10">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/70 mb-2.5">
                  Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {['ALL', 'S', 'M', 'L', 'XL', 'XXL', '26', '28', '30', '32', '34', '36'].map((s) => (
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
              {categoryFilter !== 'signature' && (
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#292929]/70 mb-2.5">
                    Category
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedSubcategory('ALL')}
                      className={`border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
                        selectedSubcategory === 'ALL'
                          ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                          : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      All
                    </button>
                    {subcategories.slice(0, 8).map((sub) => (
                      <button
                        key={sub}
                        onClick={() => setSelectedSubcategory(sub)}
                        className={`border px-3 py-1.5 text-xs cursor-pointer luxury-transition ${
                          selectedSubcategory === sub
                            ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                            : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#111111]'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Results grid */}
      {isLoading ? (
        <ProductGridSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center border border-[#111111]/10 mt-8 bg-[#ECE6DA]/50 px-6">
          <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium mb-2">
            Catalog Notice
          </p>
          <h2 className="font-editorial text-3xl font-medium">
            No pieces match your current selection
          </h2>
          <p className="mt-3 text-sm text-[#292929]/75 max-w-md mx-auto">
            Adjust your filters or clear your search query to explore the full VALOREVITAE collection.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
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
              onOpenMembership={onOpenMembership}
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
            Join our private dispatches for early notice when new menswear and womenswear drops go live.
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
  );
}
