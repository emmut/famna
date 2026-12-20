import { useId, type ReactNode } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@/components/ui/date-picker";
import { Checkbox } from "@/components/ui/checkbox";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { sources, type Source } from "./domain/rules";
import { ArrowUpRight } from "lucide-react";
import { cn } from "cn";
import { GlossaryLink, GlossaryText } from "./GlossaryText";
import { glossaryMatches } from "./domain/glossary";
export const num = (n: number) =>
  n.toLocaleString("sv-SE", { maximumFractionDigits: 3 });
export const kr = (n: number) => num(Math.round(n)) + " kr";
export function SourceLink({
  name,
  children,
}: {
  name: Source;
  children?: ReactNode;
}) {
  return (
    <a
      target="_blank"
      rel="noreferrer"
      href={sources[name]}
      className="inline-flex items-center gap-0.75 font-semibold text-secondary-foreground hover:underline"
    >
      {children || name}
      <ArrowUpRight className="size-4" />
    </a>
  );
}
export function Segments({
  value,
  set,
  options,
  label,
  scrollable = false,
}: {
  value: number;
  set: (n: number) => void;
  options: string[];
  label: string;
  /** Let a long list scroll and wrap its height instead of squeezing. */
  scrollable?: boolean;
}) {
  return (
    <Tabs value={String(value)} onValueChange={(v) => set(+v!)}>
      <TabsList
        aria-label={label}
        className={cn(
          "gap-px rounded-lg p-1 group-data-horizontal/tabs:h-9",
          scrollable &&
            "max-w-full justify-start overflow-auto group-data-horizontal/tabs:h-auto",
        )}
      >
        {options.map((s, i) => (
          <TabsTrigger
            key={i}
            value={String(i)}
            className={cn(scrollable && "min-h-7.5")}
          >
            {s}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
export function Modal({
  title,
  close,
  children,
  desc,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  desc: string;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="max-h-11/12 overflow-auto overscroll-contain rounded-2xl p-7 shadow-2xl ring-0 max-md:p-5.5 max-sm:p-4.5 sm:max-w-155">
        <DialogHeader className="pr-5">
          <DialogTitle className="font-display text-lg leading-snug font-extrabold tracking-tight sm:text-xl">
            <GlossaryText>{title}</GlossaryText>
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            <GlossaryText>{desc}</GlossaryText>
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
type Props<T> = { label: string; v: T; set: (x: T) => void };
export function Text({
  label,
  v,
  set,
  type = "text",
  required = false,
  min,
  max,
}: {
  type?: string;
  required?: boolean;
  min?: string;
  max?: string;
} & Props<string>) {
  const id = useId();
  if (type === "date")
    return (
      <Field>
        <FieldLabel htmlFor={id} className="cursor-pointer text-caption">
          <span>
            <GlossaryText>{label}</GlossaryText>
          </span>
        </FieldLabel>
        <DatePicker
          required={required}
          min={min}
          max={max}
          value={v || null}
          onValueChange={(d) => set(typeof d === "string" ? d : "")}
        >
          <DatePickerInput
            id={id}
            placeholder="ÅÅÅÅ-MM-DD"
            className="h-10 md:text-sm"
          />
          <DatePickerTrigger aria-label="Visa kalender" />
          <DatePickerContent aria-label={label} />
        </DatePicker>
      </Field>
    );
  return (
    <Field>
      <FieldLabel htmlFor={id} className="cursor-pointer text-caption">
        <span>
          <GlossaryText>{label}</GlossaryText>
        </span>
      </FieldLabel>
      <Input
        className="h-10 md:text-sm"
        id={id}
        type={type}
        required={required}
        min={min}
        max={max}
        value={v}
        onChange={(e) => set(e.target.value)}
      />
    </Field>
  );
}
export function Num({
  label,
  v,
  set,
  min = 0,
  max,
  step = "any",
  required = true,
}: Props<number> & {
  min?: number;
  max?: number;
  step?: number | string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id} className="cursor-pointer text-caption">
        <span>
          <GlossaryText>{label}</GlossaryText>
        </span>
      </FieldLabel>
      <Input
        className="h-10 md:text-sm"
        id={id}
        type="number"
        step={step}
        required={required}
        min={min}
        max={max}
        defaultValue={String(v)}
        onChange={(e) => set(Number(e.target.value))}
      />
    </Field>
  );
}
export function Select({
  label,
  v,
  set,
  options,
  hideLabel = false,
  glossaryOptions = false,
  className,
}: Props<string> & {
  options: Record<string, string>;
  hideLabel?: boolean;
  glossaryOptions?: boolean;
  className?: string;
}) {
  const id = useId();
  const optionLinks = new Map<string, string>();
  if (glossaryOptions) {
    const labelTerms = new Set(glossaryMatches(label).map(({ hash }) => hash));
    for (const option of Object.values(options)) {
      for (const { hash, text } of glossaryMatches(option)) {
        if (!labelTerms.has(hash) && !optionLinks.has(hash)) {
          optionLinks.set(hash, text);
        }
      }
    }
  }
  return (
    <Field className={className}>
      <FieldLabel
        htmlFor={id}
        className={cn("cursor-pointer text-caption", hideLabel && "sr-only")}
      >
        {hideLabel ? (
          label
        ) : (
          <span>
            <GlossaryText>{label}</GlossaryText>
          </span>
        )}
      </FieldLabel>
      <NativeSelect
        id={id}
        size="lg"
        className="w-full"
        value={v}
        onChange={(e) => set(e.target.value)}
      >
        {Object.entries(options).map(([k, s]) => (
          <NativeSelectOption key={k} value={k}>
            {s}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {optionLinks.size > 0 && (
        <FieldDescription>
          <span className="mr-2">I ordlistan</span>
          {[...optionLinks].map(([hash, text], index) => (
            <span key={hash}>
              {index > 0 && " · "}
              <GlossaryLink hash={hash}>{text}</GlossaryLink>
            </span>
          ))}
        </FieldDescription>
      )}
    </Field>
  );
}
export function Tick({
  label,
  v,
  set,
  done = false,
}: Props<boolean> & { done?: boolean }) {
  const id = useId();
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={v} onCheckedChange={(v) => set(!!v)} />
      <FieldLabel
        htmlFor={id}
        className={cn(
          "cursor-pointer text-caption",
          done && "text-muted-foreground line-through",
        )}
      >
        <span>
          <GlossaryText>{label}</GlossaryText>
        </span>
      </FieldLabel>
    </Field>
  );
}
