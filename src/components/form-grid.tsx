import type { ComponentProps } from "react";
import { cn } from "cn";
import { FieldGroup } from "@/components/ui/field";
import { GlossaryText } from "@/GlossaryText";

/** Two-column form layout that collapses to one column on small screens. */
export function FormGrid({
  className,
  ...props
}: ComponentProps<typeof FieldGroup>) {
  return (
    <FieldGroup
      className={cn(
        "grid grid-cols-2 gap-4 *:min-w-0 max-sm:grid-cols-1",
        className,
      )}
      {...props}
    />
  );
}

/** Collapsible section inside a FormGrid that spans every column. */
export function FormSection({
  title,
  className,
  children,
  ...props
}: ComponentProps<"details"> & { title: string }) {
  return (
    <details
      className={cn("group/section col-span-full border-y py-3.5", className)}
      {...props}
    >
      <summary className="font-semibold group-open/section:mb-3">
        <GlossaryText>{title}</GlossaryText>
      </summary>
      {children}
    </details>
  );
}

/** Explanatory paragraph inside a form. */
export function FormNote({
  className,
  children,
  ...props
}: ComponentProps<"p">) {
  return (
    <p className={cn("text-caption", className)} {...props}>
      <GlossaryText>{children}</GlossaryText>
    </p>
  );
}

/** Right-aligned row of form buttons. */
export function FormActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mt-5.5 flex flex-wrap items-center justify-end gap-2.5 max-sm:*:px-2.5",
        className,
      )}
      {...props}
    />
  );
}
