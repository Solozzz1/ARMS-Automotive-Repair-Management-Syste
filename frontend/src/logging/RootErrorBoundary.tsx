import { Component, type ErrorInfo, type ReactNode } from 'react'
import { armsLogger } from './armsLogger'

type Props = { children: ReactNode }

type State = { error: Error | null }

export class RootErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    armsLogger.error('React error boundary', error.message, info.componentStack)
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div style={{ padding: '1.25rem', fontFamily: 'system-ui, sans-serif' }}>
          <h1 style={{ marginTop: 0 }}>Something went wrong</h1>
          <p>The UI hit an unexpected error. Details are in the browser console (ARMS logger).</p>
          <pre
            style={{
              padding: '0.75rem',
              background: '#f4f4f5',
              borderRadius: 6,
              overflow: 'auto',
            }}
          >
            {this.state.error.message}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}
