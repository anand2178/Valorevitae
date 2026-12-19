import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('VALOREVITAE runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F2EA] text-[#111111] flex items-center justify-center px-6">
          <div className="max-w-md border border-[#111111]/20 bg-white/80 p-8 text-center space-y-4">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#7A5E2C]">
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
              onClick={() => window.location.reload()}
              className="bg-[#111111] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] cursor-pointer luxury-transition"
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
