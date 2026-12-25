import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { SiteSettings } from '../types';

interface FloatingSupportProps {
  settings: SiteSettings;
  onNavigateContact: () => void;
  hidden?: boolean;
  liftOnMobile?: boolean;
}

export function FloatingSupport({
  settings,
  onNavigateContact,
  hidden = false,
  liftOnMobile = false,
}: FloatingSupportProps) {
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const footerEl = document.querySelector('footer');
    if (!footerEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setFooterVisible(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: '0px 0px -16px 0px', threshold: 0.01 }
    );
    observer.observe(footerEl);
    return () => observer.disconnect();
  }, [hidden]);

  if (hidden) return null;

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^\d]/g, '');
  const prefilled = encodeURIComponent(
    'Hello VALOREVITAE, I would like to know more about your collection.'
  );

  const sharedClass =
    'flex h-9 w-9 sm:h-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-full bg-[#111111] text-[#D4B77E] border border-[#D4B77E]/80 shadow-md hover:bg-[#D4B77E] hover:text-[#111111] luxury-transition whitespace-nowrap cursor-pointer';

  return (
    <div
      className={`fixed right-3.5 z-20 transition-all duration-200 ${
        liftOnMobile ? 'bottom-20 md:bottom-4' : 'bottom-4'
      } ${footerVisible ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0'}`}
      aria-hidden={footerVisible}
    >
      {cleanWhatsapp ? (
        <a
          href={`https://wa.me/${cleanWhatsapp}?text=${prefilled}`}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={footerVisible ? -1 : 0}
          aria-label="WhatsApp VALOREVITAE support"
          className={sharedClass}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline text-[11px] uppercase tracking-[0.14em] font-medium">
            WhatsApp
          </span>
        </a>
      ) : (
        <button
          type="button"
          onClick={onNavigateContact}
          tabIndex={footerVisible ? -1 : 0}
          aria-label="WhatsApp support details"
          title="Configure WhatsApp number in Admin Dashboard"
          className={sharedClass}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline text-[11px] uppercase tracking-[0.14em] font-medium">
            WhatsApp
          </span>
        </button>
      )}
    </div>
  );
}
