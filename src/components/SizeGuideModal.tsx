import { useEffect } from 'react';
import { X } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  initialTab?: 'men';
  onClose: () => void;
}

const MEN_SIZES = [
  { size: 'S', chest: '38', shoulder: '17.0', length: '28.5', sleeve: '24.5' },
  { size: 'M', chest: '40', shoulder: '17.5', length: '29.0', sleeve: '25.0' },
  { size: 'L', chest: '42', shoulder: '18.2', length: '29.5', sleeve: '25.5' },
  { size: 'XL', chest: '44', shoulder: '19.0', length: '30.5', sleeve: '26.0' },
  { size: 'XXL', chest: '46', shoulder: '19.5', length: '31.0', sleeve: '26.5' },
];

export function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Casualwear Size Guide"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#F6F2EA] text-[#111111] border border-[#111111]/15 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close size guide"
          className="absolute right-5 top-5 p-2 text-[#292929] hover:text-[#111111] luxury-transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-xs tracking-[0.2em] uppercase text-[#A6844B] mb-1">
          Atelier Measurements
        </p>
        <h3 className="font-editorial text-3xl font-medium mb-4">
          Men&apos;s Casualwear Size Guide
        </h3>

        <p className="text-xs text-[#292929]/80 mb-5">
          All measurements are listed in inches. If you fall between two sizes, we recommend selecting the larger size for a relaxed tailored drape.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-[#111111]/20 text-left text-xs uppercase tracking-[0.14em] text-[#292929]/70">
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 px-4">Chest</th>
                <th className="py-3 px-4">Shoulder</th>
                <th className="py-3 px-4">Length</th>
                <th className="py-3 pl-4">Sleeve</th>
              </tr>
            </thead>
            <tbody>
              {MEN_SIZES.map((row) => (
                <tr key={row.size} className="border-b border-[#111111]/10">
                  <td className="py-3 pr-4 font-semibold">{row.size}</td>
                  <td className="py-3 px-4">{row.chest}&quot;</td>
                  <td className="py-3 px-4">{row.shoulder}&quot;</td>
                  <td className="py-3 px-4">{row.length}&quot;</td>
                  <td className="py-3 pl-4">{row.sleeve}&quot;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
