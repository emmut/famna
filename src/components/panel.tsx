import type { ComponentProps } from "react";
import { cn } from "cn";

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border bg-card px-6.5 py-6 shadow-panel max-xl:p-5 max-sm:p-4 print:break-inside-avoid",
        className,
      )}
      {...props}
    />
  );
}

export function PanelHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center justify-between gap-3", className)}
      {...props}
    />
  );
}
