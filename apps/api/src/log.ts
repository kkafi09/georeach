export type Logger = {
  info(msg: string, data?: Record<string, unknown>): void
  warn(msg: string, data?: Record<string, unknown>): void
  error(msg: string, data?: Record<string, unknown>): void
}

export function redact(text: string, secrets: string[]) {
  let out = text.replace(/bearer\s+[\w.~+/=-]+/gi, 'Bearer [redacted]')
  for (const s of secrets) if (s && s.length >= 4) out = out.split(s).join('[redacted]')
  return out
}

export function createLogger(secrets: () => string[] = () => [], sink = (line: string) => console.log(line)): Logger {
  const write = (level: string, msg: string, data?: Record<string, unknown>) =>
    sink(redact(JSON.stringify({ t: new Date().toISOString(), level, msg, ...data }), secrets()))
  return {
    info: (m, d) => write('info', m, d),
    warn: (m, d) => write('warn', m, d),
    error: (m, d) => write('error', m, d),
  }
}
