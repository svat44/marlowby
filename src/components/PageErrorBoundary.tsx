import { Component, type ReactNode } from 'react'

/** If one page fails to render, the navigation and footer stay usable instead of the whole site going blank. */
export default class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="page-error">
        <h1>This page didn’t load.</h1>
        <p>Reload to try again, or choose another page from the menu.</p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
      </section>
    )
  }
}
