import { BRAND_LOGO_URL } from '../data/seed';

interface BrandMarkProps {
  variant?: 'wordmark' | 'monogram' | 'full';
  className?: string;
  onClick?: () => void;
}

export function BrandMark({ variant = 'wordmark', className = '', onClick }: BrandMarkProps) {
  if (variant === 'monogram') {
    return (
      <img
        src={BRAND_LOGO_URL}
        alt="VALOREVITAE Monogram"
        width={192}
        height={164}
        decoding="async"
        referrerPolicy="no-referrer"
        onClick={onClick}
        className={`h-9 w-9 rounded-full object-cover object-top bg-[#111111] border border-[#C5A46D]/40 shrink-0 ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      />
    );
  }

  if (variant === 'full') {
    return (
      <div
        onClick={onClick}
        className={`flex flex-col items-center ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        <img
          src={BRAND_LOGO_URL}
          alt="VALOREVITAE Official Crest"
          width={192}
          height={164}
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-24 w-auto object-contain bg-[#111111] rounded-sm"
        />
      </div>
    );
  }

  return (
    <span
      onClick={onClick}
      className={`font-editorial uppercase font-semibold whitespace-nowrap shrink-0 select-none ${
        /tracking-/.test(className) ? '' : 'tracking-[0.26em]'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      VALOREVITAE
    </span>
  );
}
