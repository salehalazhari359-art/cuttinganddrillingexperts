"use client"

import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren, type SetStateAction } from "react"

type Theme = "light" | "dark" | "system"
type ResolvedTheme = Exclude<Theme, "system">

type ThemeContextValue = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: SetStateAction<Theme>) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  resolvedTheme: "light",
  setTheme: () => {},
})

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "system"
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemeState] = useState<Theme>("light")
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light")
  const [isThemeLoaded, setIsThemeLoaded] = useState(false)

  const setTheme = useCallback((nextTheme: SetStateAction<Theme>) => {
    setThemeState((currentTheme) =>
      typeof nextTheme === "function" ? nextTheme(currentTheme) : nextTheme,
    )
  }, [])

  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem("theme")
      if (isTheme(storedTheme)) {
        setThemeState(storedTheme)
      }
    } catch {
      // Keep the default theme when browser storage is unavailable.
    }
    setIsThemeLoaded(true)

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const updateSystemTheme = () => {
      setSystemTheme(mediaQuery.matches ? "dark" : "light")
    }

    updateSystemTheme()
    mediaQuery.addEventListener("change", updateSystemTheme)

    const updateStoredTheme = (event: StorageEvent) => {
      if (event.key === "theme") {
        setThemeState(isTheme(event.newValue) ? event.newValue : "light")
      }
    }
    window.addEventListener("storage", updateStoredTheme)

    return () => {
      mediaQuery.removeEventListener("change", updateSystemTheme)
      window.removeEventListener("storage", updateStoredTheme)
    }
  }, [])

  useEffect(() => {
    if (!isThemeLoaded) {
      return
    }

    try {
      window.localStorage.setItem("theme", theme)
    } catch {
      // Theme changes still apply for this page when browser storage is unavailable.
    }

    const resolvedTheme = theme === "system" ? systemTheme : theme
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark")
    document.documentElement.style.colorScheme = resolvedTheme
  }, [isThemeLoaded, theme, systemTheme])

  const resolvedTheme = theme === "system" ? systemTheme : theme

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
