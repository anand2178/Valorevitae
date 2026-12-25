import { Instagram } from 'lucide-react';
import { AppRoute, SiteSettings } from '../types';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { getInstagramUrl } from '../lib/socialLinks';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#111111] text-[#F6F2EA] border-t border-[#D4B77E]/30 pb-20 sm:pb-16">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark variant="monogram" className="h-10 w-10" />
              <BrandMark variant="wordmark" className="text-lg text-[#D4B77E]" />
            </div>
            <p className="text-sm text-[#F6F2EA]/80 leading-relaxed max-w-xs">
              Luxury menswear and womenswear shaped with quiet tailoring and composed palettes—expanding soon with Perfumes, Handbags &amp; Accessories.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={getInstagramUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#D4B77E] hover:text-[#F6F2EA] luxury-transition"
              >
                <Instagram className="h-4 w-4" />
                Instagram
              </a>
              <PWAInstallButton variant="dark" />
            </div>
          </div>

          {/* Collections */}
          <div>
            <h2 className="text-xs uppercase tracking-[0.18em] text-[#D4B77E] mb-4 font-medium">
              Collections
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F6F2EA]/75">
              <li>
                <button
                  onClick={() => onNavigate('men')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Men&apos;s Collection
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('women-exclusive')}
                  className="hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  Women&apos;s Collection
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('new-arrivals')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('collections')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Signature Collection
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('membership')}
                  className="hover:text-[#C5A46D] cursor-pointer luxury-transition"
                >
                  Privilege Membership
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('home');
                    window.setTimeout(() => {
                      document
                        .getElementById('upcoming-collections')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }, 120);
                  }}
                  className="hover:text-[#D4B77E] cursor-pointer luxury-transition text-left"
                >
                  Upcoming Maison Lines
                </button>
              </li>
            </ul>
          </div>

          {/* House */}
          <div>
            <h2 className="text-xs uppercase tracking-[0.18em] text-[#D4B77E] mb-4 font-medium">
              The House
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F6F2EA]/75">
              <li>
                <button
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Our Story
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('track-order')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('faq')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('account')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  My Account
                </button>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h2 className="text-xs uppercase tracking-[0.18em] text-[#D4B77E] mb-4 font-medium">
              Client Care &amp; Policies
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F6F2EA]/75">
              <li>
                <button
                  onClick={() => onNavigate('shipping')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('returns')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('terms')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Business details block (editable in Admin Settings) */}
        <div className="mt-12 pt-8 border-t border-[#D4B77E]/25">
          <h2 className="text-xs uppercase tracking-[0.18em] text-[#D4B77E] mb-4 font-medium">
            Business Details
          </h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4 text-xs text-[#F6F2EA]/80 leading-relaxed">
            <div>
              <p className="text-[#F6F2EA]/55 uppercase tracking-[0.12em] text-[10px] mb-1">
                Registered Name &amp; Address
              </p>
              <p className="font-medium text-[#F6F2EA]">
                {settings.businessName || 'VALOREVITAE'}
              </p>
              {settings.businessAddress && (
                <p className="mt-0.5 whitespace-pre-line">{settings.businessAddress}</p>
              )}
              {settings.gstNumber && settings.gstNumber.trim() && (
                <p className="mt-1.5 text-[#D4B77E] tabular-nums">
                  GSTIN: {settings.gstNumber.trim()}
                </p>
              )}
            </div>
            <div>
              <p className="text-[#F6F2EA]/55 uppercase tracking-[0.12em] text-[10px] mb-1">
                WhatsApp
              </p>
              {settings.whatsappNumber ? (
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F6F2EA] hover:text-[#D4B77E] underline luxury-transition tabular-nums"
                >
                  {settings.whatsappNumber}
                </a>
              ) : (
                <span>—</span>
              )}
            </div>
            <div>
              <p className="text-[#F6F2EA]/55 uppercase tracking-[0.12em] text-[10px] mb-1">
                Email
              </p>
              {settings.businessEmail ? (
                <a
                  href={`mailto:${settings.businessEmail}`}
                  className="text-[#F6F2EA] hover:text-[#D4B77E] underline luxury-transition break-all"
                >
                  {settings.businessEmail}
                </a>
              ) : (
                <span>—</span>
              )}
            </div>
            <div>
              <p className="text-[#F6F2EA]/55 uppercase tracking-[0.12em] text-[10px] mb-1">
                Working Hours &amp; Response Time
              </p>
              <p className="text-[#F6F2EA]">{settings.serviceHours}</p>
              {settings.responseTime && (
                <p className="mt-0.5 text-[#F6F2EA]/75">
                  Typical reply: {settings.responseTime}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#F6F2EA]/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#F6F2EA]/75 text-center">
          <p>© {new Date().getFullYear()} {settings.businessName || 'VALOREVITAE'}. All rights reserved.</p>
          <p className="tracking-[0.08em] text-[#F6F2EA]/80">
            Accepted Payments: UPI · Debit Card (Manual) · Credit Card (Manual) · Net Banking (Manual) · Wallets (Manual)
            {settings.codEnabled ? ' · COD' : ''}
          </p>
          <p className="tracking-[0.14em] uppercase">
            Elevate Your Presence. Define Your Value.
          </p>
        </div>
      </div>
    </footer>
  );
}
