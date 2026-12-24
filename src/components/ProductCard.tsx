import { useState } from 'react';
import { Crown, Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR } from '../data/seed';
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
  const activeColor = product.colors[activeColorIdx] || product.colors[0];
  const gallery =
    activeColor?.images && activeColor.images.length > 0
      ? activeColor.images
      : product.images;

  const effectivePrice = product.discountPrice && product.discountPrice < product.price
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
  const hasAnySizeStock = product.sizes.some((s) => getSizeStock(s) > 0) && product.stock > 0;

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
          <img
            src={gallery[0]}
            alt={`${product.name} — ${activeColor?.name || ''}`}
            width={720}
            height={960}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {showAlt && gallery[1] && (
            <img
              src={gallery[1]}
              alt={`${product.name} alternate view`}
              width={720}
              height={960}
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
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-[#F6F2EA]/90 text-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] cursor-pointer luxury-transition"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#C5A46D] text-[#C5A46D]' : ''}`} />
        </button>

        {/* Subtle label */}
        {(product.stock <= 0 ||
          product.memberOnly ||
          product.isEarlyAccess ||
          (product.stock > 0 && product.stock <= 5)) && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 bg-[#111111]/95 px-2.5 py-1 text-xs uppercase tracking-[0.16em] text-[#D4B77E]">
            {product.memberOnly && product.stock > 0 && <Crown className="h-3.5 w-3.5 shrink-0" />}
            {product.stock <= 0
              ? 'Out of stock'
              : product.memberOnly
              ? 'Members only'
              : product.isEarlyAccess
              ? 'Early Access'
              : `Only ${product.stock} left`}
          </span>
        )}

        {/* Quick Add hover overlay or Join to unlock */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-[#111111]/95 px-3 py-2.5 transition-transform duration-300 ease-out group-hover:translate-y-0">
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
              className="w-full inline-flex items-center justify-center gap-2 border border-[#D4B77E] px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:bg-[#D4B77E] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              <Crown className="h-3.5 w-3.5" />
              Join to unlock
            </button>
          ) : (
            <>
              <p className="mb-1.5 text-xs uppercase tracking-[0.16em] text-[#F6F2EA]/80 text-center">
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
                      className={`min-w-[34px] border border-[#F6F2EA]/30 px-2 py-1 text-xs font-medium text-[#F6F2EA] hover:border-[#D4B77E] hover:bg-[#D4B77E] hover:text-[#111111] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer luxury-transition ${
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

      {/* Clean editorial metadata */}
      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#292929]/75 tracking-[0.12em] uppercase">
          <span className="truncate">{product.subcategory}</span>
          <span className="shrink-0">
            {product.stock <= 0
              ? 'Out of stock'
              : product.colors.length > 1
              ? `${product.colors.length} Colors`
              : product.stock <= 5
              ? `Only ${product.stock} left`
              : `${product.sizes.length} ${product.sizes.length === 1 ? 'Size' : 'Sizes'}`}
          </span>
        </div>

        <button
          onClick={() => onViewProduct(product)}
          className="mt-1 text-left font-editorial text-xl font-medium text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition line-clamp-1"
        >
          {product.name}
        </button>

        {typeof reviewCount === 'number' && reviewCount > 0 && typeof averageRating === 'number' && (
          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#292929]/80 tabular-nums">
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
                <span className="text-xs text-[#292929]/75 line-through">
                  {formatINR(effectivePrice)}
                </span>
                <span className="text-xs uppercase tracking-[0.12em] text-[#6E5221]">
                  Member
                </span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-[#111111]">
                  {formatINR(effectivePrice)}
                </span>
                {product.discountPrice && product.discountPrice < product.price && (
                  <span className="text-xs text-[#292929]/75 line-through">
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
                  setActiveColorIdx(idx);
                }}
                className={`h-4 w-4 rounded-full border p-[1px] cursor-pointer luxury-transition ${
                  activeColorIdx === idx ? 'border-[#111111] scale-110' : 'border-transparent hover:border-[#111111]/40'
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

        {/* Mobile Quick Add / Join to unlock button */}
        {isLockedForNonMember ? (
          <button
            type="button"
            onClick={() => (onOpenMembership ? onOpenMembership() : onViewProduct(product))}
            className="mt-3 sm:hidden inline-flex items-center justify-center gap-2 border border-[#111111] bg-[#111111] px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:bg-[#292929] cursor-pointer luxury-transition"
          >
            <Crown className="h-3.5 w-3.5" />
            Join to unlock
          </button>
        ) : (
          <button
            onClick={() =>
              onQuickAdd(product, mobileQuickSize, activeColor?.name)
            }
            disabled={!hasAnySizeStock}
            className="mt-3 sm:hidden inline-flex items-center justify-center gap-2 border border-[#111111] px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer luxury-transition"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {hasAnySizeStock ? 'Quick Add' : 'Out of Stock'}
          </button>
        )}
      </div>
    </article>
  );
}
