import { useEffect, useState } from 'react';
import { Ruler, X } from 'lucide-react';
import { inchesToCm, resolveProductSizeChartKey } from '../lib/commerce';
import { DEFAULT_SIZE_CHARTS } from '../data/seed';
import { Product, ProductCategory, SiteSettings, SizeChartKey } from '../types';

interface SizeGuideModalProps {
  isOpen: boolean;
  settings?: SiteSettings;
  product?: Product;
  initialTab?: ProductCategory;
  initialChartKey?: SizeChartKey;
  onClose: () => void;
}

const CHART_KEYS: SizeChartKey[] = ['shirts', 'trousers', 'denim'];

export function SizeGuideModal({
  isOpen,
  settings,
  product,
  initialTab = 'men',
  initialChartKey,
  onClose,
}: SizeGuideModalProps) {
  const charts = settings?.sizeCharts || DEFAULT_SIZE_CHARTS;
  const resolvedDefault: SizeChartKey =
    initialChartKey ||
    (product
      ? resolveProductSizeChartKey(product)
      : initialTab === 'women'
      ? 'denim'
      : 'shirts');

  const [activeKey, setActiveKey] = useState<SizeChartKey>(resolvedDefault);
  const [unit, setUnit] = useState<'in' | 'cm'>('in');

  useEffect(() => {
    if (isOpen) {
      setActiveKey(resolvedDefault);
    }
  }, [isOpen, resolvedDefault]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeChart = charts[activeKey] || DEFAULT_SIZE_CHARTS[activeKey];
  const isTops = activeChart.type === 'tops';

  const fmtVal = (raw?: string) => {
    if (!raw) return '—';
    return unit === 'in' ? `${raw}"` : `${inchesToCm(raw)} cm`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="VALOREVITAE Size Guide"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#F6F2EA] text-[#111111] border border-[#111111]/15 p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close size guide"
          className="absolute right-5 top-5 p-2 text-[#292929] hover:text-[#111111] luxury-transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-xs tracking-[0.2em] uppercase text-[#6E5221] font-medium mb-1">
          Atelier Measurements
        </p>
        <h2 className="font-editorial text-3xl font-medium mb-4 pr-8">
          {activeChart.label} Size Guide
        </h2>

        {product?.modelHeight && product?.modelSize && (
          <div className="mb-4 flex items-center gap-2 border border-[#C5A46D]/45 bg-[#ECE6DA]/70 px-4 py-2.5 text-xs text-[#111111]">
            <Ruler className="h-4 w-4 text-[#6E5221] shrink-0" />
            <span>
              Model is <strong>{product.modelHeight}</strong> and wears size{' '}
              <strong>{product.modelSize}</strong>.
            </span>
          </div>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#111111]/15 pb-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Size Guide Categories">
            {CHART_KEYS.map((key) => {
              const cfg = charts[key] || DEFAULT_SIZE_CHARTS[key];
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeKey === key}
                  onClick={() => setActiveKey(key)}
                  className={`border px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] cursor-pointer luxury-transition ${
                    activeKey === key
                      ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                      : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>

          {/* Unit toggle */}
          <div
            className="inline-flex border border-[#111111]/25 bg-white"
            role="group"
            aria-label="Measurement unit"
          >
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`px-3 py-1 text-xs uppercase tracking-[0.12em] cursor-pointer luxury-transition ${
                unit === 'cm'
                  ? 'bg-[#111111] text-[#F6F2EA]'
                  : 'text-[#111111] hover:bg-[#ECE6DA]'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`px-3 py-1 text-xs uppercase tracking-[0.12em] cursor-pointer luxury-transition ${
                unit === 'in'
                  ? 'bg-[#111111] text-[#F6F2EA]'
                  : 'text-[#111111] hover:bg-[#ECE6DA]'
              }`}
            >
              in
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-[#111111]/20 text-left text-xs uppercase tracking-[0.14em] text-[#292929]/70">
                <th className="py-3 pr-4">Size</th>
                {isTops ? (
                  <>
                    <th className="py-3 px-4">Chest</th>
                    <th className="py-3 px-4">Shoulder</th>
                    <th className="py-3 px-4">Length</th>
                    <th className="py-3 pl-4">Sleeve</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-4">Waist</th>
                    <th className="py-3 px-4">Hip</th>
                    <th className="py-3 pl-4">Length</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {activeChart.rows.map((row) => (
                <tr key={row.size} className="border-b border-[#111111]/10">
                  <td className="py-3 pr-4 font-semibold">{row.size}</td>
                  {isTops ? (
                    <>
                      <td className="py-3 px-4">{fmtVal(row.chest)}</td>
                      <td className="py-3 px-4">{fmtVal(row.shoulder)}</td>
                      <td className="py-3 px-4">{fmtVal(row.length)}</td>
                      <td className="py-3 pl-4">{fmtVal(row.sleeve)}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-3 px-4">{fmtVal(row.waist)}</td>
                      <td className="py-3 px-4">{fmtVal(row.hip)}</td>
                      <td className="py-3 pl-4">{fmtVal(row.length)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 border-t border-[#111111]/12 pt-4 space-y-1.5">
          <p className="text-xs uppercase tracking-[0.16em] text-[#6E5221] font-medium">
            How to measure
          </p>
          <p className="text-xs text-[#292929]/80 leading-relaxed">
            {activeChart.howToMeasure}
          </p>
        </div>
      </div>
    </div>
  );
}
