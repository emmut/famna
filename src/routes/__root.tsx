import {
  HeadContent,
  ClientOnly,
  Scripts,
  ScriptOnce,
  createRootRoute,
} from "@tanstack/react-router";
import { themeScript, themeStyle } from "../theme";
import css from "../styles.css?url";
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Famna – Föräldraledighetsplanerare" },
      { name: "build-time", content: __BUILD_TIME__ },
    ],
    links: [{ rel: "icon", href: "/favicon.svg" }],
  }),
  shellComponent: ({ children }) => (
    <html lang="sv" suppressHydrationWarning>
      <head>
        <ScriptOnce>{themeScript}</ScriptOnce>
        <style>{themeStyle}</style>
        <link rel="stylesheet" href={css} />
        <HeadContent />
      </head>
      <body>
        <ClientOnly>{children}</ClientOnly>
        <Scripts />
      </body>
    </html>
  ),
});
