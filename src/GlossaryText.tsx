import { Link } from "@tanstack/react-router";
import { Children, Fragment, type ReactNode } from "react";
import { glossaryMatches } from "./domain/glossary";

export function GlossaryLink({
  hash,
  children,
}: {
  hash: string;
  children: ReactNode;
}) {
  return (
    <Link
      to="/"
      hash={hash}
      hashScrollIntoView={false}
      resetScroll={false}
      activeOptions={{ includeHash: true }}
      className="pointer-events-auto rounded-xs underline decoration-dotted underline-offset-3 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </Link>
  );
}

export function GlossaryText({
  children,
  excludeHash,
}: {
  children: ReactNode;
  excludeHash?: string;
}) {
  return Children.map(children, (child) => {
    if (typeof child !== "string") return child;
    const matches = glossaryMatches(child).filter(
      ({ hash }) => hash !== excludeHash,
    );
    if (!matches.length) return child;
    let end = 0;
    return (
      <>
        {matches.map(({ from, hash, text }) => {
          const before = child.slice(end, from);
          end = from + text.length;
          return (
            <Fragment key={from}>
              {before}
              <GlossaryLink hash={hash}>{text}</GlossaryLink>
            </Fragment>
          );
        })}
        {child.slice(end)}
      </>
    );
  });
}
