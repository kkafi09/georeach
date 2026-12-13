import { createApp } from './app'
import { loadConfig } from './config'
import { createLogger } from './log'
import { createSource } from './sources'

const config = loadConfig()
let secrets: () => string[] = () => []
const log = createLogger(() => secrets())
for (const w of config.warnings) log.warn(w)
const built = createSource(config, log)
secrets = built.secrets
const app = createApp(config, built.source, log)

const server = Bun.serve({ hostname: config.host, port: config.port, fetch: app.fetch })
log.info('server siap', { mode: config.mode, port: server.port })

for (const sig of ['SIGTERM', 'SIGINT'] as const)
  process.on(sig, () => {
    server.stop()
    process.exit(0)
  })
