import { Component, type ReactNode, type ErrorInfo } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary]", error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-cosmic-terracotta/30 bg-cosmic-terracotta/5 p-8 text-center">
          <div className="mb-3 text-3xl">⚠️</div>
          <p className="mb-1 font-orbitron text-sm font-bold text-cosmic-text">
            Something went wrong
          </p>
          <p className="mb-4 text-xs text-cosmic-text/50 max-w-xs">
            {this.state.error?.message || "The game encountered an unexpected error."}
          </p>
          <button
            onClick={this.handleRetry}
            className="rounded-xl border border-cosmic-gold/20 bg-cosmic-gold/10 px-4 py-2 text-[10px] font-mono tracking-wider text-cosmic-gold transition-colors hover:bg-cosmic-gold/20"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}