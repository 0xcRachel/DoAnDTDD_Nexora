import { cn, hueFor, initials } from "~/lib/utils";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const sizes: Record<AvatarSize, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-[12px]",
  md: "h-11 w-11 text-[14px]",
  lg: "h-14 w-14 text-[17px]",
  xl: "h-20 w-20 text-[24px]",
};

export interface AvatarProps {
  name: string | null | undefined;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
  online?: boolean;
  ring?: boolean;
  square?: boolean;
}

/**
 * Identity chip. A photo bleeds to the edge; otherwise the seed picks one hue
 * that stays legible in both themes (see `.avatar-tint`).
 */
export function Avatar({ name, src, size = "md", className, online, ring, square }: AvatarProps) {
  const hue = hueFor(name ?? "nexora");

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn(
          "flex items-center justify-center overflow-hidden bg-cover bg-center font-display font-bold uppercase",
          "transition-colors duration-180 ease-editorial",
          sizes[size],
          square ? "rounded" : "rounded-full",
          src ? "bg-elevated" : "avatar-tint",
          ring ? "ring-2 ring-surface" : null,
        )}
        style={{
          ["--avatar-hue" as string]: hue,
          backgroundImage: src ? `url(${JSON.stringify(src)})` : undefined,
        }}
        aria-hidden={src ? undefined : true}
        role={src ? "img" : undefined}
        aria-label={src ? name ?? "Ảnh đại diện" : undefined}
      >
        {src ? null : initials(name)}
      </span>
      {online ? (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-success"
        />
      ) : null}
    </span>
  );
}
