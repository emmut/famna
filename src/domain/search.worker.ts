import { alternatives, type Constraints } from "./optimize";
import type { Plan } from "./model";
self.onmessage = ({ data }: { data: { p: Plan; c: Constraints } }) => {
  const rows = alternatives(data.p, data.c);
  // The payroll calculation keeps a local tax function. Only transfer inputs and scores.
  self.postMessage(rows.map(({ plan, score }) => ({ plan, score })));
};
