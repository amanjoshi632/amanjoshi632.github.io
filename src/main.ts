type Theme = "light" | "dark";

function currentTheme(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function paintThemeToggles(theme: Theme): void {
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  for (const button of document.querySelectorAll<HTMLButtonElement>(".theme-toggle")) {
    button.setAttribute("aria-label", label);
    button.title = label;
    // Dark mode shows the sun (the action is "go light"), as the old island did.
    button.querySelector('[data-icon="sun"]')?.toggleAttribute("hidden", theme !== "dark");
    button.querySelector('[data-icon="moon"]')?.toggleAttribute("hidden", theme === "dark");
  }
}

function setupThemeToggles(): void {
  paintThemeToggles(currentTheme());
  for (const button of document.querySelectorAll<HTMLButtonElement>(".theme-toggle")) {
    button.addEventListener("click", () => {
      const next: Theme = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      paintThemeToggles(next);
    });
  }
}

function setupMobileNav(): void {
  const toggle = document.querySelector<HTMLButtonElement>(".mobile-nav-toggle");
  const menu = document.querySelector<HTMLElement>(".mobile-nav-menu");
  if (!toggle || !menu) return;
  const setOpen = (open: boolean): void => {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.querySelector('[data-icon="open"]')?.toggleAttribute("hidden", open);
    toggle.querySelector('[data-icon="close"]')?.toggleAttribute("hidden", !open);
  };
  toggle.addEventListener("click", () => setOpen(menu.hasAttribute("hidden")));
  for (const link of menu.querySelectorAll("a")) {
    link.addEventListener("click", () => setOpen(false));
  }
}

// The year is baked at build time; refresh it so 1 January needs no rebuild.
function setCurrentYear(): void {
  const year = String(new Date().getFullYear());
  for (const el of document.querySelectorAll("[data-current-year]")) el.textContent = year;
}

setupThemeToggles();
setupMobileNav();
setCurrentYear();
