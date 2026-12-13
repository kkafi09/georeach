import type { MiddlewareHandler } from 'hono'

export const requestId = (): MiddlewareHandler<{ Variables: { requestId: string } }> => async (c, next) => {
  const incoming = c.req.header('x-request-id')
  const id = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID()
  c.set('requestId', id)
  c.header('X-Request-Id', id)
  await next()
}
