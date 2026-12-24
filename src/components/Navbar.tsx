import { useState } from 'react';
import {
  Crown,
  Heart,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AppRoute, SiteSettings } from '../types';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  currentRoute: AppRoute;
  settings: SiteSettings;
  cartCount: number;
  wishlistCount: number;
  isAdmin: boolean;
  isMember: boolean;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

export function Navbar({
  currentRoute,
  settings,
  cartCount,
  wishlistCount,
  isAdmin,
  isMember,
  isDarkMode,
  onToggleDarkMode,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navLinks: { label: string; route: AppRoute }[] = [
    { label: 'Men', route: 'men' },
    { label: 'Women', route: 'women-exclusive' },
    { label: 'New Arrivals', route: 'new-arrivals' },
    { label: 'Signature Collection', route: 'collections' },
    { label: 'Our Story', route: 'about' },
    { label: 'Contact', route: 'contact' },
  ];

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    setSearchOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement bar */}
      {settings.announcementText && (
        <div className="bg-[#111111] px-4 py-2 text-center text-xs tracking-[0.14em] text-[#F6F2EA]/95 uppercase">
          <span className="line-clamp-1">{settings.announcementText}</span>
        </div>
      )}

      {/* Main sticky navigation */}
      <div className="border-b border-[#111111]/12 bg-[#F6F2EA]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
          {/* Left: Mobile menu + Brand */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-1.5 text-[#111111] cursor-pointer shrink-0"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <button
              onClick={() => handleNav('home')}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer shrink-0"
              aria-label="VALOREVITAE Home"
            >
              <BrandMark variant="monogram" className="h-7 w-7 sm:h-8 sm:w-8" />
              <BrandMark
                variant="wordmark"
                className="text-sm sm:text-lg tracking-[0.14em] sm:tracking-[0.22em] text-[#111111]"
              />
            </button>
          </div>

          {/* Center: Clean single-line navigation */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
            {navLinks.map((link) => {
              const active = currentRoute === link.route;
              return (
                <button
                  key={link.route}
                  onClick={() => handleNav(link.route)}
                  className={`whitespace-nowrap shrink-0 text-[12px] uppercase tracking-[0.16em] cursor-pointer luxury-transition pb-0.5 ${
                    active
                      ? 'text-[#111111] border-b border-[#111111] font-medium'
                      : 'text-[#292929]/80 hover:text-[#111111]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Functional icons */}
          <div className="flex items-center gap-0.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDarkMode}
              title={isDarkMode ? 'Switch to light mode' : 'Night dark mode'}
              className="inline-flex items-center gap-1.5 border border-[#111111]/15 px-2 py-1.5 sm:px-2.5 sm:py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#111111] hover:border-[#C5A46D] hover:text-[#7A5E2C] cursor-pointer luxury-transition shrink-0"
            >
              {isDarkMode ? (
                <Sun className="h-[15px] w-[15px] text-[#D4B77E] shrink-0" />
              ) : (
                <Moon className="h-[15px] w-[15px] shrink-0" />
              )}
              <span className="hidden sm:inline lg:hidden xl:inline font-medium">
                {isDarkMode ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search collection"
              className="p-1.5 sm:p-2 text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              onClick={() => handleNav('membership')}
              aria-label="VALOREVITAE Privilege Membership"
              title="VALOREVITAE Privilege Membership"
              className="p-1.5 sm:p-2 text-[#7A5E2C] hover:text-[#111111] cursor-pointer luxury-transition relative"
            >
              <Crown className={`h-[19px] w-[19px] ${isMember ? 'fill-[#C5A46D]/30' : ''}`} />
            </button>

            <button
              onClick={() => handleNav('wishlist')}
              aria-label="Wishlist"
              className="hidden sm:flex relative p-2 text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#111111] text-[9px] text-[#F6F2EA] tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              onClick={() => handleNav('account')}
              aria-label="Account"
              className="hidden sm:flex p-2 text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
            >
              <User className="h-[18px] w-[18px]" />
            </button>

            {isAdmin && (
              <button
                onClick={() => handleNav('admin')}
                aria-label="Admin Dashboard"
                title="Admin Dashboard"
                className="hidden sm:flex p-2 text-[#7A5E2C] hover:text-[#111111] cursor-pointer luxury-transition"
              >
                <ShieldCheck className="h-[18px] w-[18px]" />
              </button>
            )}

            <button
              onClick={onOpenCart}
              aria-label="Open shopping bag"
              className="relative p-1.5 sm:p-2 text-[#111111] hover:text-[#7A5E2C] cursor-pointer luxury-transition"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#C5A46D] text-[9px] font-semibold text-[#111111] tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline search bar */}
        {searchOpen && (
          <div className="border-t border-[#111111]/10 bg-[#F6F2EA] px-4 py-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                onSearchSubmit();
              }}
              className="mx-auto flex max-w-2xl items-center gap-3"
            >
              <Search className="h-4 w-4 text-[#292929]/75 shrink-0" />
              <input
                type="text"
                autoFocus
                aria-label="Search collection"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search shirts, linen, heritage plaid..."
                className="flex-1 bg-transparent py-1.5 text-sm text-[#111111] placeholder:text-[#292929]/75 focus:outline-none"
              />
              <button
                type="submit"
                className="text-xs uppercase tracking-[0.16em] text-[#111111] hover:text-[#7A5E2C] cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-[#292929]/75 hover:text-[#111111] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-b border-[#111111]/15 bg-[#F6F2EA] px-6 py-6 shadow-xl">
          <nav className="flex flex-col space-y-4">
            <button
              onClick={() => handleNav('home')}
              className="text-left text-xs uppercase tracking-[0.18em] text-[#111111]"
            >
              Home
            </button>
            {navLinks.map((link) => (
              <button
                key={link.route}
                onClick={() => handleNav(link.route)}
                className="text-left text-xs uppercase tracking-[0.18em] text-[#111111]"
              >
                {link.label}
              </button>
            ))}
            <div className="h-px bg-[#111111]/10 my-1" />
            <button
              onClick={() => handleNav('membership')}
              className="flex items-center gap-2 text-left text-xs uppercase tracking-[0.18em] text-[#7A5E2C] font-medium"
            >
              <Crown className="h-4 w-4" />
              Privilege Membership (₹{settings.membershipPrice})
            </button>
            <button
              onClick={() => handleNav('wishlist')}
              className="flex items-center gap-2 text-left text-xs uppercase tracking-[0.18em] text-[#111111]"
            >
              <Heart className="h-4 w-4" />
              Wishlist ({wishlistCount})
            </button>
            <button
              onClick={() => handleNav('track-order')}
              className="text-left text-xs uppercase tracking-[0.18em] text-[#111111]"
            >
              Track Order
            </button>
            <button
              onClick={() => handleNav('account')}
              className="flex items-center gap-2 text-left text-xs uppercase tracking-[0.18em] text-[#111111]"
            >
              <User className="h-4 w-4" />
              Account
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="flex items-center gap-2 text-left text-xs uppercase tracking-[0.18em] text-[#7A5E2C] font-medium"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
            {isAdmin && (
              <button
                onClick={() => handleNav('admin')}
                className="flex items-center gap-2 text-left text-xs uppercase tracking-[0.18em] text-[#7A5E2C]"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
