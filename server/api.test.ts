import { describe, expect, it } from 'vitest'
import { handleAi } from '../api/_lib/ai'
import { allowed } from '../api/ai/[action]'

const body = () => Promise.resolve('{"answers":{}}')
const live = { AI_PROVIDER: 'gemini', AI_API_KEY: 'test-only', AI_MODEL: 'test-model' }

describe('AI proxy', () => {
  it('reports demo mode without a key', async () => {
    expect(await handleAi('status', 'GET', undefined, body, {})).toEqual({ status: 200, body: { live: false } })
  })
  it('never returns the key in status', async () => {
    const out = await handleAi('status', 'GET', undefined, body, live)
    expect(JSON.stringify(out.body)).not.toContain('test-only')
  })
  it('refuses non-JSON, unknown actions and unconfigured AI', async () => {
    expect((await handleAi('evaluate', 'POST', 'text/plain', body, live)).status).toBe(415)
    expect((await handleAi('nope', 'POST', 'application/json', body, live)).status).toBe(404)
    expect((await handleAi('evaluate', 'POST', 'application/json', body, {})).status).toBe(503)
    expect((await handleAi('evaluate', 'GET', 'application/json', body, live)).status).toBe(405)
  })
  it('refuses oversized and broken bodies', async () => {
    expect((await handleAi('evaluate', 'POST', 'application/json', () => Promise.resolve('x'.repeat(30_000)), live)).status).toBe(413)
    expect((await handleAi('evaluate', 'POST', 'application/json', () => Promise.resolve('{bad'), live)).status).toBe(400)
  })
  it('caps requests per visitor per minute', () => {
    const t = 1_000_000
    for (let i = 0; i < 20; i++) expect(allowed('1.2.3.4', t)).toBe(true)
    expect(allowed('1.2.3.4', t)).toBe(false)
    expect(allowed('1.2.3.4', t + 61_000)).toBe(true)
  })
})
