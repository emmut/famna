"use client"

import * as React from "react"
import * as DatePickerPrimitive from "@ui-sdk/react/date-picker"
import { cn } from "cn"
import { CalendarIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { CalendarBody } from "@/components/ui/calendar"

function DatePicker({
  className,
  locale = "sv-SE",
  weekdayFormat,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DatePickerPrimitive.DatePicker>) {
  return (
    <DatePickerPrimitive.DatePicker
      locale={locale}
      weekdayFormat={weekdayFormat}
      showOutsideDays={showOutsideDays}
      className={cn("group/date-picker relative w-full", className)}
      {...props}
    />
  )
}

function DatePickerInput({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerPrimitive.DatePickerInput>) {
  return (
    <DatePickerPrimitive.DatePickerInput
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent py-1 pr-9 pl-2.5 text-base tabular-nums transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

function DatePickerTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DatePickerPrimitive.DatePickerTrigger>) {
  return (
    <DatePickerPrimitive.DatePickerTrigger
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon-sm" }),
        "absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground",
        className
      )}
      {...props}
    >
      {children ?? <CalendarIcon />}
    </DatePickerPrimitive.DatePickerTrigger>
  )
}

function DatePickerContent({
  className,
  align = "end",
  sideOffset = 4,
  children,
  ...props
}: React.ComponentProps<typeof DatePickerPrimitive.DatePickerContent>) {
  return (
    <DatePickerPrimitive.DatePickerContent
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "group/calendar z-50 w-fit origin-(--transform-origin) rounded-lg bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95 data-starting-style:opacity-0",
        // Neutralize the app's global table styles inside the calendar grid.
        "[&_table]:w-auto! [&_table]:text-sm! [&_:is(th,td)]:border-0! [&_:is(th,td)]:bg-transparent! [&_:is(th,td)]:p-0! [&_:is(th,td)]:text-center!",
        className
      )}
      {...props}
    >
      {children ?? <CalendarBody />}
    </DatePickerPrimitive.DatePickerContent>
  )
}

export { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger }
