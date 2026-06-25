import type { DragEvent, ReactNode } from 'react'
import type { LogEntry, LogLevel } from '../lib/types'

/** 입력/출력 폴더가 동일하게 쓰는 큰 점선 박스. */
export function PickerBox({
  selected,
  onClick,
  disabled,
  dragging,
  glyph,
  primary,
  secondary,
  hint,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  selected: boolean
  onClick?: () => void
  disabled?: boolean
  dragging?: boolean
  glyph?: ReactNode
  primary: ReactNode
  secondary?: ReactNode
  hint?: ReactNode
  onDragOver?: (e: DragEvent) => void
  onDragLeave?: (e: DragEvent) => void
  onDrop?: (e: DragEvent) => void
}) {
  return (
    <div
      onClick={onClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`flex min-h-[140px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-6 py-7 text-center transition ${
        onClick ? 'cursor-pointer' : ''
      } ${disabled ? 'pointer-events-none opacity-40' : ''} ${
        dragging
          ? 'border-[var(--color-acid)] bg-[var(--color-acid)]/5'
          : selected
            ? 'border-[var(--color-acid)]/40 bg-[var(--color-surface-2)]'
            : 'border-[var(--color-line)] bg-[var(--color-surface-2)] hover:border-[var(--color-muted)]'
      }`}
    >
      {!selected && glyph}
      <span
        className={`font-mono ${
          selected
            ? 'text-lg font-bold text-[var(--color-acid)]'
            : 'text-sm text-[var(--color-fg)]'
        }`}
      >
        {primary}
      </span>
      {secondary && <span className="font-mono text-xs text-[var(--color-muted)]">{secondary}</span>}
      {hint && <span className="font-mono text-[11px] text-[var(--color-muted)]">{hint}</span>}
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--color-muted)]">
      {children}
    </span>
  )
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] ${className}`}
    >
      {children}
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="group inline-flex items-center gap-2 rounded-lg bg-[var(--color-acid)] px-5 py-2.5 font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-ink)] transition enabled:hover:brightness-110 enabled:active:translate-y-px disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  )
}

export function GhostButton({
  children,
  onClick,
  disabled,
  active,
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  active?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-mono text-sm tracking-wide transition disabled:cursor-not-allowed disabled:opacity-30 ${
        active
          ? 'border-[var(--color-acid)] text-[var(--color-acid)]'
          : 'border-[var(--color-line)] text-[var(--color-fg)] hover:border-[var(--color-muted)]'
      }`}
    >
      {children}
    </button>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 text-left"
    >
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${
          checked ? 'bg-[var(--color-acid)]' : 'bg-[var(--color-line)]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </span>
      <span className="leading-tight">
        <span className="block text-sm text-[var(--color-fg)]">{label}</span>
        {hint && <span className="block text-xs text-[var(--color-muted)]">{hint}</span>}
      </span>
    </button>
  )
}

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
        <span>
          {done} / {total}
        </span>
        <span className="text-[var(--color-acid)]">{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
        <div
          className="h-full rounded-full bg-[var(--color-acid)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

const LOG_STYLE: Record<LogLevel, string> = {
  success: 'text-[var(--color-acid)]',
  skip: 'text-[var(--color-muted)]',
  error: 'text-red-400',
  info: 'text-[var(--color-fg)]',
}

const LOG_MARK: Record<LogLevel, string> = {
  success: '✓',
  skip: '–',
  error: '✕',
  info: '›',
}

export function LogList({ logs }: { logs: LogEntry[] }) {
  if (logs.length === 0) {
    return (
      <p className="px-4 py-6 text-center font-mono text-xs text-[var(--color-muted)]">
        아직 작업 기록이 없습니다.
      </p>
    )
  }
  return (
    <ul className="max-h-72 space-y-0.5 overflow-y-auto p-3 font-mono text-xs">
      {logs.map((log, i) => (
        <li key={i} className={`flex gap-2 ${LOG_STYLE[log.level]}`}>
          <span className="shrink-0 select-none">{LOG_MARK[log.level]}</span>
          <span className="break-all">{log.message}</span>
        </li>
      ))}
    </ul>
  )
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-4 py-3">
      <div className="font-mono text-2xl font-bold text-[var(--color-fg)]">{value}</div>
      <div className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
        {label}
      </div>
    </div>
  )
}
