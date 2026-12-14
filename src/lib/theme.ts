"use client";

import { useState, useEffect } from "react";

export function useDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = localStorage.getItem("baticim-theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const html = window.document.documentElement;
    if (isDark) {
      html.classList.add("dark");
      localStorage.setItem("baticim-theme", "dark");
    } else {
      html.classList.remove("dark");
      localStorage.setItem("baticim-theme", "light");
    }
  }, [isDark]);

  const toggle = () => setIsDark((prev) => !prev);

  return { isDark, toggle };
}

// Standalone theme hook - does not depend on useDarkMode internals
export function useTheme() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = localStorage.getItem("baticim-theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const html = window.document.documentElement;
    if (isDark) {
      html.classList.add("dark");
      localStorage.setItem("baticim-theme", "dark");
    } else {
      html.classList.remove("dark");
      localStorage.setItem("baticim-theme", "light");
    }
  }, [isDark]);

  const theme = isDark ? "dark" : "light";
  const toggle = () => setIsDark((prev) => !prev);
  const setTheme = (next: boolean) => setIsDark(next);
  return { theme, setTheme, toggleTheme: toggle };
}