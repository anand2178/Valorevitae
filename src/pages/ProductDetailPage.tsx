import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  Maximize2,
  Minus,
  Plus,
  Ruler,
  Star,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { formatDisplayDate, formatINR, MAX_ITEM_QUANTITY } from '../data/seed';
import { FitFeedback, Product, ProductReview, SiteSettings } from '../types';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  reviews: ProductReview[];
  user: User | null;
  settings: SiteSettings;
  isWishlisted: boolean;
  isMember: boolean;
  wishlist: string[];
  onBack: () => void;
  onSignIn: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onBuyNow: (product: Product, size: string, color: string, quantity: number) => void;
  onViewProduct: (product: Product) => void;
  onOpenMembership: () => void;
  onSubmitReview: (payload: {
    productId: string;
    rating: number;
    fitRating: FitFeedback;
    comment: string;
  }) => Promise<void>;
  onSubscribeRestock: (email: string) => Promise<void>;
}

export function ProductDetailPage({
  product,
  relatedProducts,
  reviews,
  user,
  settings,
  isWishlisted,
  isMember,
  wishlist,
  onBack,
  onSignIn,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenMembership,
  onSubmitReview,
  onSubscribeRestock,
}: ProductDetailPageProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenZoom, setFullscreenZoom] = useState(false);
  const [hdFailedSrcs, setHdFailedSrcs] = useState<Record<string, boolean>>({});
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] || product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Default');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>('fabric');

  // Restock notify state
  const [restockEmail, setRestockEmail] = useState(user?.email || '');
  const [restockStatus, setRestockStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [restockError, setRestockError] = useState<string | null>(null);

  // Review submission state
  const [rating, setRating] = useState(5);
  const [fitRating, setFitRating] = useState<FitFeedback>('True to Size');
  const [comment, setComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    setActiveImage(0);
    const getAvail = (size: string) =>
      product.sizeStock && typeof product.sizeStock[size] === 'number'
        ? product.sizeStock[size]
        : product.stock;
    const preferred = product.sizes[1] || product.sizes[0] || 'M';
    const initialSize =
      getAvail(preferred) > 0
        ? preferred
        : product.sizes.find((s) => getAvail(s) > 0) || preferred;
    setSelectedSize(initialSize);
    setSelectedColor(product.colors[0]?.name || 'Default');
    setQuantity(1);
    setFullscreenOpen(false);
    setFullscreenZoom(false);
    setRestockStatus('idle');
    setRestockError(null);
    setReviewError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  useEffect(() => {
    if (user?.email) {
      setRestockEmail((prev) => prev || user.email || '');
    }
  }, [user?.email]);

  const getSizeStock = (size: string) =>
    product.sizeStock && typeof product.sizeStock[size] === 'number'
      ? product.sizeStock[size]
      : product.stock;

  const selectedSizeStock = getSizeStock(selectedSize);

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    const avail = getSizeStock(size);
    setQuantity((q) => (avail > 0 ? Math.min(q, avail, MAX_ITEM_QUANTITY) : 1));
    setRestockStatus('idle');
    setRestockError(null);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = restockEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRestockError('Please enter a valid email address.');
      setRestockStatus('error');
      return;
    }
    setRestockStatus('loading');
    setRestockError(null);
    try {
      await onSubscribeRestock(cleanEmail);
      setRestockStatus('success');
    } catch (err) {
      setRestockError(err instanceof Error ? err.message : 'Unable to save alert right now.');
      setRestockStatus('error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    if (!comment.trim()) {
      setReviewError('Please add a brief fit or quality note before submitting.');
      return;
    }
    setReviewSaving(true);
    try {
      await onSubmitReview({
        productId: product.id,
        rating,
        fitRating,
        comment: comment.trim().slice(0, 600),
      });
      setComment('');
      setRating(5);
      setFitRating('True to Size');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to post review right now.');
    } finally {
      setReviewSaving(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const fitCounts: Record<FitFeedback, number> = {
    'Runs Small': reviews.filter((r) => r.fitRating === 'Runs Small').length,
    'True to Size': reviews.filter((r) => r.fitRating === 'True to Size').length,
    'Runs Large': reviews.filter((r) => r.fitRating === 'Runs Large').length,
  };
  const topFit =
    reviews.length > 0
      ? (Object.entries(fitCounts).sort((a, b) => b[1] - a[1])[0][0] as FitFeedback)
      : null;

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const activeGallery =
    activeColorObj?.images && activeColorObj.images.length > 0
      ? activeColorObj.images
      : product.images;
  const safeActiveImage = activeGallery[activeImage] ? activeImage : 0;

  const getFullScreenSrc = (url: string): string => {
    if (!url || hdFailedSrcs[url]) return url;
    const match = url.match(/^\/assets\/(?:optimized\/([A-Za-z0-9_-]+)\.webp|aistudio\/([A-Za-z0-9_-]+)\.(?:jpg|jpeg|png))$/i);
    if (match) {
      const base = match[1] || match[2];
      return `/assets/hd/${base}.webp`;
    }
    return url;
  };

  // Preload adjacent HD images while the full-screen viewer is open so switching angles is instant.
  useEffect(() => {
    if (!fullscreenOpen || activeGallery.length <= 1) return;
    const nextUrl = activeGallery[(safeActiveImage + 1) % activeGallery.length];
    const prevUrl = activeGallery[(safeActiveImage - 1 + activeGallery.length) % activeGallery.length];
    [nextUrl, prevUrl].forEach((u) => {
      const hd = getFullScreenSrc(u);
      if (hd && hd !== u) {
        const pre = new Image();
        pre.src = hd;
      }
    });
  }, [fullscreenOpen, safeActiveImage, activeGallery]);

  useEffect(() => {
    if (!fullscreenOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
        setFullscreenZoom(false);
      } else if (e.key === 'ArrowRight' && activeGallery.length > 1) {
        setActiveImage((prev) => (prev + 1) % activeGallery.length);
        setFullscreenZoom(false);
      } else if (e.key === 'ArrowLeft' && activeGallery.length > 1) {
        setActiveImage((prev) => (prev - 1 + activeGallery.length) % activeGallery.length);
        setFullscreenZoom(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreenOpen, activeGallery.length]);

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const memberPrice =
    isMember && product.membershipEligible
      ? Math.round(effectivePrice * (1 - settings.membershipDiscountPercent / 100))
      : null;
  const isLockedForNonMember = Boolean(product.memberOnly && !isMember);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <button
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#292929]/75 hover:text-[#111111] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Collection
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        {/* Left: Multi-angle Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {/* Thumbnails */}
          <div className="flex sm:flex-col gap-3 overflow-x-auto no-scrollbar sm:w-20 shrink-0">
            {activeGallery.map((img, idx) => (
              <button
                key={`${selectedColor}-${idx}-${img}`}
                onClick={() => {
                  setActiveImage(idx);
                  setFullscreenZoom(false);
                }}
                className={`relative aspect-[3/4] w-16 sm:w-full shrink-0 overflow-hidden bg-[#ECE6DA] border cursor-pointer ${
                  safeActiveImage === idx ? 'border-[#111111]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} ${selectedColor} angle ${idx + 1}`}
                  width={80}
                  height={107}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </button>
            ))}
          </div>

          {/* Main stage */}
          <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#ECE6DA] group">
            <img
              src={activeGallery[safeActiveImage] || activeGallery[0] || product.images[0]}
              alt={`${product.name} — ${selectedColor}`}
              width={720}
              height={960}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onClick={() => {
                setFullscreenZoom(false);
                setFullscreenOpen(true);
              }}
              className="h-full w-full object-cover object-top transition-transform duration-500 cursor-zoom-in group-hover:scale-[1.02]"
            />
            <button
              type="button"
              onClick={() => {
                setFullscreenZoom(false);
                setFullscreenOpen(true);
              }}
              aria-label="View photo full screen"
              className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 bg-[#111111]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#111111] cursor-pointer luxury-transition"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full Screen
            </button>
            {(product.memberOnly ||
              product.isEarlyAccess ||
              product.stock <= 0 ||
              (product.stock > 0 && product.stock <= 5)) && (
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 bg-[#111111]/95 px-3 py-1 text-xs uppercase tracking-[0.18em] text-[#D4B77E]">
                {product.memberOnly && <Crown className="h-3.5 w-3.5 shrink-0" />}
                {product.stock <= 0
                  ? 'Out of stock'
                  : product.memberOnly
                  ? 'Members only'
                  : product.isEarlyAccess
                  ? 'Early Access'
                  : `Only ${product.stock} left`}
              </span>
            )}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A5E2C]">
              {product.category === 'women' ? "Women's Collection" : "Men's Collection"} · {product.subcategory}
            </p>
            <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              {memberPrice !== null ? (
                <>
                  <span className="text-2xl font-medium text-[#111111]">
                    {formatINR(memberPrice)}
                  </span>
                  <span className="text-base text-[#292929]/75 line-through">
                    {formatINR(effectivePrice)}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#7A5E2C]">
                    Privilege Price (−{settings.membershipDiscountPercent}%)
                  </span>
                </>
              ) : (
                <>
                  <span className="text-2xl font-medium text-[#111111]">
                    {formatINR(effectivePrice)}
                  </span>
                  {product.discountPrice && product.discountPrice < product.price && (
                    <span className="text-base text-[#292929]/75 line-through">
                      {formatINR(product.price)}
                    </span>
                  )}
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-[#292929]/75">Inclusive of all taxes.</p>

            {!isMember && product.membershipEligible && (
              <button
                onClick={onOpenMembership}
                className="mt-3 inline-flex items-center gap-2 text-xs text-[#7A5E2C] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>
                  Privilege Members pay{' '}
                  <strong>
                    {formatINR(
                      Math.round(effectivePrice * (1 - settings.membershipDiscountPercent / 100))
                    )}
                  </strong>{' '}
                  + Free Delivery
                </span>
              </button>
            )}
          </div>

          <p className="text-sm text-[#292929]/80 leading-relaxed">{product.description}</p>

          {/* Colors */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70 mb-2">
              Color: <span className="text-[#111111] font-medium">{selectedColor}</span>
            </p>
            <div className="flex items-center gap-2.5">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setSelectedColor(c.name);
                    setActiveImage(0);
                    setFullscreenZoom(false);
                  }}
                  aria-label={`Select color ${c.name}`}
                  className={`h-8 w-8 rounded-full border p-0.5 cursor-pointer ${
                    selectedColor === c.name ? 'border-[#111111]' : 'border-transparent'
                  }`}
                >
                  <span
                    className="block h-full w-full rounded-full border border-[#111111]/20"
                    style={{ backgroundColor: c.hex }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70">
                Select Size
              </p>
              <button
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs underline text-[#111111] hover:text-[#7A5E2C] cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5" />
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => {
                const avail = getSizeStock(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleSizeSelect(size)}
                    className={`border py-2.5 text-xs font-medium cursor-pointer luxury-transition ${
                      selectedSize === size
                        ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                        : avail <= 0
                        ? 'border-[#111111]/15 text-[#292929]/75 line-through hover:border-[#111111]/50'
                        : 'border-[#111111]/25 text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Per-Size Stock */}
          <div className="flex items-center justify-between">
            <div className="flex items-center border border-[#111111]/25">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 hover:bg-[#111111]/5 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    selectedSizeStock > 0
                      ? Math.min(Math.min(selectedSizeStock, MAX_ITEM_QUANTITY), q + 1)
                      : 1
                  )
                }
                aria-label="Increase quantity"
                className="p-2.5 hover:bg-[#111111]/5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <span
              className={`text-xs tabular-nums ${
                selectedSizeStock <= 0
                  ? 'text-red-700 font-medium'
                  : selectedSizeStock <= 5
                  ? 'text-[#7A5E2C] font-medium'
                  : 'text-[#292929]/70'
              }`}
            >
              {selectedSizeStock <= 0
                ? 'Out of stock'
                : selectedSizeStock <= 5
                ? `Only ${selectedSizeStock} left`
                : 'In Stock'}
            </span>
          </div>

          {/* Primary CTAs, Member Gate, or Restock Alert */}
          <div className="space-y-3 pt-1">
            {isLockedForNonMember ? (
              <div className="border border-[#C5A46D]/60 bg-[#111111] p-5 text-[#F6F2EA] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#D4B77E] font-medium">
                    <Crown className="h-4 w-4 shrink-0" />
                    Members only
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="flex h-9 w-9 items-center justify-center border border-[#F6F2EA]/25 hover:border-[#D4B77E] cursor-pointer luxury-transition"
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`}
                    />
                  </button>
                </div>
                <p className="text-sm text-[#F6F2EA]/80 leading-relaxed">
                  This limited piece is reserved exclusively for active VALOREVITAE Privilege Club members.
                </p>
                <button
                  type="button"
                  onClick={onOpenMembership}
                  className="w-full bg-[#C5A46D] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Join to unlock
                </button>
              </div>
            ) : selectedSizeStock > 0 ? (
              <>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                    className="flex-1 bg-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="flex w-12 items-center justify-center border border-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
                  className="w-full border border-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] hover:border-[#C5A46D] cursor-pointer luxury-transition"
                >
                  Buy Now
                </button>
              </>
            ) : (
              <div className="border border-[#111111]/20 bg-[#ECE6DA]/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#111111] font-medium">
                    <Bell className="h-3.5 w-3.5 text-[#7A5E2C]" />
                    Notify Me When Size {selectedSize} Restocks
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="p-1.5 border border-[#111111]/25 hover:border-[#111111] cursor-pointer"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`}
                    />
                  </button>
                </div>
                {restockStatus === 'success' ? (
                  <p className="text-xs text-[#292929]">
                    We will notify you by email when size {selectedSize} returns.
                  </p>
                ) : (
                  <form onSubmit={handleRestockSubmit} className="flex gap-2">
                    <input
                      type="email"
                      required
                      aria-label="Email address for restock alert"
                      value={restockEmail}
                      onChange={(e) => setRestockEmail(e.target.value)}
                      placeholder="Your email address"
                      className="flex-1 border border-[#111111]/25 bg-[#F6F2EA] px-3 py-2 text-xs focus:outline-none focus:border-[#111111]"
                    />
                    <button
                      type="submit"
                      disabled={restockStatus === 'loading'}
                      className="bg-[#111111] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {restockStatus === 'loading' ? 'Saving...' : 'Notify Me'}
                    </button>
                  </form>
                )}
                {restockStatus === 'error' && (
                  <p className="text-xs text-red-700">
                    {restockError || 'Unable to save alert right now.'}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Delivery Info */}
          <div className="flex items-start gap-3 border-t border-[#111111]/12 pt-5 text-xs text-[#292929]/80">
            <Truck className="h-4 w-4 text-[#7A5E2C] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#111111]">Estimated Delivery: 4–6 Business Days</p>
              <p className="mt-0.5">
                {isMember
                  ? 'Free delivery active with your VALOREVITAE Privilege Membership.'
                  : `Free delivery on orders above ${formatINR(settings.freeShippingThreshold)} or with Privilege Membership.`}
              </p>
            </div>
          </div>

          {/* Accordions */}
          <div className="divide-y divide-[#111111]/12 border-t border-b border-[#111111]/12">
            {[
              { id: 'fabric', label: 'Fabric & Composition', content: product.fabric },
              { id: 'fit', label: 'Fit & Silhouette', content: product.fit },
              { id: 'care', label: 'Care Instructions', content: product.care },
            ].map((section) => (
              <div key={section.id}>
                <button
                  onClick={() =>
                    setOpenAccordion(openAccordion === section.id ? '' : section.id)
                  }
                  className="flex w-full items-center justify-between py-4 text-left text-xs uppercase tracking-[0.16em] text-[#111111] cursor-pointer"
                >
                  <span>{section.label}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      openAccordion === section.id ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAccordion === section.id && (
                  <p className="pb-4 text-sm text-[#292929]/75 leading-relaxed">
                    {section.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Client Reviews & Fit Notes */}
      <section className="mt-20 border-t border-[#111111]/12 pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          {/* Summary + Submission Form */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A5E2C]">
                Client Perspective
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-medium">
                Reviews &amp; Fit Notes
              </h2>
            </div>

            <div className="border border-[#111111]/15 bg-[#ECE6DA]/55 p-6 space-y-4">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#111111]/10 pb-4">
                <div>
                  <p className="font-editorial text-4xl tabular-nums">
                    {avgRating ? `${avgRating} / 5` : 'New Release'}
                  </p>
                  <p className="text-xs text-[#292929]/70 mt-1">
                    {reviews.length === 0
                      ? 'Be the first client to share fit feedback.'
                      : `Based on ${reviews.length} client ${
                          reviews.length === 1 ? 'review' : 'reviews'
                        }`}
                  </p>
                </div>
                {topFit && (
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#7A5E2C]">
                      Fit Consensus
                    </p>
                    <p className="text-sm font-medium mt-0.5">{topFit}</p>
                  </div>
                )}
              </div>

              {reviews.length > 0 && (
                <div className="space-y-2 text-xs">
                  {(['Runs Small', 'True to Size', 'Runs Large'] as FitFeedback[]).map((fit) => {
                    const pct = Math.round((fitCounts[fit] / reviews.length) * 100);
                    return (
                      <div key={fit} className="space-y-1">
                        <div className="flex justify-between text-[#292929]/80">
                          <span>{fit}</span>
                          <span className="tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-1 bg-[#111111]/10 overflow-hidden">
                          <div
                            className="h-full bg-[#A6844B]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {user ? (
              <form
                onSubmit={handleReviewSubmit}
                className="border border-[#111111]/15 bg-white/60 p-6 space-y-4"
              >
                <p className="text-xs uppercase tracking-[0.16em] font-medium">
                  Share Your Fit &amp; Experience
                </p>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-[#292929]/70 mb-1.5">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= rating
                              ? 'fill-[#C5A46D] text-[#C5A46D]'
                              : 'text-[#111111]/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-[#292929]/70 mb-1.5">
                    How Did It Fit?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Runs Small', 'True to Size', 'Runs Large'] as FitFeedback[]).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => setFitRating(fit)}
                        className={`border py-2 text-[11px] cursor-pointer luxury-transition ${
                          fitRating === fit
                            ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                            : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
                        }`}
                      >
                        {fit}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vv-review-comment"
                    className="block text-[10px] uppercase tracking-[0.16em] text-[#292929]/70 mb-1.5"
                  >
                    Your Review
                  </label>
                  <textarea
                    id="vv-review-comment"
                    required
                    rows={3}
                    maxLength={600}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Comment on fabric drape, collar finish, or sizing..."
                    className="w-full border border-[#111111]/25 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#111111]"
                  />
                </div>

                {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}

                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="w-full bg-[#111111] py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
                >
                  {reviewSaving ? 'Publishing...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="border border-[#111111]/15 bg-white/50 p-6 space-y-3">
                <p className="text-sm text-[#292929]/80">
                  Sign in to leave a verified fit note or client review for this piece.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="border border-[#111111] px-6 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Sign In to Review
                </button>
              </div>
            )}
          </div>

          {/* Review Feed */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-[#111111]/12 bg-white/40 p-8 text-center">
                <p className="font-editorial text-2xl">No client reviews yet</p>
                <p className="mt-2 text-xs text-[#292929]/70">
                  Your fit observations help fellow VALOREVITAE clients choose their ideal size.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-[#111111]/12 bg-white/60 p-6 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-sm">{rev.authorName}</span>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#7A5E2C]">
                        Fit: {rev.fitRating}
                      </span>
                    </div>
                    <span className="text-xs text-[#292929]/75">
                      {formatDisplayDate(rev.createdAt)}
                    </span>
                  </div>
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
                  <p className="text-sm text-[#292929]/85 leading-relaxed">{rev.comment}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 border-t border-[#111111]/12 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A5E2C]">
            Complementary Pieces
          </p>
          <h2 className="mt-1 font-editorial text-3xl font-medium mb-8">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.slice(0, 3).map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                isWishlisted={wishlist.includes(rel.id)}
                isMember={isMember}
                membershipDiscountPercent={settings.membershipDiscountPercent}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={(p, s, c) => onAddToCart(p, s, c || p.colors[0]?.name || 'Default', 1)}
                onViewProduct={onViewProduct}
                onOpenMembership={onOpenMembership}
              />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        initialTab={product.category}
        onClose={() => setSizeGuideOpen(false)}
      />

      {/* Full-Screen High-Resolution Image Lightbox */}
      {fullscreenOpen && (() => {
        const currentUrl = activeGallery[safeActiveImage] || activeGallery[0] || product.images[0];
        const fullSrc = getFullScreenSrc(currentUrl);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} full-screen photo viewer`}
            className="fixed inset-0 z-50 flex flex-col bg-black/95 text-[#F6F2EA] backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setFullscreenOpen(false);
                setFullscreenZoom(false);
              }
            }}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 border-b border-white/10">
              <div className="min-w-0">
                <p className="truncate font-editorial text-lg sm:text-xl text-[#F6F2EA]">
                  {product.name}
                </p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#C5A46D] tabular-nums">
                  {selectedColor} · {safeActiveImage + 1} / {activeGallery.length}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setFullscreenZoom((z) => !z)}
                  aria-label={fullscreenZoom ? 'Zoom out' : 'Zoom in'}
                  className="inline-flex items-center gap-1.5 border border-white/25 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  {fullscreenZoom ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                  <span className="hidden sm:inline">{fullscreenZoom ? '1×' : '2×'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFullscreenOpen(false);
                    setFullscreenZoom(false);
                  }}
                  aria-label="Close full-screen photo"
                  className="inline-flex items-center justify-center border border-white/25 p-2 text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Center Image Stage */}
            <div
              className={`relative flex-1 overflow-auto p-3 sm:p-6 ${
                fullscreenZoom ? 'block' : 'flex items-center justify-center'
              }`}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setFullscreenOpen(false);
                  setFullscreenZoom(false);
                }
              }}
            >
              {activeGallery.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveImage((prev) => (prev - 1 + activeGallery.length) % activeGallery.length);
                    setFullscreenZoom(false);
                  }}
                  aria-label="Previous photo"
                  className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 border border-white/25 bg-black/60 p-2.5 text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={fullSrc}
                alt={`${product.name} — ${selectedColor} photo ${safeActiveImage + 1}`}
                decoding="sync"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (fullSrc !== currentUrl && !hdFailedSrcs[currentUrl]) {
                    setHdFailedSrcs((prev) => ({ ...prev, [currentUrl]: true }));
                  }
                }}
                onClick={() => setFullscreenZoom((z) => !z)}
                className={`select-none mx-auto ${
                  fullscreenZoom
                    ? 'block max-h-none max-w-none w-[190vw] sm:w-[1792px] h-auto cursor-zoom-out'
                    : 'max-h-full max-w-full object-contain cursor-zoom-in'
                }`}
              />

              {activeGallery.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveImage((prev) => (prev + 1) % activeGallery.length);
                    setFullscreenZoom(false);
                  }}
                  aria-label="Next photo"
                  className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 border border-white/25 bg-black/60 p-2.5 text-[#F6F2EA] hover:border-[#C5A46D] hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {activeGallery.length > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto px-4 py-3 border-t border-white/10">
                {activeGallery.map((img, idx) => (
                  <button
                    key={`fs-${selectedColor}-${idx}-${img}`}
                    type="button"
                    onClick={() => {
                      setActiveImage(idx);
                      setFullscreenZoom(false);
                    }}
                    aria-label={`View photo ${idx + 1}`}
                    className={`h-14 w-11 shrink-0 overflow-hidden border cursor-pointer luxury-transition ${
                      safeActiveImage === idx
                        ? 'border-[#C5A46D] opacity-100'
                        : 'border-white/20 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} ${selectedColor} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
