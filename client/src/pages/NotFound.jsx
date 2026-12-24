import { Link } from 'react-router'
import { PageHeader } from '../components/ui.jsx'

export default function NotFound() {
  return (
    <div>
      <p className="gradient-text animate-float text-8xl font-bold" aria-hidden="true">404</p>
      <PageHeader title="Page not found">That address doesn’t match any page.</PageHeader>
      <Link to="/" className="btn btn-primary">Back to Home</Link>
    </div>
  )
}
