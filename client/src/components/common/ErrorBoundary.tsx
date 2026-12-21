import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Copy, Check } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  onClose?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  copied: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    copied: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, copied: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  private handleCopy = () => {
    if (this.state.error) {
      navigator.clipboard.writeText(`${this.state.error.name}: ${this.state.error.message}\n${this.state.error.stack || ''}`);
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="crm-modal-backdrop p-4 font-sans">
          <div className="crm-modal-shell max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-base text-ink">
                  {this.props.fallbackTitle || 'Помилка відображення модуля'}
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Сталася непередбачена помилка інтерфейсу. Усі дані в базі збережені.
                </p>
              </div>
            </div>

            {this.state.error && (
              <div className="bg-subtle rounded-xl p-3 border border-line font-mono text-[11px] text-rose-600 dark:text-rose-400 overflow-x-auto max-h-36">
                <p className="font-semibold">{this.state.error.name}: {this.state.error.message}</p>
                {this.state.error.stack && (
                  <p className="text-ink-muted mt-1 whitespace-pre-wrap text-[10px]">
                    {this.state.error.stack.split('\n').slice(0, 4).join('\n')}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleCopy}
                className="crm-btn-secondary h-8 text-xs"
              >
                {this.state.copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{this.state.copied ? 'Скопійовано' : 'Скопіювати'}</span>
              </button>

              <div className="flex items-center gap-2">
                {this.props.onClose && (
                  <button
                    type="button"
                    onClick={this.props.onClose}
                    className="crm-btn-secondary h-8 text-xs"
                  >
                    Закрити
                  </button>
                )}
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="crm-btn-primary h-8 text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Спробувати знову</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
