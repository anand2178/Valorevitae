import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

const RECOVERY_STORAGE_KEY = 'vv_stale_module_reload_at';
const RECOVERY_COOLDOWN_MS = 15_000;

function isStaleModuleError(error: Error): boolean {
  const message = `${error?.name ?? ''} ${error?.message ?? ''}`;
  return /Invalid hook call|reading '(?:useState|useEffect|useContext|useMemo|useRef|useCallback)'|Outdated Optimize Dep|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    message
  );
}

function tryAutoRecover(): boolean {
  try {
    const lastAttempt = Number(window.sessionStorage.getItem(RECOVERY_STORAGE_KEY) || '0');
    if (Date.now() - lastAttempt > RECOVERY_COOLDOWN_MS) {
      window.sessionStorage.setItem(RECOVERY_STORAGE_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage access errors and fall back to manual reload UI.
  }
  return false;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isStaleModuleError(error) && tryAutoRecover()) {
      return;
    }
    console.error('VALOREVITAE runtime error:', error, info);
  }

  private handleManualReload = () => {
    try {
      window.sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F2EA] text-[#111111] flex items-center justify-center px-6">
          <div className="max-w-md border border-[#111111]/15 bg-[#ECE6DA]/60 p-8 text-center space-y-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
              VALOREVITAE Atelier
            </p>
            <h1 className="font-editorial text-3xl font-medium">
              Something went wrong
            </h1>
            <p className="text-sm text-[#292929]/75 leading-relaxed">
              We encountered an unexpected display issue. Please reload the page to restore your session.
            </p>
            <button
              type="button"
              onClick={this.handleManualReload}
              className="bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#C5A46D] hover:text-[#111111] cursor-pointer luxury-transition"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
