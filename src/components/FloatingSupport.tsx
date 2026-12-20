import { MessageCircle } from 'lucide-react';
import { SiteSettings } from '../types';

interface FloatingSupportProps {
  settings: SiteSettings;
  onNavigateContact: () => void;
}

export function FloatingSupport({ settings, onNavigateContact }: FloatingSupportProps) {
  const cleanWhatsapp = settings.whatsappNumber.replace(/[^\d]/g, '');
  const prefilled = encodeURIComponent(
    'Hello VALOREVITAE, I would like to know more about your collection.'
  );

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {cleanWhatsapp ? (
        <a
          href={`https://wa.me/${cleanWhatsapp}?text=${prefilled}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp VALOREVITAE support"
          className="flex h-12 w-12 sm:h-12 sm:w-auto sm:px-4 items-center justify-center gap-2 bg-[#111111] text-[#C5A46D] border border-[#C5A46D] shadow-xl hover:bg-[#C5A46D] hover:text-[#111111] luxury-transition whitespace-nowrap"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline text-[11px] uppercase tracking-[0.16em] font-medium">
            WhatsApp
          </span>
        </a>
      ) : (
        <button
          onClick={onNavigateContact}
          aria-label="WhatsApp support details"
          title="Configure WhatsApp number in Admin Dashboard"
          className="flex h-12 w-12 sm:h-12 sm:w-auto sm:px-4 items-center justify-center gap-2 bg-[#111111] text-[#C5A46D] border border-[#C5A46D] shadow-xl hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition whitespace-nowrap"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline text-[11px] uppercase tracking-[0.16em] font-medium">
            WhatsApp
          </span>
        </button>
      )}
    </div>
  );
}

