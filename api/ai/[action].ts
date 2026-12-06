/* Vercel serverless function for /api/ai/status, /evaluate, /generate and /message.
   Set AI_PROVIDER, AI_API_KEY and AI_MODEL in the Vercel project's Environment Variables. */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { MAX_BODY, handleAi } from '../_lib/ai.js'

type Req = IncomingMessage & { body?: unknown; query?: Record<string, string | string[] | undefined> }

/** Simple per-visitor cap so a public link cannot use up the free AI quota. Resets when Vercel restarts the function. */
const LIMIT = 20
const WINDOW_MS = 60_000
const hits = new Map<string, number[]>()

export function allowed(ip: string, now = Date.now()) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= LIMIT) { hits.set(ip, recent); return false }
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return true
}

const readBody = (req: Req) => {
  // Vercel usually parses JSON bodies already; otherwise read the stream.
  if (req.body !== undefined) return Promise.resolve(typeof req.body === 'string' ? req.body : JSON.stringify(req.body))
  return new Promise<string>((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > MAX_BODY) reject(new Error('Body too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

export default async function handler(req: Req, res: ServerResponse) {
  const send = (status: number, body: unknown) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify(body))
  }
  const action = String(req.query?.action ?? req.url?.split('?')[0].split('/').pop() ?? '')
  if (req.method === 'POST') {
    const forwarded = req.headers['x-forwarded-for']
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
    if (!allowed(ip)) return send(429, { error: 'Too many requests, try again in a minute' })
  }
  const out = await handleAi(action, req.method, req.headers['content-type'], () => readBody(req), process.env)
  send(out.status, out.body)
}
