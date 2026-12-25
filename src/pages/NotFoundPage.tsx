import { ArrowRight } from 'lucide-react';
import { AppRoute } from '../types';
import { BrandMark } from '../components/BrandMark';

interface NotFoundPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center space-y-6">
      <BrandMark variant="monogram" className="h-14 w-14" />
      <p className="text-xs uppercase tracking-[0.28em] text-[#6E5221] font-medium">
        Error 404
      </p>
      <h1 className="font-editorial text-5xl sm:text-6xl font-medium text-[#111111] leading-tight">
        Page Not Found
      </h1>
      <p className="text-sm sm:text-base text-[#292929]/80 max-w-md leading-relaxed">
        The page you are looking for may have been moved, retired, or the link might be mistyped. Return to the atelier to continue exploring.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 bg-[#111111] px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
        >
          Back to Home <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="border border-[#111111]/30 px-7 py-3.5 text-xs uppercase tracking-[0.2em] text-[#111111] hover:border-[#6E5221] hover:text-[#6E5221] cursor-pointer luxury-transition"
        >
          Shop Collection
        </button>
        <button
          type="button"
          onClick={() => onNavigate('track-order')}
          className="border border-[#111111]/20 px-6 py-3.5 text-xs uppercase tracking-[0.18em] text-[#292929] hover:border-[#111111] hover:text-[#111111] cursor-pointer luxury-transition"
        >
          Track Order
        </button>
      </div>
    </div>
  );
}
