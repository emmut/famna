import { useLayoutEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "./components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "./components/ui/dropdown-menu";
import { darkQuery, themeKey } from "./theme";

const choices = [
  { value: "light", label: "Ljust", icon: Sun },
  { value: "dark", label: "Mörkt", icon: Moon },
  { value: "system", label: "Följ systemet", icon: Monitor },
];

function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // The system preference still works when storage is disabled.
  }
  return "system";
}

export function ThemeMenu() {
  const [theme, setTheme] = useState<string>(readTheme);
  useLayoutEffect(() => {
    const media = window.matchMedia(darkQuery);
    function apply() {
      document.documentElement.classList.toggle(
        "dark",
        theme === "dark" || (theme === "system" && media.matches),
      );
    }
    function sync(event: StorageEvent) {
      if (event.key === themeKey || event.key === null) setTheme(readTheme());
    }
    apply();
    media.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
    };
  }, [theme]);

  function choose(value: string) {
    setTheme(value);
    try {
      localStorage.setItem(themeKey, value);
    } catch {
      // Keep the selection for the current page.
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            size="icon"
            variant="ghost"
            aria-label="Välj färgtema"
            title="Välj färgtema"
            className="text-label hover:text-label"
          />
        }
      >
        <Sun className="size-4.5 dark:hidden" />
        <Moon className="hidden size-4.5 dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-48">
        <DropdownMenuRadioGroup value={theme} onValueChange={choose}>
          <DropdownMenuLabel>Färgtema</DropdownMenuLabel>
          {choices.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem
              className="py-2"
              key={value}
              value={value}
              closeOnSelect
            >
              <Icon />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
