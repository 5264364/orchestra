import React, { ErrorInfo, ReactNode } from 'react';
import { Icon } from './Icons.tsx';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D1117] flex items-center justify-center p-4">
          <div className="bg-[#161B22] border border-gray-800 rounded-xl p-8 max-w-md text-center shadow-2xl">
            <div className="bg-red-900/20 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Icon name="x" className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-xl font-bold text-white mb-2">Something went wrong</h1>
            <p className="text-gray-400 text-sm mb-6">
              The application encountered an unexpected error. We've logged this issue.
            </p>
            {this.state.error && (
                <div className="bg-black/30 p-3 rounded-md text-left mb-6 overflow-auto max-h-32">
                    <code className="text-xs text-red-300 font-mono">{this.state.error.message}</code>
                </div>
            )}
            <button
              onClick={this.handleReload}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}