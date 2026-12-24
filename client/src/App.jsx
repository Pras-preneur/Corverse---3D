import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'

const Learn = lazy(() => import('./pages/Learn.jsx'))
const Algorithms = lazy(() => import('./pages/Algorithms.jsx'))
const AlgorithmDetail = lazy(() => import('./pages/AlgorithmDetail.jsx'))
const Simulator = lazy(() => import('./pages/Simulator.jsx'))
const Processes = lazy(() => import('./pages/Processes.jsx'))
const Compare = lazy(() => import('./pages/Compare.jsx'))
const Analytics = lazy(() => import('./pages/Analytics.jsx'))
const History = lazy(() => import('./pages/History.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="learn" element={<Learn />} />
        <Route path="algorithms" element={<Algorithms />} />
        <Route path="algorithms/:id" element={<AlgorithmDetail />} />
        <Route path="simulator" element={<Simulator />} />
        <Route path="processes" element={<Processes />} />
        <Route path="compare" element={<Compare />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="history" element={<History />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
