import { useId, type ReactNode } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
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
    <a target="_blank" rel="noreferrer" href={sources[name]}>
      {children || name}
      <ArrowUpRight />
    </a>
  );
}
export function Segments({
  value,
  set,
  options,
  label,
}: {
  value: number;
  set: (n: number) => void;
  options: string[];
  label: string;
}) {
  return (
    <Tabs value={String(value)} onValueChange={(v) => set(+v!)}>
      <TabsList aria-label={label}>
        {options.map((s, i) => (
          <TabsTrigger key={i} value={String(i)}>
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
      <DialogContent className="modal">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{desc}</DialogDescription>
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
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <DatePicker
          required={required}
          min={min}
          max={max}
          value={v || null}
          onValueChange={(d) => set(typeof d === "string" ? d : "")}
        >
          <DatePickerInput id={id} placeholder="ÅÅÅÅ-MM-DD" />
          <DatePickerTrigger aria-label="Visa kalender" />
          <DatePickerContent aria-label={label} />
        </DatePicker>
      </Field>
    );
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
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
}: Props<number> & { min?: number; max?: number; step?: number | string }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        step={step}
        required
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
}: Props<string> & { options: Record<string, string> }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} value={v} onChange={(e) => set(e.target.value)}>
        {Object.entries(options).map(([k, s]) => (
          <NativeSelectOption key={k} value={k}>
            {s}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
export function Tick({ label, v, set }: Props<boolean>) {
  const id = useId();
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={v} onCheckedChange={(v) => set(!!v)} />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  );
}
