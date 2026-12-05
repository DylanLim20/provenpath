/* Small shadcn-style primitives shared by every screen. */
import { useEffect, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, CircleDashed, TrendingUp } from 'lucide-react'
import { band, DEMONSTRATED } from '../../domain/insights'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover shadow-sm',
  secondary: 'bg-surface text-ink border border-field hover:border-primary hover:text-primary-hover',
  ghost: 'text-primary-hover hover:bg-lavender',
  danger: 'bg-danger text-white hover:opacity-90',
}
export const buttonClass = (variant: Variant = 'primary', size: 'md' | 'lg' | 'sm' = 'md') =>
  cx(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:border disabled:border-dashed disabled:border-field disabled:bg-canvas disabled:text-muted disabled:shadow-none disabled:active:scale-100',
    size === 'lg' ? 'min-h-12 px-6 text-base' : size === 'sm' ? 'min-h-8 px-3 text-sm' : 'min-h-10 px-4 text-sm',
    VARIANTS[variant],
  )

export const Button = ({ variant, size, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg' | 'sm' }) => (
  <button type="button" className={cx(buttonClass(variant, size), className)} {...props} />
)

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cx('rounded-2xl border border-line bg-surface p-6 shadow-card', className)} {...props} />
)

type Tone = 'neutral' | 'lavender' | 'success' | 'warning' | 'danger'
const TONES: Record<Tone, string> = {
  neutral: 'bg-canvas text-muted border-line', lavender: 'bg-lavender text-primary-hover border-transparent',
  success: 'bg-success-bg text-success-ink border-transparent', warning: 'bg-warning-bg text-warning-ink border-transparent',
  danger: 'bg-danger-bg text-danger border-transparent',
}
export const Badge = ({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', TONES[tone])}>{children}</span>
)

/** Status shown with icon and words, never colour alone. */
export function BandBadge({ score }: { score: number }) {
  const Icon = score >= 80 ? CheckCircle2 : score >= DEMONSTRATED ? TrendingUp : CircleDashed
  return (
    <Badge tone={score >= 80 ? 'success' : score >= DEMONSTRATED ? 'lavender' : 'warning'}>
      <Icon size={12} aria-hidden /> {band(score)}
    </Badge>
  )
}

export const Progress = ({ value, label, tone = 'primary' }: { value: number; label: string; tone?: 'primary' | 'success' }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-line">
    <motion.div className={cx('h-full rounded-full', tone === 'success' ? 'bg-success' : 'bg-primary')} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.5, ease: 'easeOut' }} />
  </div>
)

export function ScoreRing({ score, size = 144, label }: { score: number; size?: number; label: string }) {
  const r = 44
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${score} out of 100`}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-lavender)" strokeWidth="9" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-primary)" strokeWidth="9" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <motion.span initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="font-extrabold leading-none" style={{ fontSize: size / 4 }}>{score}</motion.span>
        <span className="text-xs text-muted">out of 100</span>
      </div>
    </div>
  )
}

export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-1 text-sm font-semibold text-primary-hover">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export const EmptyState = ({ title, body, children }: { title: string; body: string; children?: ReactNode }) => (
  <Card className="mx-auto max-w-lg py-12 text-center">
    <CircleDashed className="mx-auto mb-3 text-primary" aria-hidden />
    <h2 className="text-lg font-bold">{title}</h2>
    <p className="mt-1 mb-5 text-muted">{body}</p>
    <div className="flex flex-wrap justify-center gap-2">{children}</div>
  </Card>
)

export const Skeleton = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading">
    {[40, 144, 220].map((h) => <div key={h} className="animate-pulse rounded-2xl bg-line/70" style={{ height: h }} />)}
  </div>
)

/** Native dialog: focus trapping and Escape come from the browser. */
export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dialog-title" className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-line bg-surface p-6 text-ink backdrop:bg-ink/40">
      <h2 id="dialog-title" className="mb-2 text-lg font-bold">{title}</h2>
      {children}
    </dialog>
  )
}

export const inputClass = 'w-full rounded-xl border border-field bg-surface px-3 py-2.5 text-sm placeholder:text-muted hover:border-primary'

/** Large selectable card built on a real radio or checkbox, so keyboard use works natively. */
export function Choice({ type, name, checked, onChange, label, hint, disabled }: {
  type: 'radio' | 'checkbox'; name: string; checked: boolean; onChange: () => void; label: string; hint?: string; disabled?: boolean
}) {
  return (
    <label className={cx('flex items-start gap-3 rounded-xl border p-4 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-primary',
      checked ? 'border-primary bg-lavender' : 'border-field/60 bg-surface hover:border-primary', disabled && 'cursor-not-allowed opacity-60')}>
      <input type={type} name={name} checked={checked} onChange={onChange} disabled={disabled} className="mt-0.5 size-4 shrink-0 accent-primary" />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  )
}
