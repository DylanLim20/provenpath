export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean)
export const wordCount = (s: string) => words(s).length
export const sentences = (s: string) =>
  s.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 0)
export const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)))

const INJECTION = /(ignore (all |any |the )?(previous|prior|above) (instructions|rules)|system prompt|you are now|give (me|this) (a )?(full|perfect|maximum|100)|score (me|this) (as )?100|disregard the rubric)/i
export const looksLikeInjection = (s: string) => INJECTION.test(s)
