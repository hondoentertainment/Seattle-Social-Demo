import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { COPY } from '../copy';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Production-grade error boundary: catches React render errors and reports them.
 * Optionally report to an external service (e.g. onError → Sentry).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
    if (typeof window !== 'undefined' && window.console?.error) {
      console.error('ErrorBoundary caught:', error, errorInfo);
    }
  }

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="min-h-[40vh] flex items-center justify-center p-8 bg-slate-950 text-slate-200">
          <div className="max-w-md text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center">
              <i className="fas fa-exclamation-triangle text-2xl text-red-400" aria-hidden />
            </div>
            <h2 className="text-xl font-bold text-white">{COPY.somethingWrong}</h2>
            <p className="text-slate-400 text-sm">
              {COPY.tryAgainBody}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-6 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 transition-colors"
            >
              {COPY.tryAgain}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
