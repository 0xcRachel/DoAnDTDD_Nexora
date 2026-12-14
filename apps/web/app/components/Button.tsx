import { Slot } from "@radix-ui/react-slot";
import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "~/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
type Size = "sm" | "md" | "lg" | "icon";

/**
 * Buttons are set type, not chrome. Primary is a solid ink fill in both themes;
 * the brand navy is reserved for focus, selection and links, so a screen never
 * shows two competing accents.
 */
const variants: Record<Variant, string> = {
  primary: [
    "bg-ink text-canvas shadow-btn",
    "hover:bg-ink/90 hover:shadow-btn-hover",
    "active:bg-ink/85 active:shadow-control",
    "disabled:bg-elevated disabled:text-faint disabled:shadow-none",
  ].join(" "),
  secondary: [
    "border border-line-strong bg-surface text-ink shadow-control",
    "hover:border-ink/25 hover:bg-elevated",
    "active:bg-elevated active:shadow-none",
  ].join(" "),
  ghost: "text-muted hover:bg-elevated hover:text-ink active:bg-sunken",
  danger: [
    "border border-danger/30 bg-danger/[0.06] text-danger",
    "hover:border-danger/45 hover:bg-danger/[0.12]",
    "active:bg-danger/[0.16]",
  ].join(" "),
  quiet: "bg-elevated text-ink hover:bg-sunken active:bg-sunken",
};

const sizes: Record<Size, string> = {
  sm: "h-8 gap-1.5 rounded-sm px-3 text-[12.5px]",
  md: "h-10 gap-2 rounded px-4 text-[13.5px]",
  lg: "h-11 gap-2.5 rounded-md px-5 text-[14px]",
  icon: "h-10 w-10 rounded",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", asChild, loading, disabled, children, ...props },
  ref,
) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      ref={ref}
      className={cn(
        "relative inline-flex select-none items-center justify-center font-medium",
        "transition-[background-color,border-color,color,box-shadow,transform] duration-140 ease-editorial",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "active:scale-[0.985]",
        "disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? (
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
            />
          ) : null}
          {children}
        </>
      )}
    </Component>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
}

const iconSizes: Record<NonNullable<IconButtonProps["size"]>, string> = {
  sm: "h-8 w-8 rounded-sm",
  md: "h-9 w-9 rounded-sm",
  lg: "h-10 w-10 rounded",
};

/** Square affordance for a single glyph. Always labelled; never decorative. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, label, variant = "ghost", size = "md", children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        "transition-[background-color,border-color,color,box-shadow] duration-140 ease-editorial",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-surface",
        "active:scale-[0.96]",
        "disabled:pointer-events-none disabled:opacity-40",
        "aria-pressed:bg-accent-soft aria-pressed:text-accent",
        iconSizes[size],
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
