import { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const baseClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 border border-[#C5A46D]/60 bg-transparent px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#D4B77E] hover:bg-[#C5A46D] hover:text-[#111111] whitespace-nowrap shrink-0 cursor-pointer luxury-transition'
      : 'inline-flex items-center gap-2 border border-[#111111]/30 bg-transparent px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#111111] hover:bg-[#111111] hover:text-[#F6F2EA] whitespace-nowrap shrink-0 cursor-pointer luxury-transition';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={baseClass}>
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install VALOREVITAE App"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-sm border border-[#C5A46D]/45 bg-[#F6F2EA] p-6 text-[#111111] shadow-2xl text-left">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install instructions"
              className="absolute right-4 top-4 p-1 text-[#111111]/70 hover:text-[#111111] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <Smartphone className="h-6 w-6 text-[#6E5221] mb-3" />
            <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
              Install VALOREVITAE
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-medium">
              Add to Your Home Screen
            </h2>
            {isIOS ? (
              <ol className="mt-3 space-y-2 text-xs text-[#292929]/80 leading-relaxed list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch VALOREVITAE like a native app.</li>
              </ol>
            ) : (
              <p className="mt-3 text-xs text-[#292929]/80 leading-relaxed">
                Open your browser menu (⋮ or address bar install icon) and select <strong>Install VALOREVITAE</strong> or <strong>Add to Home Screen</strong> for instant full-screen access.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full bg-[#111111] py-2.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-5 z-50 flex items-center gap-2 border border-[#C5A46D]/60 bg-[#111111] px-4 py-2 text-xs text-[#F6F2EA] shadow-xl"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#D4B77E]" />
      <span>Offline Mode — Browsing cached collection</span>
    </div>
  );
}
