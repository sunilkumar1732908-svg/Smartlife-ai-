"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({
  children,
  initialTheme = "dark",
}: {
  children: React.ReactNode;
  initialTheme?: Theme;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  useEffect(() => {
    const saved = window.localStorage.getItem("smartlife-theme") as Theme | null;
    const resolved = saved === "light" || saved === "dark" ? saved : initialTheme;
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(resolved);
    const raf = requestAnimationFrame(() => setThemeState(resolved));
    return () => cancelAnimationFrame(raf);
  }, [initialTheme]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    window.localStorage.setItem("smartlife-theme", next);
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(next);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
