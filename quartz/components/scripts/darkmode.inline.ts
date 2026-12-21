// 三态主题：日间(light) / 默认(default) / 夜间(dark)，单按钮循环切换。
// 新访客（无 localStorage 记录）进入 default 模式。
const THEMES = ["light", "default", "dark"] as const
type TriTheme = (typeof THEMES)[number]

const stored = localStorage.getItem("theme")
const initialTheme: TriTheme =
  stored === "light" || stored === "default" || stored === "dark" ? stored : "default"
document.documentElement.setAttribute("saved-theme", initialTheme)

// themechange 监听方（mermaid / comments）只区分明暗，default 归一化为 light
const emitThemeChangeEvent = (theme: "light" | "dark") => {
  const event: CustomEventMap["themechange"] = new CustomEvent("themechange", {
    detail: { theme },
  })
  document.dispatchEvent(event)
}

document.addEventListener("nav", () => {
  const switchTheme = () => {
    const cur = document.documentElement.getAttribute("saved-theme") as TriTheme | null
    const idx = cur ? THEMES.indexOf(cur) : -1
    const newTheme: TriTheme = THEMES[(idx + 1) % THEMES.length] ?? "default"
    document.documentElement.setAttribute("saved-theme", newTheme)
    localStorage.setItem("theme", newTheme)
    emitThemeChangeEvent(newTheme === "dark" ? "dark" : "light")
  }

  const themeChange = (e: MediaQueryListEvent) => {
    const newTheme = e.matches ? "dark" : "light"
    document.documentElement.setAttribute("saved-theme", newTheme)
    localStorage.setItem("theme", newTheme)
    emitThemeChangeEvent(newTheme)
  }

  for (const darkmodeButton of document.getElementsByClassName("darkmode")) {
    darkmodeButton.setAttribute("title", "切换主题：日间 → 默认 → 夜间")
    darkmodeButton.addEventListener("click", switchTheme)
    window.addCleanup(() => darkmodeButton.removeEventListener("click", switchTheme))
  }

  // Listen for changes in prefers-color-scheme
  const colorSchemeMediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
  colorSchemeMediaQuery.addEventListener("change", themeChange)
  window.addCleanup(() => colorSchemeMediaQuery.removeEventListener("change", themeChange))
})
