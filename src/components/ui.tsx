import type { CSSProperties, ReactNode } from 'react';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warn' | 'danger' | 'muted' | 'outline';

export function Badge({
  children,
  tone = 'neutral',
  color,
  className = '',
  title,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  color?: string;
  className?: string;
  title?: string;
}) {
  const style = color ? ({ '--badge-color': color } as CSSProperties) : undefined;
  return (
    <span className={`badge badge--${tone} ${className}`.trim()} style={style} title={title}>
      {children}
    </span>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`segmented__btn${value === opt.value ? ' is-active' : ''}`}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
          {typeof opt.count === 'number' && <span className="segmented__count">{opt.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PanelTitle({
  index,
  children,
  aside,
}: {
  index?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="panel-title">
      <div className="panel-title__main">
        {index && <span className="panel-title__index">{index}</span>}
        <h2>{children}</h2>
      </div>
      {aside && <div className="panel-title__aside">{aside}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  color = '#f2b705',
  label,
}: {
  value: number;
  max: number;
  color?: string;
  label: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      style={{ '--bar-color': color } as CSSProperties}
    >
      <div className="progress__fill" style={{ width: `${pct}%` }} />
      <div className="progress__ticks" aria-hidden="true" />
    </div>
  );
}
