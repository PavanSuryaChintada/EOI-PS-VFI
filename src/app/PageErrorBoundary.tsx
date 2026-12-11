import { Component, type ReactNode } from 'react'

type Props = { title: string; body: string; reload: string; home: string; children: ReactNode }

/** Keeps the header, navigation and footer on screen when one page fails (render error or a chunk that cannot load). */
export class PageErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Page failed to render', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section className="error-state" role="alert" style={{ marginTop: 'var(--space-6)' }}>
        <h1>{this.props.title}</h1>
        <p>{this.props.body}</p>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            {this.props.reload}
          </button>
          <a className="btn btn--secondary" href="/">
            {this.props.home}
          </a>
        </div>
      </section>
    )
  }
}
