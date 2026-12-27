import { Component, type ReactNode } from "react";

// Do not render the exception, component state, pasted text or diagnostic payloads.
export class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="wrap">
        <div className="card empty">
          <h1>Overlap couldn’t open this view</h1>
          <p role="alert">
            Reload to try again. Reloading leaves saved data intact. Unsaved changes may be lost.
          </p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            Reload Overlap
          </button>
        </div>
      </main>
    );
  }
}
