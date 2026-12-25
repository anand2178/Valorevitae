import { useMemo, useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { DEFAULT_FAQ_ITEMS } from '../data/seed';
import { AppRoute, FaqCategory, SiteSettings } from '../types';

const FAQ_CATEGORIES: FaqCategory[] = [
  'Sizing',
  'Delivery',
  'Returns & Exchange',
  'Payment',
  'Membership',
];

interface FaqPageProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export function FaqPage({ settings, onNavigate }: FaqPageProps) {
  const items = useMemo(
    () =>
      Array.isArray(settings.faqItems) && settings.faqItems.length > 0
        ? settings.faqItems
        : DEFAULT_FAQ_ITEMS,
    [settings.faqItems]
  );

  const [selectedCategory, setSelectedCategory] = useState<'All' | FaqCategory>('All');
  const [openId, setOpenId] = useState<string | null>(() => items[0]?.id || null);

  const filteredItems = useMemo(
    () =>
      selectedCategory === 'All'
        ? items
        : items.filter((item) => item.category === selectedCategory),
    [items, selectedCategory]
  );

  const grouped = useMemo(() => {
    const categoriesToShow =
      selectedCategory === 'All' ? FAQ_CATEGORIES : [selectedCategory];
    return categoriesToShow
      .map((category) => ({
        category,
        questions: filteredItems.filter((item) => item.category === category),
      }))
      .filter((group) => group.questions.length > 0);
  }, [filteredItems, selectedCategory]);

  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');

  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8 space-y-10 min-h-[70vh]">
      <div className="border-b border-[#111111]/15 pb-8 text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
          Client Care
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#111111]">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-[#292929]/80 max-w-xl mx-auto">
          Everything you need to know about sizing, pan-India delivery, returns and exchanges, payments, and the Privilege Club.
        </p>
      </div>

      {/* Category filter bar */}
      <div
        role="tablist"
        aria-label="FAQ categories"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {(['All', ...FAQ_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`border px-4 py-2 text-[11px] uppercase tracking-[0.16em] cursor-pointer luxury-transition ${
                active
                  ? 'border-[#111111] bg-[#111111] text-[#F6F2EA]'
                  : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#6E5221]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Accordion groups */}
      <div className="space-y-10">
        {grouped.map((group) => (
          <section key={group.category} className="space-y-3">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111111] border-b border-[#111111]/12 pb-2">
              {group.category}
            </h2>
            <div className="divide-y divide-[#111111]/12 border-b border-[#111111]/12">
              {group.questions.map((faq) => {
                const isOpen = openId === faq.id;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer group"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#111111] group-hover:text-[#6E5221] luxury-transition">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#6E5221] shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        className="pb-5 pr-6 text-sm text-[#292929]/85 leading-relaxed whitespace-pre-line animate-vv-fade"
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Help CTA */}
      <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-[#6E5221] font-medium">
            Still Have Questions?
          </p>
          <h3 className="font-editorial text-2xl font-medium text-[#111111]">
            Speak directly with our team
          </h3>
          <p className="text-xs sm:text-sm text-[#292929]/75">
            {settings.serviceHours} · {settings.responseTime}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          {cleanWa && (
            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                'Hi VALOREVITAE, I have a question from the FAQ page.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#111111] px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Us
            </a>
          )}
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="border border-[#111111]/30 px-6 py-3 text-xs uppercase tracking-[0.18em] text-[#111111] hover:border-[#6E5221] hover:text-[#6E5221] cursor-pointer luxury-transition"
          >
            Contact Page
          </button>
        </div>
      </div>
    </div>
  );
}
