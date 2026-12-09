"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  body?: string;
  reloadLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="paper-card rounded-2xl border border-amber-300 bg-[#FFFBEB] p-6 text-sm text-[#78350F]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#92400E]">
                {this.props.title ??
                  "Something went wrong displaying this section"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed">
                {this.props.body ??
                  "Please reset this panel to continue working with your document."}
              </p>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="btn-navy mt-3 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{this.props.reloadLabel ?? "Reload Panel"}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
