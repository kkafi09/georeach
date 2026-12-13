#!/usr/bin/env bun
// usage: COOLIFY_API_TOKEN=... DOCKERHUB_USERNAME=... bun scripts/coolify/provision.mjs [--apply] [--with-backend]
// tanpa --apply hanya membaca (dry-run). token tidak pernah dicetak.
const base = process.env.COOLIFY_URL ?? 'https://voyager-console.kafi.gg'
const token = process.env.COOLIFY_API_TOKEN
const hub = process.env.DOCKERHUB_USERNAME
const apply = process.argv.includes('--apply')
const withBackend = process.argv.includes('--with-backend')
if (!token || !hub) throw new Error('COOLIFY_API_TOKEN dan DOCKERHUB_USERNAME wajib')

const cfg = {
  project: 'georeach',
  env: 'development',
  feDomain: 'https://georeach.kafi.gg',
  beDomain: 'https://api-georeach.kafi.gg',
  beAlias: 'georeach-backend-dev',
}

async function api(method, path, body) {
  const res = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data).slice(0, 300)}`)
  return data
}
const log = (...a) => console.log(...a)
const act = async (label, fn) => {
  if (!apply) return log(`[dry-run] ${label}`)
  log(`[apply] ${label}`)
  return fn()
}

const servers = await api('GET', '/servers')
if (servers.length !== 1) throw new Error(`harus tepat 1 server, ditemukan ${servers.length}`)
const server = servers[0]
log('server:', server.name, server.uuid)

const projects = await api('GET', '/projects')
let project = projects.find((p) => p.name === cfg.project)
if (!project) project = await act(`buat project ${cfg.project}`, () => api('POST', '/projects', { name: cfg.project, description: 'GEOREACH (MAGMA API Hackathon 2026)' }))
log('project:', project?.uuid ?? '(akan dibuat)')

const envs = await api('GET', `/projects/${project.uuid}/environments`).catch(() => [])
if (!envs.some((e) => e.name === cfg.env)) {
  await act(`buat environment ${cfg.env}`, () => api('POST', `/projects/${project.uuid}/environments`, { name: cfg.env }))
}

const apps = await api('GET', '/applications')
const existing = (name) => apps.find((a) => a.name === name)

async function ensureApp({ name, image, port, domain, envs, alias, health }) {
  let a = existing(name)
  if (!a) {
    a = await act(`buat aplikasi ${name} (${image}:dev)`, () =>
      api('POST', '/applications/dockerimage', {
        project_uuid: project.uuid,
        server_uuid: server.uuid,
        environment_name: cfg.env,
        docker_registry_image_name: image,
        docker_registry_image_tag: 'dev',
        name,
        ports_exposes: String(port),
        domains: domain,
        instant_deploy: false,
      }),
    )
  } else log(`aplikasi ${name} sudah ada:`, a.uuid)
  if (!a?.uuid) return null
  await act(`atur ${name}: alias, healthcheck`, () =>
    api('PATCH', `/applications/${a.uuid}`, {
      ...(alias ? { custom_network_aliases: alias } : {}),
      health_check_enabled: health.enabled ?? true,
      health_check_path: health.path,
      health_check_port: String(port),
      health_check_method: 'GET',
      health_check_return_code: 200,
      health_check_interval: 15,
      health_check_timeout: 5,
      health_check_retries: 3,
      health_check_start_period: health.start,
    }),
  )
  for (const [key, value] of Object.entries(envs ?? {})) {
    await act(`env ${name}: ${key}`, () => api('POST', `/applications/${a.uuid}/envs`, { key, value, is_preview: false }).catch((e) => {
      if (/already exists|unique/i.test(String(e))) return api('PATCH', `/applications/${a.uuid}/envs`, { key, value })
      throw e
    }))
  }
  return a
}

const fe = await ensureApp({
  name: 'georeach-frontend-dev',
  image: `${hub}/georeach-frontend`,
  port: 80,
  domain: cfg.feDomain,
  health: { path: '/', start: 5 },
  envs: { BACKEND_HOST: cfg.beAlias, BACKEND_PORT: '3000' },
})

let be = null
if (withBackend) {
  // default replay: backend tidak memanggil MAGMA. live hanya bila diminta eksplisit.
  const mode = process.env.DATA_MODE ?? 'replay'
  const beEnvs = {
    DATA_MODE: mode,
    ALLOWED_ORIGINS: cfg.feDomain,
    PORT: '3000',
  }
  if (mode === 'live') {
    beEnvs.TOKEN_STORE_PATH = '/data/magma-token.json'
    if (process.env.MAGMA_APP_ID) beEnvs.MAGMA_APP_ID = process.env.MAGMA_APP_ID
    if (process.env.MAGMA_APP_SECRET) beEnvs.MAGMA_APP_SECRET = process.env.MAGMA_APP_SECRET
  }
  be = await ensureApp({
    name: 'georeach-backend-dev',
    image: `${hub}/georeach-backend`,
    port: 3000,
    domain: cfg.beDomain,
    alias: cfg.beAlias,
    // image bun tidak punya curl; pakai HEALTHCHECK bawaan image
    health: { path: '/api/health', start: 10, enabled: false },
    envs: beEnvs,
  })
}

log('\nuuid untuk webhook:')
log('FE:', fe?.uuid ?? '-', ' BE:', be?.uuid ?? '-')
if (apply) {
  for (const [k, u] of [['COOLIFY_DEV_FE_WEBHOOK_URL', fe?.uuid], ['COOLIFY_DEV_BE_WEBHOOK_URL', be?.uuid]]) {
    if (u) log(`${k}=${base}/api/v1/deploy?uuid=${u}`)
  }
}
