import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ProductCategory } from '../types';

interface SizeGuideModalProps {
  isOpen: boolean;
  initialTab?: ProductCategory;
  onClose: () => void;
}

const MEN_SIZES = [
  { size: 'S', chest: '38', shoulder: '17.0', length: '28.5', sleeve: '24.5' },
  { size: 'M', chest: '40', shoulder: '17.5', length: '29.0', sleeve: '25.0' },
  { size: 'L', chest: '42', shoulder: '18.2', length: '29.5', sleeve: '25.5' },
  { size: 'XL', chest: '44', shoulder: '19.0', length: '30.5', sleeve: '26.0' },
  { size: 'XXL', chest: '46', shoulder: '19.5', length: '31.0', sleeve: '26.5' },
];

const WOMEN_DENIM_SIZES = [
  { size: '26', waist: '26', hip: '36', rise: '10.0', inseam: '31.0' },
  { size: '28', waist: '28', hip: '38', rise: '10.2', inseam: '31.5' },
  { size: '30', waist: '30', hip: '40', rise: '10.5', inseam: '32.0' },
  { size: '32', waist: '32', hip: '42', rise: '10.8', inseam: '32.0' },
  { size: '34', waist: '34', hip: '44', rise: '11.2', inseam: '32.5' },
  { size: '36', waist: '36', hip: '46', rise: '11.5', inseam: '32.5' },
];

export function SizeGuideModal({ isOpen, initialTab = 'men', onClose }: SizeGuideModalProps) {
  const [activeTab, setActiveTab] = useState<ProductCategory>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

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
      aria-label="VALOREVITAE Size Guide"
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

        <p className="text-xs tracking-[0.2em] uppercase text-[#7A5E2C] mb-1">
          Atelier Measurements
        </p>
        <h2 className="font-editorial text-3xl font-medium mb-4">
          {activeTab === 'women' ? "Women's Denim Size Guide" : "Men's Casualwear Size Guide"}
        </h2>

        <div className="mb-5 flex gap-2 border-b border-[#111111]/15 pb-3" role="tablist" aria-label="Size Guide Categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'men'}
            onClick={() => setActiveTab('men')}
            className={`border px-4 py-1.5 text-xs uppercase tracking-[0.14em] cursor-pointer luxury-transition ${
              activeTab === 'men'
                ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
            }`}
          >
            Men&apos;s
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'women'}
            onClick={() => setActiveTab('women')}
            className={`border px-4 py-1.5 text-xs uppercase tracking-[0.14em] cursor-pointer luxury-transition ${
              activeTab === 'women'
                ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                : 'border-[#111111]/20 text-[#111111] hover:border-[#111111]'
            }`}
          >
            Women&apos;s Denim
          </button>
        </div>

        <p className="text-xs text-[#292929]/80 mb-5">
          All measurements are listed in inches. If you fall between two sizes, we recommend selecting the larger size for a relaxed tailored drape.
        </p>

        <div className="overflow-x-auto">
          {activeTab === 'women' ? (
            <table className="w-full text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#111111]/20 text-left text-xs uppercase tracking-[0.14em] text-[#292929]/70">
                  <th className="py-3 pr-4">Size</th>
                  <th className="py-3 px-4">Waist</th>
                  <th className="py-3 px-4">Hip</th>
                  <th className="py-3 px-4">Rise</th>
                  <th className="py-3 pl-4">Inseam</th>
                </tr>
              </thead>
              <tbody>
                {WOMEN_DENIM_SIZES.map((row) => (
                  <tr key={row.size} className="border-b border-[#111111]/10">
                    <td className="py-3 pr-4 font-semibold">{row.size}</td>
                    <td className="py-3 px-4">{row.waist}&quot;</td>
                    <td className="py-3 px-4">{row.hip}&quot;</td>
                    <td className="py-3 px-4">{row.rise}&quot;</td>
                    <td className="py-3 pl-4">{row.inseam}&quot;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
