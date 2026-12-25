import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  Share2,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatDisplayDate, formatINR, MAX_ITEM_QUANTITY } from '../data/seed';
import { compressReviewPhoto, estimateDeliveryByPin } from '../lib/commerce';
import { getCompactImageUrl, getResponsiveSrcSet } from '../lib/imageSrcSet';
import { FitFeedback, Product, ProductReview, SiteSettings } from '../types';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductCard } from '../components/ProductCard';

interface RestockSubmitPayload {
  productId: string;
  productName: string;
  size: string;
  color: string;
  email?: string;
  whatsappNumber?: string;
  consent: boolean;
}

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  reviews: ProductReview[];
  productRatings?: Record<string, { avg: number; count: number }>;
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
    photos?: string[];
  }) => Promise<void>;
  onSubscribeRestock: (payload: RestockSubmitPayload) => Promise<void>;
}

export function ProductDetailPage({
  product,
  relatedProducts,
  reviews,
  productRatings,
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
  const [mainImgLoaded, setMainImgLoaded] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenZoom, setFullscreenZoom] = useState(false);
  const [reviewLightboxUrl, setReviewLightboxUrl] = useState<string | null>(null);
  const [hdFailedSrcs, setHdFailedSrcs] = useState<Record<string, boolean>>({});
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] || product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Default');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>('fit');
  const [linkCopied, setLinkCopied] = useState(false);

  // PIN code estimator state
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinEstimate, setPinEstimate] = useState<ReturnType<typeof estimateDeliveryByPin> | null>(
    null
  );

  // Restock notify state (email OR WhatsApp + consent)
  const [restockEmail, setRestockEmail] = useState(
    user && !user.isAnonymous ? user.email || '' : ''
  );
  const [restockWa, setRestockWa] = useState('');
  const [restockConsent, setRestockConsent] = useState(false);
  const [restockStatus, setRestockStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [restockError, setRestockError] = useState<string | null>(null);

  // Review submission state
  const [rating, setRating] = useState(5);
  const [fitRating, setFitRating] = useState<FitFeedback>('True to Size');
  const [comment, setComment] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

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
    setReviewLightboxUrl(null);
    setOpenAccordion('fit');
    setPinInput('');
    setPinError(null);
    setPinEstimate(null);
    setRestockWa('');
    setRestockConsent(false);
    setRestockStatus('idle');
    setRestockError(null);
    setReviewError(null);
    setReviewSuccess(false);
    setReviewPhotos([]);
    setLinkCopied(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  useEffect(() => {
    if (user && !user.isAnonymous && user.email) {
      setRestockEmail((prev) => prev || user.email || '');
    }
  }, [user]);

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

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.replace(/\D/g, '');
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      setPinEstimate(null);
      return;
    }
    setPinError(null);
    setPinEstimate(
      estimateDeliveryByPin(clean, settings.pinDeliveryTable, settings.deliveryDaysRange)
    );
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = restockEmail.trim();
    const cleanWaDigits = restockWa.replace(/\D/g, '');

    if (!cleanEmail && !cleanWaDigits) {
      setRestockError('Please enter your email address or 10-digit WhatsApp number.');
      setRestockStatus('error');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRestockError('Please enter a valid email address.');
      setRestockStatus('error');
      return;
    }
    if (cleanWaDigits && !/^[6-9]\d{9}$/.test(cleanWaDigits)) {
      setRestockError('Please enter a valid 10-digit Indian WhatsApp number (starting with 6–9).');
      setRestockStatus('error');
      return;
    }
    if (!restockConsent) {
      setRestockError('Please tick the consent box so we can send you a restock alert.');
      setRestockStatus('error');
      return;
    }

    setRestockStatus('loading');
    setRestockError(null);
    try {
      await onSubscribeRestock({
        productId: product.id,
        productName: product.name,
        size: selectedSize,
        color: selectedColor,
        email: cleanEmail || undefined,
        whatsappNumber: cleanWaDigits || undefined,
        consent: true,
      });
      setRestockStatus('success');
    } catch (err) {
      setRestockError(err instanceof Error ? err.message : 'Unable to save alert right now.');
      setRestockStatus('error');
    }
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setReviewError(null);
    const slotsLeft = 3 - reviewPhotos.length;
    if (slotsLeft <= 0) {
      setReviewError('You can attach up to 3 photos per review.');
      e.target.value = '';
      return;
    }
    setPhotoUploading(true);
    try {
      const compressed: string[] = [];
      for (const file of files.slice(0, slotsLeft)) {
        const url = await compressReviewPhoto(file);
        compressed.push(url);
      }
      setReviewPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(false);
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
        photos: reviewPhotos.length > 0 ? reviewPhotos : undefined,
      });
      setComment('');
      setRating(5);
      setFitRating('True to Size');
      setReviewPhotos([]);
      setReviewSuccess(true);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to submit review right now.');
    } finally {
      setReviewSaving(false);
    }
  };

  const approvedReviews = reviews.filter((r) => (r.status || 'approved') === 'approved');
  const avgRating =
    approvedReviews.length > 0
      ? (approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length).toFixed(1)
      : null;

  const fitCounts: Record<FitFeedback, number> = {
    'Runs Small': approvedReviews.filter((r) => r.fitRating === 'Runs Small').length,
    'True to Size': approvedReviews.filter((r) => r.fitRating === 'True to Size').length,
    'Runs Large': approvedReviews.filter((r) => r.fitRating === 'Runs Large').length,
  };
  const topFit =
    approvedReviews.length > 0
      ? (Object.entries(fitCounts).sort((a, b) => b[1] - a[1])[0][0] as FitFeedback)
      : null;

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const baseGallery =
    activeColorObj?.images && activeColorObj.images.length > 0
      ? activeColorObj.images
      : product.images;
  const activeGallery =
    product.detailImages && product.detailImages.length > 0
      ? Array.from(new Set([...baseGallery, ...product.detailImages]))
      : baseGallery;
  const safeActiveImage = activeGallery[activeImage] ? activeImage : 0;
  const activeMainImgUrl =
    activeGallery[safeActiveImage] || activeGallery[0] || product.images[0];

  useEffect(() => {
    setMainImgLoaded(false);
  }, [product.id, selectedColor, activeMainImgUrl]);

  const getFullScreenSrc = (url: string): string => {
    if (!url || hdFailedSrcs[url]) return url;
    const match = url.match(
      /^\/assets\/(?:optimized\/([A-Za-z0-9_-]+)\.webp|aistudio\/([A-Za-z0-9_-]+)\.(?:jpg|jpeg|png))$/i
    );
    if (match) {
      const base = match[1] || match[2];
      return `/assets/hd/${base}.webp`;
    }
    return url;
  };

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
    if (!fullscreenOpen && !reviewLightboxUrl) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
        setFullscreenZoom(false);
        setReviewLightboxUrl(null);
      } else if (fullscreenOpen && e.key === 'ArrowRight' && activeGallery.length > 1) {
        setActiveImage((prev) => (prev + 1) % activeGallery.length);
        setFullscreenZoom(false);
      } else if (fullscreenOpen && e.key === 'ArrowLeft' && activeGallery.length > 1) {
        setActiveImage((prev) => (prev - 1 + activeGallery.length) % activeGallery.length);
        setFullscreenZoom(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreenOpen, reviewLightboxUrl, activeGallery.length]);

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const memberPrice =
    isMember && product.membershipEligible
      ? Math.round(effectivePrice * (1 - settings.membershipDiscountPercent / 100))
      : null;
  const isLockedForNonMember = Boolean(product.memberOnly && !isMember);

  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');
  const productUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/products/${product.slug}`
      : `https://valorevitae.vercel.app/products/${product.slug}`;
  const whatsappHelpUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        `Hi VALOREVITAE, I'd like help with ${product.name} (size ${selectedSize}). Link: ${productUrl}`
      )}`
    : '';

  const handleCopyProductLink = async () => {
    try {
      await navigator.clipboard.writeText(productUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const isRealUser = Boolean(user && !user.isAnonymous);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 pb-28 md:pb-12 lg:px-8">
      <button
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#292929]/75 hover:text-[#111111] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Collection
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        {/* Left: Multi-angle Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col-reverse sm:flex-row gap-4">
            {/* Thumbnails */}
            <div className="flex sm:flex-col gap-3 overflow-x-auto no-scrollbar sm:w-20 shrink-0">
              {activeGallery.map((img, idx) => (
                <button
                  key={`${selectedColor}-${idx}-${img}`}
                  onClick={() => {
                    setActiveImage(idx);
                    setFullscreenZoom(false);
                  }}
                  aria-label={`View angle ${idx + 1}`}
                  className={`relative aspect-[3/4] w-16 sm:w-full shrink-0 overflow-hidden bg-[#111111] border cursor-pointer ${
                    safeActiveImage === idx
                      ? 'border-[#111111]/30'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={getCompactImageUrl(img)}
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
            <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#111111] group">
              {!mainImgLoaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#ECE6DA] animate-pulse"
                />
              )}
              <img
                src={activeMainImgUrl}
                srcSet={getResponsiveSrcSet(activeMainImgUrl)}
                sizes="(max-width: 1023px) 100vw, 55vw"
                alt={`${product.name} — ${selectedColor}`}
                width={880}
                height={1173}
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onLoad={() => setMainImgLoaded(true)}
                onError={() => setMainImgLoaded(true)}
                onClick={() => {
                  setFullscreenZoom(false);
                  setFullscreenOpen(true);
                }}
                className={`h-full w-full object-cover object-top transition-all duration-500 cursor-zoom-in group-hover:scale-[1.02] ${
                  mainImgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  setFullscreenZoom(false);
                  setFullscreenOpen(true);
                }}
                aria-label="View photo full screen"
                className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 bg-[#111111]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Full Screen
              </button>
              {(() => {
                const totalRealStock =
                  product.sizeStock && typeof product.sizeStock === 'object'
                    ? product.sizes.reduce((sum, sz) => sum + Math.max(0, getSizeStock(sz)), 0)
                    : Math.max(0, product.stock);
                if (
                  !product.memberOnly &&
                  !product.isEarlyAccess &&
                  totalRealStock > 5
                ) {
                  return null;
                }
                return (
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 bg-[#111111]/95 px-3 py-1 text-xs uppercase tracking-[0.18em] text-[#D4B77E]">
                    {product.memberOnly && totalRealStock > 0 && <Crown className="h-3.5 w-3.5 shrink-0" />}
                    {totalRealStock <= 0
                      ? 'Out of stock'
                      : product.memberOnly
                      ? 'Members Only'
                      : product.isEarlyAccess
                      ? 'Early Access'
                      : `Only ${totalRealStock} left`}
                  </span>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221]">
                {product.category === 'women' ? "Women's Exclusive Collection" : "Men's Exclusive Collection"} ·{' '}
                {product.subcategory}
              </p>
              <button
                type="button"
                onClick={handleCopyProductLink}
                aria-label="Copy product link"
                className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#292929]/75 hover:text-[#111111] cursor-pointer luxury-transition shrink-0"
              >
                {linkCopied ? <Check className="h-3.5 w-3.5 text-[#6E5221]" /> : <Share2 className="h-3.5 w-3.5" />}
                <span>{linkCopied ? 'Copied' : 'Share'}</span>
              </button>
            </div>
            <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium leading-tight">
              {product.name}
            </h1>

            {avgRating && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-[#292929]/80 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#C5A46D] text-[#6E5221]" />
                <span className="font-semibold text-[#111111]">{avgRating}</span>
                <span>
                  ({approvedReviews.length}{' '}
                  {approvedReviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              {memberPrice !== null ? (
                <>
                  <span className="text-2xl font-medium text-[#111111]">
                    {formatINR(memberPrice)}
                  </span>
                  <span className="text-base text-[#292929]/75 line-through">
                    {formatINR(effectivePrice)}
                  </span>
                  <span className="text-xs uppercase tracking-[0.16em] text-[#6E5221]">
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
                className="mt-3 inline-flex items-center gap-2 text-xs text-[#6E5221] hover:text-[#111111] cursor-pointer luxury-transition"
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

          {product.modelHeight && product.modelSize && (
            <p className="text-xs text-[#292929]/80 flex items-center gap-1.5 bg-[#ECE6DA]/60 border border-[#111111]/10 px-3 py-2">
              <Ruler className="h-3.5 w-3.5 text-[#6E5221] shrink-0" />
              <span>
                Model is <strong>{product.modelHeight}</strong> and wears size{' '}
                <strong>{product.modelSize}</strong>.
              </span>
            </p>
          )}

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
                    selectedColor === c.name ? 'border-[#111111]/30' : 'border-transparent'
                  }`}
                >
                  <span
                    className="block h-full w-full rounded-full border border-[#111111]/15"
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
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs underline text-[#111111] hover:text-[#6E5221] cursor-pointer"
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
                        : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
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
            <div
              className={`flex items-center border border-[#111111]/20 ${
                selectedSizeStock <= 0 ? 'opacity-45 pointer-events-none' : ''
              }`}
              aria-disabled={selectedSizeStock <= 0}
            >
              <button
                type="button"
                disabled={quantity <= 1 || selectedSizeStock <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 hover:bg-[#111111]/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                disabled={
                  selectedSizeStock <= 0 ||
                  quantity >= Math.min(selectedSizeStock, MAX_ITEM_QUANTITY)
                }
                onClick={() =>
                  setQuantity((q) =>
                    selectedSizeStock > 0
                      ? Math.min(Math.min(selectedSizeStock, MAX_ITEM_QUANTITY), q + 1)
                      : 1
                  )
                }
                aria-label="Increase quantity"
                className="p-2.5 hover:bg-[#111111]/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <span
              className={`text-xs tabular-nums ${
                selectedSizeStock <= 0
                  ? 'text-red-700 font-medium'
                  : selectedSizeStock <= 5
                  ? 'text-[#6E5221] font-medium'
                  : 'text-[#292929]/70'
              }`}
            >
              {selectedSizeStock <= 0
                ? 'Out of stock'
                : selectedSizeStock <= 5
                ? `Only ${selectedSizeStock} left`
                : 'In stock'}
            </span>
          </div>

          {/* Primary CTAs, Member Gate, or Restock Alert */}
          <div className="space-y-3 pt-1">
            {isLockedForNonMember ? (
              <div className="border border-[#C5A46D]/60 bg-[#111111] p-5 text-[#F6F2EA] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6E5221] font-medium">
                    <Crown className="h-4 w-4 shrink-0" />
                    Members Only
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="flex h-9 w-9 items-center justify-center border border-[#111111]/20 hover:border-[#C5A46D] cursor-pointer luxury-transition"
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-[#C5A46D] text-[#6E5221]' : ''}`}
                    />
                  </button>
                </div>
                <p className="text-sm text-[#111111]/80 leading-relaxed">
                  This limited piece is reserved exclusively for active VALOREVITAE Privilege Club members.
                </p>
                <button
                  type="button"
                  onClick={onOpenMembership}
                  className="w-full bg-[#C5A46D] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  Join to Unlock
                </button>
              </div>
            ) : selectedSizeStock > 0 ? (
              <>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onAddToCart(
                        product,
                        selectedSize,
                        selectedColor,
                        Math.min(quantity, selectedSizeStock, MAX_ITEM_QUANTITY)
                      )
                    }
                    className="flex-1 bg-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] cursor-pointer luxury-transition"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="flex w-12 items-center justify-center border border-[#111111]/30 hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-[#C5A46D] text-[#6E5221]' : ''}`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onBuyNow(
                      product,
                      selectedSize,
                      selectedColor,
                      Math.min(quantity, selectedSizeStock, MAX_ITEM_QUANTITY)
                    )
                  }
                  className="w-full border border-[#111111]/30 py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] hover:border-[#C5A46D] cursor-pointer luxury-transition"
                >
                  Buy Now
                </button>
              </>
            ) : (
              <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#111111] font-medium">
                    <Bell className="h-3.5 w-3.5 text-[#6E5221]" />
                    Notify Me When Size {selectedSize} Restocks
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="p-1.5 border border-[#111111]/20 hover:border-[#111111] cursor-pointer"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-[#C5A46D] text-[#6E5221]' : ''}`}
                    />
                  </button>
                </div>
                {restockStatus === 'success' ? (
                  <p className="text-xs text-[#292929]">
                    We will notify you when size {selectedSize} returns in stock.
                  </p>
                ) : (
                  <form onSubmit={handleRestockSubmit} className="space-y-2.5">
                    <input
                      type="email"
                      aria-label="Email address for restock alert"
                      value={restockEmail}
                      onChange={(e) => setRestockEmail(e.target.value)}
                      placeholder="Email address (or leave blank if using WhatsApp)"
                      className="w-full box-border border border-[#111111]/20 bg-[#F6F2EA] px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      aria-label="WhatsApp number for restock alert"
                      value={restockWa}
                      onChange={(e) => setRestockWa(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit WhatsApp number (optional)"
                      className="w-full box-border border border-[#111111]/20 bg-[#F6F2EA] px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                    />
                    <label className="flex items-start gap-2 text-[11px] text-[#292929]/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={restockConsent}
                        onChange={(e) => setRestockConsent(e.target.checked)}
                        className="mt-0.5 accent-[#111111]"
                      />
                      <span>
                        I agree to receive a one-time restock alert for this item.
                      </span>
                    </label>
                    <button
                      type="submit"
                      disabled={restockStatus === 'loading'}
                      className="w-full bg-white px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] text-[#111111] hover:bg-[#C5A46D] cursor-pointer disabled:opacity-60"
                    >
                      {restockStatus === 'loading' ? 'Saving...' : 'Notify Me'}
                    </button>
                  </form>
                )}
                {restockStatus === 'error' && (
                  <p className="text-xs text-red-700" role="alert">
                    {restockError || 'Unable to save alert right now.'}
                  </p>
                )}
              </div>
            )}

            {/* Promise Strip */}
            <div className="grid grid-cols-3 gap-2 border-t border-b border-[#111111]/12 py-3.5 text-center">
              <div className="flex flex-col items-center gap-1 px-1">
                <RefreshCw className="h-4 w-4 text-[#6E5221]" />
                <span className="text-[11px] leading-tight text-[#292929]/85">
                  {settings.exchangeDays}-day exchange
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 px-1 border-x border-[#111111]/10">
                <Banknote className="h-4 w-4 text-[#6E5221]" />
                <span className="text-[11px] leading-tight text-[#292929]/85">
                  {settings.codEnabled ? 'Cash on delivery available' : 'Secure prepaid orders'}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 px-1">
                <Truck className="h-4 w-4 text-[#6E5221]" />
                <span className="text-[11px] leading-tight text-[#292929]/85">
                  Delivered in {settings.deliveryDaysRange} days
                </span>
              </div>
            </div>

            {/* Ask on WhatsApp */}
            {whatsappHelpUrl && (
              <a
                href={whatsappHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 border border-[#111111]/20 bg-[#ECE6DA]/60 py-2.5 px-4 text-xs uppercase tracking-[0.16em] text-[#111111] hover:border-[#111111] luxury-transition"
              >
                <MessageCircle className="h-4 w-4 text-[#6E5221]" />
                Ask on WhatsApp
              </a>
            )}
          </div>

          {/* PIN Code Delivery Estimator */}
          <div className="border border-[#111111]/12 bg-[#ECE6DA]/55 p-4 space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#111111] font-medium">
              <MapPin className="h-3.5 w-3.5 text-[#6E5221]" />
              Check Estimated Delivery
            </p>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-label="Enter 6-digit PIN code"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setPinError(null);
                }}
                placeholder="Enter 6-digit PIN code"
                className="flex-1 min-w-0 box-border border border-[#111111]/20 bg-[#F6F2EA] px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
              />
              <button
                type="submit"
                className="border border-[#111111]/30 px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition shrink-0"
              >
                Check
              </button>
            </form>
            {pinError && <p className="text-xs text-red-700">{pinError}</p>}
            {pinEstimate && (
              <div className="text-xs text-[#292929] space-y-0.5 pt-0.5">
                <p>
                  Estimated delivery:{' '}
                  <strong className="text-[#111111]">{pinEstimate.dateRangeLabel}</strong> (
                  {pinEstimate.daysLabel})
                </p>
                <p className="text-[11px] text-[#292929]/70">
                  Zone: {pinEstimate.region} ·{' '}
                  {isMember
                    ? 'Free delivery with Privilege Club.'
                    : `Free delivery above ${formatINR(settings.freeShippingThreshold)}.`}
                </p>
              </div>
            )}
          </div>

          {/* Accordions: Fit, Fabric, Care, Delivery and Returns */}
          <div className="divide-y divide-[#111111]/12 border-t border-b border-[#111111]/12">
            {[
              { id: 'fit', label: 'Fit', content: product.fitNote || product.fit },
              { id: 'fabric', label: 'Fabric', content: product.fabric },
              { id: 'care', label: 'Care', content: product.careInstructions || product.care },
              {
                id: 'delivery',
                label: 'Delivery & Returns',
                content: `Estimated delivery in ${settings.deliveryDaysRange} business days across India. Free delivery on orders above ${formatINR(
                  settings.freeShippingThreshold
                )} or anytime with Privilege Membership. ${settings.exchangeDays}-day easy size exchange on unworn items with original tags.${
                  settings.codEnabled ? ' Cash on Delivery available.' : ''
                }`,
              },
            ].map((section) => (
              <div key={section.id}>
                <button
                  type="button"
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
              <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221]">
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
                    {avgRating ? `${avgRating} / 5` : 'No Reviews Yet'}
                  </p>
                  <p className="text-xs text-[#292929]/70 mt-1">
                    {approvedReviews.length === 0
                      ? 'Be the first client to share fit feedback.'
                      : `Based on ${approvedReviews.length} approved ${
                          approvedReviews.length === 1 ? 'review' : 'reviews'
                        }`}
                  </p>
                </div>
                {topFit && (
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#6E5221]">
                      Fit Consensus
                    </p>
                    <p className="text-sm font-medium mt-0.5">{topFit}</p>
                  </div>
                )}
              </div>

              {approvedReviews.length > 0 && (
                <div className="space-y-2 text-xs">
                  {(['Runs Small', 'True to Size', 'Runs Large'] as FitFeedback[]).map((fit) => {
                    const pct = Math.round((fitCounts[fit] / approvedReviews.length) * 100);
                    return (
                      <div key={fit} className="space-y-1">
                        <div className="flex justify-between text-[#292929]/80">
                          <span>{fit}</span>
                          <span className="tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-1 bg-white/10 overflow-hidden">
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

            {isRealUser ? (
              <form
                onSubmit={handleReviewSubmit}
                className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6 space-y-4"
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
                              ? 'fill-[#C5A46D] text-[#6E5221]'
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
                            : 'border-[#111111]/15 text-[#111111] hover:border-[#111111]'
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
                    className="w-full box-border border border-[#111111]/20 bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#C5A46D]"
                  />
                </div>

                {/* Up to 3 Photos */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#292929]/70">
                      Photos (Optional, up to 3)
                    </span>
                    {reviewPhotos.length < 3 && (
                      <label className="inline-flex items-center gap-1 text-xs text-[#6E5221] hover:text-[#111111] cursor-pointer underline">
                        <Camera className="h-3.5 w-3.5" />
                        {photoUploading ? 'Compressing...' : 'Add Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={photoUploading}
                          onChange={handlePhotoFiles}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                  {reviewPhotos.length > 0 && (
                    <div className="flex gap-2 flex-wrap">
                      {reviewPhotos.map((src, idx) => (
                        <div key={idx} className="relative h-16 w-16 border border-[#111111]/15 overflow-hidden bg-white">
                          <img
                            src={src}
                            alt={`Uploaded review photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setReviewPhotos((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove photo ${idx + 1}`}
                            className="absolute right-0.5 top-0.5 bg-[#111111]/85 text-[#F6F2EA] p-0.5 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}
                {reviewSuccess && (
                  <p className="text-xs text-[#6E5221]">
                    Thank you! Your review has been submitted for approval and will appear once reviewed by our team.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSaving || photoUploading}
                  className="w-full bg-[#111111] py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] disabled:opacity-60 cursor-pointer luxury-transition"
                >
                  {reviewSaving ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="border border-[#111111]/15 bg-[#ECE6DA]/50 p-6 space-y-3">
                <p className="text-sm text-[#292929]/80">
                  Sign in to leave a fit note or review. Verified purchases automatically receive a Verified Buyer badge.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="border border-[#111111]/30 px-6 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                >
                  Sign In to Review
                </button>
              </div>
            )}
          </div>

          {/* Review Feed */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-[#111111]/12 bg-[#ECE6DA]/40 p-8 text-center">
                <p className="font-editorial text-2xl">No client reviews yet</p>
                <p className="mt-2 text-xs text-[#292929]/70">
                  Reviews appear here once submitted by real clients and approved by our team.
                </p>
              </div>
            ) : (
              reviews.map((rev) => {
                const isPending = rev.status === 'pending';
                const isRejected = rev.status === 'rejected';
                return (
                  <article
                    key={rev.id}
                    className={`border p-6 space-y-2.5 ${
                      isPending
                        ? 'border-[#C5A46D]/60 bg-[#ECE6DA]/45'
                        : 'border-[#111111]/12 bg-[#ECE6DA]/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-medium text-sm">{rev.authorName}</span>
                        {rev.verifiedBuyer === true && (
                          <span className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-[#D4B77E] bg-[#111111] border border-[#C5A46D]/50 px-2 py-0.5">
                            <BadgeCheck className="h-3 w-3" />
                            Verified Buyer
                          </span>
                        )}
                        {isPending && (
                          <span className="text-xs uppercase tracking-[0.12em] text-[#6E5221] border border-[#C5A46D]/40 px-2 py-0.5">
                            Pending approval
                          </span>
                        )}
                        {isRejected && (
                          <span className="text-xs uppercase tracking-[0.12em] text-red-700 border border-red-700/30 px-2 py-0.5">
                            Not published
                          </span>
                        )}
                        <span className="text-xs uppercase tracking-[0.14em] text-[#6E5221]">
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
                              ? 'fill-[#C5A46D] text-[#6E5221]'
                              : 'text-[#111111]/20'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#292929]/85 leading-relaxed">{rev.comment}</p>
                    {rev.photos && rev.photos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.photos.map((photoUrl, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => setReviewLightboxUrl(photoUrl)}
                            aria-label={`View review photo ${pIdx + 1} full size`}
                            className="h-16 w-16 overflow-hidden border border-[#111111]/15 bg-[#111111] cursor-zoom-in hover:border-[#111111]"
                          >
                            <img
                              src={photoUrl}
                              alt={`${rev.authorName} review photo ${pIdx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* You May Also Like (up to 3 related products with quick Add button) */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 border-t border-[#111111]/12 pt-14">
          <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221]">
            Curated Pairing
          </p>
          <h2 className="mt-1 font-editorial text-3xl font-medium mb-8">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.slice(0, 3).map((rel) => {
              const rStats = productRatings?.[rel.id];
              const isRelLocked = Boolean(rel.memberOnly && !isMember);
              const defaultSize =
                rel.sizes.find((s) => {
                  const st =
                    rel.sizeStock && typeof rel.sizeStock[s] === 'number'
                      ? rel.sizeStock[s]
                      : rel.stock;
                  return st > 0;
                }) || rel.sizes[0] || 'M';
              const hasRelStock = rel.stock > 0;
              return (
                <div key={rel.id} className="flex flex-col">
                  <ProductCard
                    product={rel}
                    isWishlisted={wishlist.includes(rel.id)}
                    isMember={isMember}
                    membershipDiscountPercent={settings.membershipDiscountPercent}
                    averageRating={rStats?.avg}
                    reviewCount={rStats?.count}
                    onToggleWishlist={onToggleWishlist}
                    onQuickAdd={(p, s, c) =>
                      onAddToCart(p, s, c || p.colors[0]?.name || 'Default', 1)
                    }
                    onViewProduct={onViewProduct}
                    onOpenMembership={onOpenMembership}
                  />
                  {!isRelLocked && hasRelStock && (
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart(rel, defaultSize, rel.colors[0]?.name || 'Default', 1)
                      }
                      className="mt-3 inline-flex items-center justify-center gap-2 border border-[#111111]/30 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add ({defaultSize})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        settings={settings}
        product={product}
        initialTab={product.category}
        onClose={() => setSizeGuideOpen(false)}
      />

      {/* Review Photo Lightbox */}
      {reviewLightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Client review photo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setReviewLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setReviewLightboxUrl(null)}
            aria-label="Close photo"
            className="absolute right-4 top-4 border border-[#111111]/20 p-2 text-[#111111] hover:border-[#C5A46D] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={reviewLightboxUrl}
            alt="Client review full size"
            className="max-h-[85vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* Full-Screen High-Resolution Image Lightbox */}
      {fullscreenOpen && (() => {
        const currentUrl = activeGallery[safeActiveImage] || activeGallery[0] || product.images[0];
        const fullSrc = getFullScreenSrc(currentUrl);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} full-screen photo viewer`}
            className="fixed inset-0 z-50 flex flex-col bg-black/95 text-[#111111] backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setFullscreenOpen(false);
                setFullscreenZoom(false);
              }
            }}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 border-b border-[#111111]/10">
              <div className="min-w-0">
                <p className="truncate font-editorial text-lg sm:text-xl text-[#111111]">
                  {product.name}
                </p>
                <p className="text-xs uppercase tracking-[0.18em] text-[#6E5221] tabular-nums">
                  {selectedColor} · {safeActiveImage + 1} / {activeGallery.length}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setFullscreenZoom((z) => !z)}
                  aria-label={fullscreenZoom ? 'Zoom out' : 'Zoom in'}
                  className="inline-flex items-center gap-1.5 border border-[#111111]/20 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-[#111111] hover:border-[#C5A46D] hover:text-[#6E5221] cursor-pointer luxury-transition"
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
                  className="inline-flex items-center justify-center border border-[#111111]/20 p-2 text-[#111111] hover:border-[#C5A46D] hover:text-[#6E5221] cursor-pointer luxury-transition"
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
                  className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 border border-[#111111]/20 bg-black/60 p-2.5 text-[#111111] hover:border-[#C5A46D] hover:text-[#6E5221] cursor-pointer luxury-transition"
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
                  className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 border border-[#111111]/20 bg-black/60 p-2.5 text-[#111111] hover:border-[#C5A46D] hover:text-[#6E5221] cursor-pointer luxury-transition"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {activeGallery.length > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto px-4 py-3 border-t border-[#111111]/10">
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
                        : 'border-[#111111]/15 opacity-55 hover:opacity-90'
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
      {/* Sticky Mobile Add to Bag Bar */}
      <div
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#111111]/15 bg-[#F6F2EA]/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(17,17,17,0.08)]"
        role="region"
        aria-label="Quick purchase bar"
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#111111] tabular-nums truncate">
            {formatINR(memberPrice !== null ? memberPrice : effectivePrice)}
          </p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#292929]/75 truncate">
            {selectedColor} · Size {selectedSize}
          </p>
        </div>
        {isLockedForNonMember ? (
          <button
            type="button"
            onClick={onOpenMembership}
            className="shrink-0 bg-[#C5A46D] px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold text-[#111111] hover:bg-[#D4B77E] cursor-pointer luxury-transition"
          >
            Join to Unlock
          </button>
        ) : selectedSizeStock > 0 ? (
          <button
            type="button"
            onClick={() =>
              onAddToCart(
                product,
                selectedSize,
                selectedColor,
                Math.min(quantity, selectedSizeStock, MAX_ITEM_QUANTITY)
              )
            }
            className="shrink-0 inline-flex items-center gap-2 bg-[#111111] px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to Bag
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="shrink-0 border border-[#111111]/20 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-[#292929]/60 cursor-not-allowed"
          >
            Out of Stock
          </button>
        )}
      </div>
    </div>
  );
}
