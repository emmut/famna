import type { ComponentProps } from "react";
import { cn } from "cn";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@/components/ui/table";

/** Right-aligned numeric table with a label column, used for budgets and balances. */
export function FiguresTable({
  className,
  ...props
}: ComponentProps<typeof Table>) {
  return (
    <div className="my-3.5">
      <Table
        className={cn("text-caption tabular-nums", className)}
        {...props}
      />
    </div>
  );
}

export function FiguresBody(props: ComponentProps<typeof TableBody>) {
  return <TableBody className="[&_tr:last-child]:border-b" {...props} />;
}

export function FiguresRow({
  className,
  ...props
}: ComponentProps<typeof TableRow>) {
  return (
    <TableRow className={cn("hover:bg-transparent", className)} {...props} />
  );
}

/** Column heading in the table header. */
export function FiguresColumn({
  className,
  ...props
}: ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(
        "h-auto bg-muted px-2.5 py-3 text-right font-semibold text-muted-foreground first:text-left",
        className,
      )}
      {...props}
    />
  );
}

/** Row label in the first column. */
export function FiguresLabel({
  className,
  ...props
}: ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      scope="row"
      className={cn("h-auto px-2.5 py-3 font-semibold", className)}
      {...props}
    />
  );
}

export function FiguresCell({
  className,
  ...props
}: ComponentProps<typeof TableCell>) {
  return (
    <TableCell className={cn("px-2.5 py-3 text-right", className)} {...props} />
  );
}
