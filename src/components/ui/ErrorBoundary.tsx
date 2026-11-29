import { Component, ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Unexpected application error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("SetLog ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            backgroundColor: "var(--bg)",
            color: "var(--text)"
          }}
        >
          <div className="sl-card sl-card--raised" style={{ maxWidth: 420, gap: 16 }}>
            <h1 className="text-title weight-bold" style={{ margin: 0 }}>
              Something went wrong
            </h1>
            <p className="text-body" style={{ margin: 0, color: "var(--text-muted)" }}>
              {this.state.message}
            </p>
            <button
              type="button"
              className="sl-btn sl-btn--primary"
              onClick={() => window.location.reload()}
            >
              Reload SetLog
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
