import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Crown,
  Heart,
  Minus,
  Plus,
  Ruler,
  Truck,
} from 'lucide-react';
import { formatINR } from '../data/seed';
import { Product, SiteSettings } from '../types';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  settings: SiteSettings;
  isWishlisted: boolean;
  isMember: boolean;
  wishlist: string[];
  onBack: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onBuyNow: (product: Product, size: string, color: string, quantity: number) => void;
  onViewProduct: (product: Product) => void;
  onOpenMembership: () => void;
}

export function ProductDetailPage({
  product,
  relatedProducts,
  settings,
  isWishlisted,
  isMember,
  wishlist,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenMembership,
}: ProductDetailPageProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] || product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Default');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>('fabric');

  useEffect(() => {
    setActiveImage(0);
    setSelectedSize(product.sizes[1] || product.sizes[0] || 'M');
    setSelectedColor(product.colors[0]?.name || 'Default');
    setQuantity(1);
    setZoomed(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const activeGallery =
    activeColorObj?.images && activeColorObj.images.length > 0
      ? activeColorObj.images
      : product.images;

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const memberPrice =
    isMember && product.membershipEligible
      ? Math.round(effectivePrice * (1 - settings.membershipDiscountPercent / 100))
      : null;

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
                key={`${selectedColor}-${img}`}
                onClick={() => {
                  setActiveImage(idx);
                  setZoomed(false);
                }}
                className={`relative aspect-[3/4] w-16 sm:w-full shrink-0 overflow-hidden bg-[#ECE6DA] border cursor-pointer ${
                  activeImage === idx ? 'border-[#111111]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} ${selectedColor} angle ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </button>
            ))}
          </div>

          {/* Main stage */}
          <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#ECE6DA]">
            <img
              src={activeGallery[activeImage] || activeGallery[0]}
              alt={`${product.name} — ${selectedColor}`}
              referrerPolicy="no-referrer"
              onClick={() => setZoomed(!zoomed)}
              className={`h-full w-full object-cover object-top transition-transform duration-500 cursor-zoom-in ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
            {(product.isEarlyAccess ||
              product.isLimitedStock ||
              (product.stock > 0 && product.stock <= 10)) && (
              <span className="absolute left-4 top-4 bg-[#111111]/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#C5A46D]">
                {product.isEarlyAccess ? 'Early Access' : 'Limited Stock'}
              </span>
            )}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6844B]">
              Men&apos;s Collection · {product.subcategory}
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
                  <span className="text-base text-[#292929]/50 line-through">
                    {formatINR(effectivePrice)}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#A6844B]">
                    Privilege Price (−{settings.membershipDiscountPercent}%)
                  </span>
                </>
              ) : (
                <>
                  <span className="text-2xl font-medium text-[#111111]">
                    {formatINR(effectivePrice)}
                  </span>
                  {product.discountPrice && product.discountPrice < product.price && (
                    <span className="text-base text-[#292929]/50 line-through">
                      {formatINR(product.price)}
                    </span>
                  )}
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-[#292929]/60">Inclusive of all taxes.</p>

            {!isMember && product.membershipEligible && (
              <button
                onClick={onOpenMembership}
                className="mt-3 inline-flex items-center gap-2 text-xs text-[#A6844B] hover:text-[#111111] cursor-pointer luxury-transition"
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
                    setZoomed(false);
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
                className="inline-flex items-center gap-1.5 text-xs underline text-[#111111] hover:text-[#A6844B] cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5" />
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`border py-2.5 text-xs font-medium cursor-pointer luxury-transition ${
                    selectedSize === size
                      ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                      : 'border-[#111111]/25 text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Stock */}
          <div className="flex items-center justify-between">
            <div className="flex items-center border border-[#111111]/25">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 hover:bg-[#111111]/5 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                aria-label="Increase quantity"
                className="p-2.5 hover:bg-[#111111]/5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <span
              className={`text-xs tabular-nums ${
                product.stock > 0 && (product.isLimitedStock || product.stock <= 10)
                  ? 'text-[#A6844B] font-medium'
                  : 'text-[#292929]/70'
              }`}
            >
              {product.stock <= 0
                ? 'Out of Stock'
                : product.isLimitedStock || product.stock <= 10
                ? `Limited Stock — Only ${product.stock} left`
                : `In Stock (${product.stock} available)`}
            </span>
          </div>

          {/* Primary CTAs */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-3">
              <button
                disabled={product.stock <= 0}
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="flex-1 bg-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-40 cursor-pointer luxury-transition"
              >
                Add to Bag
              </button>
              <button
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
              disabled={product.stock <= 0}
              onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
              className="w-full border border-[#111111] py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:bg-[#C5A46D] hover:border-[#C5A46D] disabled:opacity-40 cursor-pointer luxury-transition"
            >
              Buy Now
            </button>
          </div>

          {/* Delivery Info */}
          <div className="flex items-start gap-3 border-t border-[#111111]/12 pt-5 text-xs text-[#292929]/80">
            <Truck className="h-4 w-4 text-[#A6844B] shrink-0 mt-0.5" />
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

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 border-t border-[#111111]/12 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6844B]">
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
    </div>
  );
}
