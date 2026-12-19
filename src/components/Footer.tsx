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
    <footer className="bg-[#111111] text-[#F6F2EA] border-t border-[#C5A46D]/25">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark variant="monogram" className="h-10 w-10" />
              <BrandMark variant="wordmark" className="text-lg text-[#C5A46D]" />
            </div>
            <p className="text-sm text-[#F6F2EA]/70 leading-relaxed max-w-xs">
              Elevate your presence. Define your value. VALOREVITAE offers luxury outfits designed to make every customer feel truly elevated—soon expanding into Perfumes, Handbags &amp; Accessories.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={getInstagramUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C5A46D] hover:text-[#F6F2EA] luxury-transition"
              >
                <Instagram className="h-4 w-4" />
                Instagram
              </a>
              <PWAInstallButton variant="dark" />
            </div>
          </div>

          {/* Collections */}
          <div>
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C5A46D] mb-4">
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
                  Woman · Coming Soon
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
                  className="hover:text-[#C5A46D] cursor-pointer luxury-transition text-left"
                >
                  Perfumes, Handbags &amp; Accessories · Soon
                </button>
              </li>
            </ul>
          </div>

          {/* House */}
          <div>
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C5A46D] mb-4">
              The House
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F6F2EA]/75">
              <li>
                <button
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#F6F2EA] cursor-pointer luxury-transition"
                >
                  About Us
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
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-[#C5A46D] mb-4">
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

        <div className="mt-12 pt-8 border-t border-[#F6F2EA]/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#F6F2EA]/75 text-center">
          <p>© {new Date().getFullYear()} VALOREVITAE. All rights reserved.</p>
          <p className="tracking-[0.1em] text-[#F6F2EA]/80">
            Accepted Payments: UPI · Debit Card · Credit Card · Net Banking · Wallets · COD
          </p>
          <p className="tracking-[0.14em] uppercase">
            Elevate Your Presence. Define Your Value.
          </p>
        </div>
      </div>
    </footer>
  );
}
