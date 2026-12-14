import { Image as ImageIcon, Paperclip } from "lucide-react";
import { forwardRef, useId, useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

import { cn } from "~/lib/utils";

export interface FieldProps {
  label?: string;
  hint?: string;
  error?: string | null;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({ label, hint, error, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn("field", invalid && "field-error", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn("field min-h-[96px] resize-y", invalid && "field-error", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

/** Native select keeps the platform menu; only the shell is ours. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, invalid, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn("select", invalid && "field-error", className)}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
});

/**
 * File control with a real shell: the native input stays hidden, the visible
 * row carries the chosen file name so the user can see the form state.
 */
export function FilePicker({
  name,
  id,
  accept,
  label = "Chọn tệp",
  hint,
  shape = "file",
  className,
  onChange,
}: {
  name: string;
  id?: string;
  accept?: string;
  label?: string;
  hint?: string;
  shape?: "file" | "image";
  className?: string;
  onChange?: (file: File | null) => void;
}) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const Icon = shape === "image" ? ImageIcon : Paperclip;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded border border-dashed border-line-strong bg-sunken/60 px-3 py-2.5",
        className,
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-line bg-surface text-muted">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-ink">{file ? file.name : "Chưa chọn tệp"}</p>
        <p className="truncate text-meta text-faint">{hint ?? "Kéo thả hoặc chọn từ máy"}</p>
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "inline-flex h-8 shrink-0 items-center justify-center rounded-sm border border-line-strong bg-surface px-3",
          "text-[12.5px] font-medium text-ink shadow-control transition-colors duration-140 ease-editorial",
          "hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
        )}
      >
        {label}
      </button>
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null;
          setFile(next);
          onChange?.(next);
        }}
      />
    </div>
  );
}

export function useFieldId(provided?: string): string {
  const generated = useId();
  return provided ?? generated;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start justify-between gap-4 py-3",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <span className="min-w-0">
        <span className="block text-[13.5px] font-medium text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-caption leading-relaxed text-muted">{description}</span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full",
          "transition-colors duration-140 ease-editorial",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          checked ? "bg-ink" : "bg-line-strong",
        )}
      >
        <span
          className={cn(
            "pointer-events-none absolute left-[3px] top-[3px] h-4 w-4 rounded-full ease-editorial",
            "transition-transform duration-140",
            checked ? "translate-x-4 bg-canvas" : "translate-x-0 bg-surface shadow-control",
          )}
        />
      </button>
    </label>
  );
}

/** Grouping primitive for settings: a titled card with hairline-separated rows. */
export function Section({
  title,
  description,
  children,
  action,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-caption text-muted">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}
