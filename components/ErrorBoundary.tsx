
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center animate-in fade-in zoom-in duration-300">
          <div className="bg-white p-10 rounded-[32px] shadow-2xl max-w-md border border-slate-100">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={32} />
            </div>
            <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight mb-2">System Paused</h1>
            <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed">
              The application encountered an unexpected state. This is a safety halt to protect data integrity.
            </p>
            <div className="p-4 bg-slate-50 rounded-xl mb-6 text-left border border-slate-200">
                <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Error Diagnostics</p>
                <p className="text-[11px] font-mono text-rose-600 break-all font-bold">{this.state.error?.message || 'Unknown Error'}</p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center shadow-xl shadow-indigo-200"
            >
              <RefreshCw size={16} className="mr-2" /> Reload Interface
            </button>
          </div>
          <p className="mt-8 text-[10px] font-black text-slate-300 uppercase tracking-widest">
            Urban Housing Hub • 24/7 Operations Monitor
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}
