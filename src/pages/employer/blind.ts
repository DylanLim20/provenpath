import { useState } from 'react'

const KEY = 'skillproof:blind'
/** "Hide names" preference, kept for the browser tab. */
export function useBlind() {
  const [blind, setBlind] = useState(() => sessionStorage.getItem(KEY) === '1')
  return [blind, (v: boolean) => { sessionStorage.setItem(KEY, v ? '1' : '0'); setBlind(v) }] as const
}
