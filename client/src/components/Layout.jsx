import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { motion, useScroll } from 'framer-motion'
import ErrorBoundary from './ErrorBoundary.jsx'
import { hasWebGL } from '../scene/webgl.js'

const CpuWorld = lazy(() => import('../scene/CpuWorld.jsx'))

// The background is decoration, so if it cannot start the page carries on without it.
class SceneGuard extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

const LINKS = [
  ['/', 'Home', 'M3 11l9-8 9 8M5 10v10h14V10'],
  ['/learn', 'Learn', 'M4 5h7v15H4zM13 5h7v15h-7z'],
  ['/algorithms', 'Algorithms', 'M4 6h16M4 12h10M4 18h13'],
  ['/simulator', 'Simulator', 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'],
  ['/processes', 'Processes', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ['/compare', 'Compare', 'M8 4v16M16 4v16M3 8h10M11 16h10'],
  ['/analytics', 'Analytics', 'M5 20V10M12 20V4M19 20v-7'],
  ['/history', 'History', 'M12 7v5l3 3M4 12a8 8 0 108-8 8 8 0 00-7 4M4 4v4h4'],
  ['/about', 'About', 'M12 11v6M12 7v1M12 3a9 9 0 100 18 9 9 0 000-18'],
]

const Icon = ({ path }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d={path} />
  </svg>
)

const Brand = () => (
  <span className="font-heading text-lg font-bold">Core<span className="gradient-text">Verse</span> 3D</span>
)

const linkClass = ({ isActive }) =>
  `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm whitespace-nowrap transition duration-200 ${isActive ? 'bg-linear-to-r from-coral to-rose text-bg shadow-md shadow-coral/25' : 'text-slate-400 hover:translate-x-0.5 hover:bg-electric/10 hover:text-ink'}`

// The CPU scene and the scroll progress bar, shared by all pages.
function Backdrop() {
  const { pathname } = useLocation()
  const { scrollYProgress } = useScroll()
  const [webgl] = useState(hasWebGL)
  return (
    <>
      <div className="hw-world" aria-hidden="true">
        {/* Home and Simulator show their own processor. */}
        {webgl && pathname !== '/' && pathname !== '/simulator' && (
          <SceneGuard>
            <Suspense fallback={null}>
              <CpuWorld route={pathname} />
            </Suspense>
          </SceneGuard>
        )}
      </div>
      <motion.div className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-linear-to-r from-coral via-lavender to-crystal" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
    </>
  )
}

function Page() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <motion.div key={pathname} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
      <ErrorBoundary>
        <Suspense fallback={<p className="p-8 text-slate-400">Loading…</p>}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
    </motion.div>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  if (pathname === '/') {
    return (
      <>
        <Backdrop />
        <header className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-8">
          <div className="flex w-full items-center justify-between gap-3 xl:w-auto">
            <Link to="/"><Brand /></Link>
          </div>
          <nav className="flex w-full gap-1 overflow-x-auto xl:w-auto" aria-label="Main">
            {LINKS.slice(1).map(([to, label]) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
          </nav>
        </header>
        <main><Page /></main>
      </>
    )
  }

  return (
    <div className="md:flex">
      <Backdrop />
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/10 bg-bg px-4 py-3 md:hidden">
        <Link to="/"><Brand /></Link>
        <div className="flex gap-2">
          <button className="btn" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
        </div>
      </div>
      <aside
        className={`${open ? 'block' : 'hidden'} fixed inset-x-0 z-30 border-b border-ink/10 bg-surface p-3 md:sticky md:top-0 md:block md:h-screen md:shrink-0 md:border-r md:border-b-0 ${collapsed ? 'md:w-17' : 'md:w-56'}`}
      >
        <div className="mb-4 hidden items-center justify-between md:flex">
          {!collapsed && <Link to="/"><Brand /></Link>}
          <button className="btn px-3" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? '»' : '«'}
          </button>
        </div>
        <nav className="space-y-1" aria-label="Main">
          {LINKS.map(([to, label, path]) => (
            <NavLink key={to} to={to} end={to === '/'} className={linkClass} title={label}>
              <Icon path={path} />
              <span className={collapsed ? 'md:sr-only' : ''}>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 grow p-4 md:p-8"><Page /></main>
    </div>
  )
}
