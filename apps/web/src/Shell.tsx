import { Tour } from './components/Tour'
import { DataFooter } from './components/Data'
import { useEffect, useState, Suspense } from 'react'
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  MapPinned,
  Mountain,
  Users,
  RadioTower,
  MessageSquareText,
  ClipboardCheck,
  ShieldCheck,
  BookOpen,
  Info,
  PanelLeft,
  Search,
  Sun,
  Moon,
  Play,
  ChevronRight,
  Menu,
  type LucideIcon,
} from 'lucide-react'
import { DataContext, useSnapshot } from '@/lib/api/client'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from './components/ui/avatar'
import { Button } from './components/ui/button'
import { Sheet, SheetContent, SheetTitle } from './components/ui/sheet'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
} from './components/ui/command'
import { Toaster } from './components/ui/sonner'
import { Skeleton } from './components/ui/skeleton'
import { motion, useReducedMotion } from 'motion/react'
const groups: Record<string, [string, string, LucideIcon][]> = {
  Overview: [
    ['/', 'Beranda', LayoutDashboard],
    ['/peta', 'Peta', MapPinned],
  ],
  Pantauan: [
    ['/gunung-api', 'Gunung Api', Mountain],
  ],
  Analisis: [
    ['/analisis/MER', 'Keterpaparan', Users],
    ['/sasaran/MER', 'Zona & BTS', RadioTower],
    ['/pesan', 'Pesan CAP', MessageSquareText],
    ['/kesiapan', 'Kesiapan', ClipboardCheck],
    ['/cek-fakta', 'Cek Fakta', ShieldCheck],
  ],
  Sistem: [
    ['/edukasi', 'Edukasi', BookOpen],
    ['/tentang', 'Tentang', Info],
  ],
}
function Nav({ small, close }: { small: boolean; close?: () => void }) {
  return (
    <div className="edge-y nav-scroll flex h-full flex-col overflow-y-auto px-3 pb-3">
      <Link to="/" onClick={close} className="flex gap-2.5 items-center h-18 shrink-0 px-1">
        <img src="/geo.svg" width="34" alt="GEOREACH" />
        {!small && (
          <div>
            <b className="text-base tracking-tight">
              GEO<span className="text-magma">REACH</span>
            </b>
            <p className="text-[10px] text-muted-foreground">Simulasi informasi gunung api</p>
          </div>
        )}
      </Link>
      <nav className="flex-1 space-y-3">
        {Object.entries(groups).map(([name, items]) => (
          <div key={name} className="space-y-0.5">
            {!small ? <p className="eyebrow px-3 pb-1">{name}</p> : <hr />}
            {items.map(([url, label, Icon]) => (
              <NavLink
                key={url}
                onClick={close}
                to={url}
                title={label} aria-label={label}
                className={cn('navlink', small && 'justify-center px-0')}
              >
                <Icon size={17} />
                {!small && label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-5 border-t flex items-center gap-2 px-1 pt-3">
        <Avatar>
          <AvatarFallback className="bg-slate-800 text-white text-xs">GR</AvatarFallback>
        </Avatar>
        {!small && (
          <div>
            <b className="text-xs">GEOREACH</b>
            <p className="text-[11px] text-muted-foreground">Ruang simulasi • Indonesia</p>
          </div>
        )}
      </div>
    </div>
  )
}
export default function Shell() {
  const reduce = useReducedMotion()
  const { pathname } = useLocation(),
    navigate = useNavigate()
  const [small, collapse] = useState(() => localStorage.app_sidebar_collapsed === 'true'),
    [dark, theme] = useState(() => localStorage.theme === 'dark'),
    [drawer, open] = useState(false),
    [search, find] = useState(false)
  const { data, error, refetch } = useSnapshot()
  const name =
    Object.values(groups)
      .flat()
      .find(([p]) => p === pathname || (p !== '/' && pathname.startsWith(p + '/')))?.[1] ??
    'GEOREACH'
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = name + ' • GEOREACH'
  }, [pathname, name])
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        find(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          'sticky top-0 h-dvh hidden lg:block shrink-0 transition-all duration-200',
          small ? 'w-16' : 'w-64',
        )}
      >
        <Nav small={small} />
      </aside>
      <Sheet open={drawer} onOpenChange={open}>
        <SheetContent side="left" className="w-64 bg-muted">
          <SheetTitle className="sr-only">Menu utama</SheetTitle>
          <Nav small={false} close={() => open(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="flex h-14 items-center gap-2 px-2 sm:px-5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Buka menu"
            className="lg:hidden"
            onClick={() => open(true)}
          >
            <Menu />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ubah lebar menu"
            className="hidden lg:flex"
            onClick={() => {
              localStorage.app_sidebar_collapsed = String(!small)
              collapse(!small)
            }}
          >
            <PanelLeft />
          </Button>
          <span className="hidden sm:flex items-center gap-2 border-l pl-4 text-xs text-muted-foreground">
            GEOREACH <ChevronRight size={14} />
          </span>
          <b className="text-xs truncate">{name}</b>
          <Button
            onClick={() => find(true)}
            variant="outline"
            className="ml-auto rounded-full text-xs text-muted-foreground max-sm:p-2"
          >
            <Search />
            <span className="hidden sm:inline">Cari gunung api…</span>
            <kbd className="hidden md:inline border rounded px-1 ml-5">Ctrl K</kbd>
            <span className="sr-only">Cari</span>
          </Button>
          <Button
            size="sm"
            asChild
            className="rounded-full bg-slate-800 hover:bg-slate-700 text-white"
          >
            <Link to="/?demo=1" reloadDocument>
              <Play />
              Demo
            </Link>
          </Button>
          <Button variant="ghost" size="icon" aria-label="Ganti tema" aria-pressed={dark} onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </Button>
        </header>
        <CommandDialog
          open={search}
          onOpenChange={find}
          title="Cari gunung api"
          description="Pilih untuk membuka laporan"
        >
          <CommandInput placeholder="Nama, kode, atau provinsi…" />
          <CommandList>
            <CommandEmpty>Tidak ada hasil.</CommandEmpty>
            {data?.active.map((g) => (
              <CommandItem
                key={g.ga_code}
                onSelect={() => {
                  find(false)
                  navigate('/gunung-api/' + g.ga_code)
                }}
              >
                <Mountain />
                {g.ga_nama_gapi} · {g.ga_code} · {g.ga_prov_gapi}
              </CommandItem>
            ))}
          </CommandList>
        </CommandDialog>
        <main className="flex-1 min-w-0 bg-background rounded-tl-2xl sm:rounded-tl-3xl border-l border-t shadow-2xs">
          <div className="mx-auto flex min-h-dvh max-w-[1660px] flex-col p-4 sm:p-6 xl:p-7">
            {error ? (
              <div role="alert">
                Data tidak dapat dimuat. <Button onClick={() => refetch()}>Coba lagi</Button>
              </div>
            ) : !data ? (
              <Skeleton className="h-80" />
            ) : (
              <DataContext.Provider value={data}>
                <Tour />
                <motion.div
                  key={pathname}
                  initial={reduce ? false : { opacity: 0.7, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <Suspense fallback={<Skeleton className="h-80" />}>
                    <Outlet />
                  </Suspense>
                </motion.div>
                <DataFooter />
              </DataContext.Provider>
            )}
          </div>
        </main>
      </div>
      <Toaster theme={dark ? 'dark' : 'light'} />
    </div>
  )
}
