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
  if (hidden) return null;

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^\d]/g, '');
  const prefilled = encodeURIComponent(
    'Hello VALOREVITAE, I would like to know more about your collection.'
  );

  const sharedClass =
    'flex h-11 w-11 sm:h-10 sm:w-auto sm:px-3.5 items-center justify-center gap-2 bg-[#111111] text-[#D4B77E] border border-[#D4B77E] shadow-lg hover:bg-[#D4B77E] hover:text-[#111111] luxury-transition whitespace-nowrap cursor-pointer';

  return (
    <div className={`fixed right-4 z-40 ${liftOnMobile ? 'bottom-20 md:bottom-4' : 'bottom-4'}`}>
      {cleanWhatsapp ? (
        <a
          href={`https://wa.me/${cleanWhatsapp}?text=${prefilled}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp VALOREVITAE support"
          className={sharedClass}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline text-xs uppercase tracking-[0.14em] font-medium">
            WhatsApp
          </span>
        </a>
      ) : (
        <button
          type="button"
          onClick={onNavigateContact}
          aria-label="WhatsApp support details"
          title="Configure WhatsApp number in Admin Dashboard"
          className={sharedClass}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline text-xs uppercase tracking-[0.14em] font-medium">
            WhatsApp
          </span>
        </button>
      )}
    </div>
  );
}
