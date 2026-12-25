import { useState } from 'react';
import { Crown, Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../data/seed';
import { getCompactImageUrl, getResponsiveSrcSet } from '../lib/imageSrcSet';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  isMember: boolean;
  membershipDiscountPercent: number;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, color?: string) => void;
  onViewProduct: (product: Product) => void;
  onOpenMembership?: () => void;
  averageRating?: number;
  reviewCount?: number;
}

export function ProductCard({
  product,
  isWishlisted,
  isMember,
  membershipDiscountPercent,
  onToggleWishlist,
  onQuickAdd,
  onViewProduct,
  onOpenMembership,
  averageRating,
  reviewCount,
}: ProductCardProps) {
  const isLockedForNonMember = Boolean(product.memberOnly && !isMember);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [showAlt, setShowAlt] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const activeColor = product.colors[activeColorIdx] || product.colors[0];
  const gallery =
    activeColor?.images && activeColor.images.length > 0
      ? activeColor.images
      : product.images;

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const memberPrice =
    isMember && product.membershipEligible
      ? Math.round(effectivePrice * (1 - membershipDiscountPercent / 100))
      : null;

  const getSizeStock = (size: string) =>
    product.sizeStock && typeof product.sizeStock[size] === 'number'
      ? product.sizeStock[size]
      : product.stock;

  const preferredMobileSize = product.sizes[1] || product.sizes[0] || 'M';
  const mobileQuickSize =
    getSizeStock(preferredMobileSize) > 0
      ? preferredMobileSize
      : product.sizes.find((s) => getSizeStock(s) > 0) || preferredMobileSize;
  const hasSizeStock = Boolean(product.sizeStock && typeof product.sizeStock === 'object');
  const totalRealStock = hasSizeStock
    ? product.sizes.reduce((sum, s) => sum + Math.max(0, getSizeStock(s)), 0)
    : Math.max(0, product.stock);
  const hasAnySizeStock = product.sizes.some((s) => getSizeStock(s) > 0) && totalRealStock > 0;

  return (
    <article className="group flex flex-col">
      <div
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECE6DA]"
        onMouseEnter={() => setShowAlt(true)}
        onFocus={() => setShowAlt(true)}
      >
        <button
          onClick={() => onViewProduct(product)}
          className="block h-full w-full cursor-pointer text-left"
          aria-label={`View ${product.name}`}
        >
          {!imgLoaded && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#ECE6DA] animate-pulse"
            />
          )}
          <img
            src={getCompactImageUrl(gallery[0])}
            srcSet={getResponsiveSrcSet(gallery[0])}
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            alt={activeColor?.name ? `${product.name} — ${activeColor.name}` : product.name}
            width={480}
            height={640}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            className={`h-full w-full object-cover object-top transition-all duration-700 ease-out group-hover:scale-[1.03] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {showAlt && gallery[1] && (
            <img
              src={getCompactImageUrl(gallery[1])}
              srcSet={getResponsiveSrcSet(gallery[1])}
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
              alt={`${product.name} alternate view`}
              width={480}
              height={640}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            />
          )}
        </button>

        {/* Wishlist button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F2EA]/90 text-[#111111] shadow-sm hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#6E5221] text-[#6E5221]' : ''}`} />
        </button>

        {/* Status label */}
        {(totalRealStock <= 0 ||
          product.memberOnly ||
          product.isEarlyAccess ||
          (totalRealStock > 0 && totalRealStock <= 5)) && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 bg-[#111111]/90 px-2.5 py-1 text-xs uppercase tracking-[0.16em] text-[#D4B77E]">
            {product.memberOnly && totalRealStock > 0 && <Crown className="h-3 w-3 shrink-0" />}
            {totalRealStock <= 0
              ? 'Out of stock'
              : product.memberOnly
              ? 'Members Only'
              : product.isEarlyAccess
              ? 'Early Access'
              : `Only ${totalRealStock} left`}
          </span>
        )}

        {/* Quick Add hover overlay */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-[#F6F2EA]/95 border-t border-[#111111]/10 px-3 py-2.5 transition-transform duration-300 ease-out group-hover:translate-y-0">
          {isLockedForNonMember ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenMembership) {
                  onOpenMembership();
                } else {
                  onViewProduct(product);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#111111] px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              <Crown className="h-3.5 w-3.5" />
              Join to Unlock
            </button>
          ) : (
            <>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-[#292929]/75 text-center">
                Quick Add · {activeColor?.name || 'Size'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {product.sizes.map((size) => {
                  const sizeAvail = product.stock > 0 ? getSizeStock(size) : 0;
                  return (
                    <button
                      key={size}
                      disabled={sizeAvail <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAdd(product, size, activeColor?.name);
                      }}
                      title={sizeAvail <= 0 ? `Size ${size} Out of Stock` : `Add size ${size}`}
                      className={`min-w-[34px] border border-[#111111]/25 bg-white px-2 py-1 text-xs font-medium text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer luxury-transition ${
                        sizeAvail <= 0 ? 'line-through' : ''
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Product metadata */}
      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#292929]/65 tracking-[0.12em] uppercase">
          <span className="truncate">{product.subcategory}</span>
          <span className="shrink-0">
            {totalRealStock <= 0
              ? 'Out of stock'
              : totalRealStock <= 5
              ? `Only ${totalRealStock} left`
              : product.colors.length > 1
              ? `${product.colors.length} Colors`
              : `${product.sizes.length} ${product.sizes.length === 1 ? 'Size' : 'Sizes'}`}
          </span>
        </div>

        <button
          onClick={() => onViewProduct(product)}
          className="mt-1 text-left font-editorial text-xl sm:text-[22px] font-medium text-[#111111] hover:text-[#6E5221] cursor-pointer luxury-transition line-clamp-1"
        >
          {product.name}
        </button>

        {typeof reviewCount === 'number' && reviewCount > 0 && typeof averageRating === 'number' && (
          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#292929]/75 tabular-nums">
            <Star className="h-3 w-3 fill-[#C5A46D] text-[#C5A46D]" />
            <span className="font-medium text-[#111111]">{averageRating.toFixed(1)}</span>
            <span>({reviewCount})</span>
          </div>
        )}

        <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
          <div className="flex items-baseline gap-2">
            {memberPrice !== null ? (
              <>
                <span className="text-sm font-semibold text-[#111111]">
                  {formatINR(memberPrice)}
                </span>
                <span className="text-xs text-[#292929]/50 line-through">
                  {formatINR(effectivePrice)}
                </span>
                <span className="text-xs uppercase tracking-[0.12em] text-[#6E5221] font-medium">
                  Member
                </span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-[#111111]">
                  {formatINR(effectivePrice)}
                </span>
                {product.discountPrice && product.discountPrice < product.price && (
                  <span className="text-xs text-[#292929]/50 line-through">
                    {formatINR(product.price)}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {product.colors.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={`Select color ${c.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (idx !== activeColorIdx) {
                    setImgLoaded(false);
                    setActiveColorIdx(idx);
                  }
                }}
                className={`h-4 w-4 rounded-full border p-[1px] cursor-pointer luxury-transition ${
                  activeColorIdx === idx ? 'border-[#111111] scale-110' : 'border-transparent hover:border-[#111111]/40'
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

        {/* Mobile Quick Add */}
        {isLockedForNonMember ? (
          <button
            type="button"
            onClick={() => (onOpenMembership ? onOpenMembership() : onViewProduct(product))}
            className="mt-3 sm:hidden inline-flex items-center justify-center gap-2 bg-[#111111] px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
          >
            <Crown className="h-3.5 w-3.5" />
            Join to Unlock
          </button>
        ) : (
          <button
            onClick={() => onQuickAdd(product, mobileQuickSize, activeColor?.name)}
            disabled={!hasAnySizeStock}
            className="mt-3 sm:hidden inline-flex items-center justify-center gap-2 border border-[#111111]/30 px-3 py-2 text-[11px] uppercase tracking-[0.16em] text-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer luxury-transition"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {hasAnySizeStock ? 'Quick Add' : 'Out of Stock'}
          </button>
        )}
      </div>
    </article>
  );
}
