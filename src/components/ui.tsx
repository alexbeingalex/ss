import { useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* buttons                                                             */
/* ------------------------------------------------------------------ */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";

export function Btn({
  variant = "secondary",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      className={cn(
        "inline-flex h-9 select-none items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
        variant === "primary" && "bg-accent text-white shadow-sm shadow-accent/30 hover:bg-accent-deep",
        variant === "secondary" &&
          "border border-neutral-200 bg-white text-ink hover:border-neutral-300 hover:bg-neutral-50 dark:border-white/10 dark:bg-white/5 dark:text-neutral-100 dark:hover:bg-white/10",
        variant === "ghost" && "text-ink-soft hover:bg-neutral-100 hover:text-ink dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-neutral-100",
        variant === "danger" && "border border-red-200 bg-white text-red-600 hover:bg-red-50 dark:border-red-500/20 dark:bg-white/5 dark:text-red-400",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconBtn({
  className,
  active,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex h-9 w-9 shrink-0 select-none items-center justify-center rounded-lg text-ink-soft transition-all duration-150 hover:bg-neutral-100 hover:text-ink active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-neutral-100",
        active && "bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent dark:bg-accent/15 dark:text-neutral-100",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* form primitives                                                     */
/* ------------------------------------------------------------------ */

export const inputCls =
  "h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-neutral-400 focus:border-accent dark:border-white/10 dark:bg-white/5 dark:text-neutral-100 dark:placeholder:text-neutral-500";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-soft dark:text-neutral-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-soft dark:text-neutral-500">{hint}</span>}
    </label>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  onStrokeStart,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  onStrokeStart?: () => void;
  format?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="py-1">
      <div className="mb-0.5 flex items-baseline justify-between">
        <span className="text-[12px] font-medium text-ink dark:text-neutral-300">{label}</span>
        <span className="font-mono text-[11px] tabular-nums text-ink-soft dark:text-neutral-500">
          {format ? format(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": `${pct}%` } as React.CSSProperties}
        onPointerDown={onStrokeStart}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between py-1.5 text-left"
    >
      <span className="text-[12px] font-medium text-ink dark:text-neutral-300">{label}</span>
      <span
        className={cn(
          "relative h-[22px] w-[38px] rounded-full transition-colors duration-200",
          checked ? "bg-accent" : "bg-neutral-300 dark:bg-white/15"
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow transition-all duration-200",
            checked ? "left-[18px]" : "left-[2px]"
          )}
        />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex rounded-lg border border-neutral-200 bg-neutral-100/70 p-0.5 dark:border-white/10 dark:bg-white/5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-7 flex-1 items-center justify-center gap-1 rounded-[7px] px-2 text-[12px] font-medium transition-all duration-150",
            value === o.value
              ? "bg-white text-ink shadow-sm dark:bg-white/15 dark:text-white"
              : "text-ink-soft hover:text-ink dark:text-neutral-500 dark:hover:text-neutral-300"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* section                                                             */
/* ------------------------------------------------------------------ */

export function Section({
  title,
  children,
  defaultOpen = true,
  action,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  action?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-neutral-200/80 dark:border-white/8">
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center justify-between py-3 text-left"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink dark:text-neutral-200">{title}</span>
          <ChevronDown
            size={15}
            className={cn("text-ink-soft transition-transform duration-200 dark:text-neutral-500", !open && "-rotate-90")}
          />
        </button>
        {action && <div className="pl-2">{action}</div>}
      </div>
      <div className={cn("grid transition-[grid-template-rows] duration-200 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <div className="pb-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* modal                                                               */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="anim-fade-in absolute inset-0 bg-black/45" onClick={onClose} />
      <div
        className={cn(
          "anim-fade-up relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:bg-[#1b1b20]",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between border-b border-neutral-200 px-5 py-4 dark:border-white/10">
          <div>
            <h2 className="text-[15px] font-semibold text-ink dark:text-neutral-100">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-ink-soft dark:text-neutral-500">{subtitle}</p>}
          </div>
          <IconBtn onClick={onClose} aria-label="Close">
            <X size={17} />
          </IconBtn>
        </div>
        <div className="scroll-slim overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* misc                                                                */
/* ------------------------------------------------------------------ */

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-ink-soft dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
      {children}
    </kbd>
  );
}

export function EmptyState({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center dark:border-white/15">
      <div className="text-neutral-400 dark:text-neutral-600">{icon}</div>
      <p className="text-[13px] font-semibold text-ink dark:text-neutral-200">{title}</p>
      <p className="max-w-[240px] text-[12px] leading-relaxed text-ink-soft dark:text-neutral-500">{body}</p>
    </div>
  );
}