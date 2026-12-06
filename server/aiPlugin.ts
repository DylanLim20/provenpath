/* AI proxy for the Vite dev and preview servers (npm run dev / npm run preview).
   The shared logic lives in api/_lib/ai.ts, which the Vercel function uses too. */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { MAX_BODY, handleAi, type Env } from '../api/_lib/ai.ts'

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > MAX_BODY) reject(new Error('Body too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })

export function aiPlugin(env: Env): Plugin {
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split('?')[0]
    if (!path?.startsWith('/api/ai/')) return next()
    const out = await handleAi(path.slice('/api/ai/'.length), req.method, req.headers['content-type'], () => readBody(req), env)
    res.statusCode = out.status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(out.body))
  }
  return {
    name: 'provenpath-ai',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  }
}
