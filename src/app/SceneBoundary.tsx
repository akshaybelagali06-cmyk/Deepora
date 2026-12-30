import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
  onFail: () => void
}

/** If the 3D scene breaks, the visitor gets the readable page, not a blank one. */
export class SceneBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The 3D scene stopped.', error, info.componentStack)
    this.props.onFail()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
