import { Cases } from './components/Data'
import './style.css'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { TooltipProvider } from '@/components/ui/tooltip'
import Shell from './Shell'
import { lazy } from 'react'
const Volcanoes = lazy(() => import('./pages/Volcanoes'))
const Atlas = lazy(() => import('./pages/Atlas'))
const Exposure = lazy(() => import('./pages/Exposure'))
const Targets = lazy(() => import('./pages/Targets'))
const Messages = lazy(() => import('./pages/Messages'))
const Readiness = lazy(() => import('./pages/Readiness'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const About = lazy(() => import('./pages/About'))
const Facts = lazy(() => import('./pages/Facts'))
const Education = lazy(() => import('./pages/Education'))
const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60000, retry: false } } })
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <Routes>
            <Route element={<Shell />}>
              {import.meta.env.DEV && <Route path="dev/komponen" element={<Cases />} />}
              <Route path="gunung-api" element={<Volcanoes />} />
              <Route path="gunung-api/:kode" element={<Volcanoes />} />
              <Route path="peta" element={<Atlas />} />
              <Route path="publik" element={<Atlas />} />
              <Route path="analisis/:kode" element={<Exposure />} />
              <Route path="sasaran/:kode" element={<Targets />} />
              <Route path="pesan" element={<Messages />} />
              <Route path="kesiapan" element={<Readiness />} />
              <Route path="/" element={<Dashboard />} />
              <Route path="tentang" element={<About />} />
              <Route path="cek-fakta" element={<Facts />} />
              <Route path="edukasi" element={<Education />} />
              <Route path="*" element={<h1>Halaman tidak ditemukan</h1>} />
            </Route>
          </Routes>
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  </BrowserRouter>,
)
