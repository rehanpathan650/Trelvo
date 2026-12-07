import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Hook a real error tracker (Sentry etc.) in here.
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
        <p className="eyebrow">Unexpected error</p>
        <h1 className="mt-3 text-3xl">Something went wrong on this page.</h1>
        <p className="mt-4 max-w-md text-muted">
          Something broke while rendering this page. Reloading usually fixes it. If it keeps happening, let us know.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-8 h-11 rounded-lg bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover"
        >
          Reload the page
        </button>
      </div>
    );
  }
}
