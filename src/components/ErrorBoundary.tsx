import { report } from '../lib/report'
import { Component, type ReactNode } from 'react'
import { buttonClass } from './ui'

/** Last line of defence: a failed lazy chunk or render error shows a way out, never a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { report(error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="mx-auto max-w-md space-y-4 p-8 text-center">
        <h1 className="text-title1">Something went wrong</h1>
        <p className="text-body text-label-2">The page could not load. Check your connection and try again.</p>
        <div className="flex justify-center gap-3">
          <button type="button" className={buttonClass('primary')} onClick={() => location.reload()}>Reload</button>
          <a className={buttonClass('secondary')} href="/">Home</a>
        </div>
      </main>
    )
  }
}
