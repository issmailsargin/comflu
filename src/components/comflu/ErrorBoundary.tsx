import React, { Component } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  declare setState: (
    partialState:
      | Partial<ErrorBoundaryState>
      | ((prevState: Readonly<ErrorBoundaryState>) => Partial<ErrorBoundaryState> | null),
    callback?: () => void
  ) => void;

  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[Comflu ErrorBoundary]', error);
    }
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center bg-[#F8FAFC] p-6">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-base font-bold text-slate-950">
              Comflu View Recovered
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Tap below to restore the discovery feed right where you left off.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="mt-5 inline-flex h-11 min-h-[44px] w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 text-xs font-semibold text-white transition-colors hover:bg-blue-600 active:scale-[0.99]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Return to Feed</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
