import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  reset = () => {
    localStorage.removeItem('coreverse')
    window.location.assign('/')
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="glass m-4 p-6" role="alert">
        <h1 className="text-2xl font-bold">This page hit a problem</h1>
        <p className="mt-2 text-slate-400">
          Reload to try again. If it keeps happening, reset the app. Resetting erases the workload and the simulations saved in this browser, not those in the database.
        </p>
        <div className="mt-4 flex gap-2">
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <button className="btn" onClick={this.reset}>Reset app data</button>
        </div>
      </div>
    )
  }
}
