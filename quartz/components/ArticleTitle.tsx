import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { priorityPages, PriorityLevel } from "./notes-priority"

const STAR_POINTS = "10,1.6 12.5,7.1 18.5,7.8 14.0,12.0 15.4,18.0 10,14.8 4.6,18.0 6.0,12.0 1.5,7.8 7.5,7.1"

/** 按 URL 前缀定位当前页的规则（SSR 与客户端共用同一份表） */
const findPageRule = (slug: string) => {
  for (const [course, pages] of Object.entries(priorityPages)) {
    const prefix = `${course}/`
    if (!slug.startsWith(prefix)) continue
    const rest = slug.slice(prefix.length)
    for (const [key, rule] of Object.entries(pages)) {
      if (rest.startsWith(key)) return rule
    }
  }
  return null
}

/** 标题级：重点 = 高亮实心星，较重点 = 描边星 */
const TitleStar = ({ level }: { level: PriorityLevel }) => (
  <span class={`priority-mark l${level}`} aria-hidden="true">
    <svg viewBox="0 0 20 20">
      <polygon points={STAR_POINTS} class={level === 2 ? "star-solid" : "star-ring"} />
    </svg>
  </span>
)

const ArticleTitle: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const title = fileData.frontmatter?.title
  if (!title) return null
  const rule = findPageRule(fileData.slug!)
  return (
    <h1 class={classNames(displayClass, "article-title")}>
      {title}
      {rule ? <TitleStar level={rule.title} /> : null}
    </h1>
  )
}

/** 小节级：客户端按表给 h2/h3 标题与右侧目录条目插入高亮星；SPA 导航后在 nav 事件里重打 */
ArticleTitle.afterDOMLoaded = `
var PAGES = ${JSON.stringify(priorityPages)}
var STAR_POINTS = "${STAR_POINTS}"
var SEC_STAR = function (level) {
  var cls = level === 2 ? "star-solid" : "star-ring"
  return '<span class="sec-mark l' + level + '" aria-hidden="true"><svg viewBox="0 0 20 20"><polygon class="' + cls + '" points="' + STAR_POINTS + '"/></svg></span>'
}
var TOC_STAR = function (level) {
  var cls = level === 2 ? "star-solid" : "star-ring"
  return '<span class="toc-mark l' + level + '" aria-hidden="true"><svg viewBox="0 0 20 20"><polygon class="' + cls + '" points="' + STAR_POINTS + '"/></svg></span>'
}
var findRule = function (path) {
  var decoded = decodeURIComponent(path)
  for (var course in PAGES) {
    var prefix = "/" + course + "/"
    if (decoded.indexOf(prefix) !== 0) continue
    var rest = decoded.slice(prefix.length)
    var pages = PAGES[course]
    for (var key in pages) {
      if (rest.indexOf(key) === 0) return pages[key]
    }
  }
  return null
}
var matchLevel = function (rules, text) {
  for (var i = 0; i < rules.length; i++) {
    try { if (new RegExp(rules[i].pat).test(text)) return rules[i].level } catch (e) {}
  }
  return 0
}
var applySectionMarks = function () {
  var marks = document.querySelectorAll(".sec-mark, .toc-mark")
  for (var i = 0; i < marks.length; i++) marks[i].remove()
  var rule = findRule(location.pathname)
  if (!rule) return
  // 目录条目映射：标题 id -> 目录链接
  var tocMap = {}
  var tocLinks = document.querySelectorAll(".toc a[data-for]")
  for (var t = 0; t < tocLinks.length; t++) tocMap[tocLinks[t].getAttribute("data-for")] = tocLinks[t]
  var headings = document.querySelectorAll("article h2, article h3")
  for (var i = 0; i < headings.length; i++) {
    var h = headings[i]
    var text = (h.textContent || "").trim()
    // 跳过"整条内容都在页内链接里"的导航标题（如 [[#1. xxx]] 渲染出的 h2）。
    // 注意：Quartz 正文标题 = 标题文本 + 尾部 anchor 图标链接（唯一元素子节点是 A、
    // href 以 # 开头，但文本在 A 外），不能按这两条跳过，否则全部标题都会被误跳。
    var anchor = h.children.length === 1 ? h.firstElementChild : null
    if (
      anchor &&
      anchor.tagName === "A" &&
      (anchor.getAttribute("href") || "").indexOf("#") === 0 &&
      (anchor.textContent || "").trim() === text
    ) continue
    var level = 0
    if (h.tagName === "H2") {
      level = matchLevel(rule.h2 || [], text)
      if (!level) {
        var t2 = rule.textH2 || []
        for (var j = 0; j < t2.length; j++) {
          if (text.indexOf(t2[j].match) !== -1) { level = t2[j].level; break }
        }
      }
    } else {
      level = matchLevel(rule.h3 || [], text)
    }
    if (level) {
      h.insertAdjacentHTML("afterbegin", SEC_STAR(level))
      var tocA = tocMap[h.id]
      if (tocA) tocA.insertAdjacentHTML("afterbegin", TOC_STAR(level))
    }
  }
}
applySectionMarks()
document.addEventListener("nav", applySectionMarks)

`

ArticleTitle.css = `
.article-title {
  margin: 2rem 0 0 0;
}
.priority-mark {
  display: inline-flex;
  margin-left: 0.55rem;
  vertical-align: 0.12em;
}
.priority-mark svg,
.sec-mark svg {
  width: 18px;
  height: 18px;
  display: block;
}
.sec-mark {
  display: inline-block;
  margin-right: 0.5rem;
  vertical-align: 0.08em;
}
.sec-mark svg {
  width: 15px;
  height: 15px;
}
svg polygon.star-solid {
  fill: var(--secondary);
}
svg polygon.star-ring {
  fill: transparent;
  stroke: var(--secondary);
  stroke-width: 1.8;
  stroke-linejoin: round;
}
/* 高亮：实心星带光晕 */
.priority-mark.l2 svg,
.sec-mark.l2 svg {
  filter: drop-shadow(0 0 5px var(--textHighlight));
}
/* 带星小节标题：荧光带高亮（重点章更宽，较重点更窄更淡） */
article h2:has(> .sec-mark),
article h3:has(> .sec-mark) {
  margin-left: -0.5rem;
  padding-left: 0.5rem;
  border-radius: 0.3rem;
}
article h2:has(> .sec-mark.l2),
article h3:has(> .sec-mark.l2) {
  background: linear-gradient(to right, var(--textHighlight) -5rem, transparent 16rem);
}
article h2:has(> .sec-mark.l1),
article h3:has(> .sec-mark.l1) {
  background: linear-gradient(to right, var(--textHighlight) -3rem, transparent 9rem);
}
/* 右侧目录中的重点标志（小号星） */
.toc-mark {
  display: inline-flex;
  margin-right: 0.35rem;
  vertical-align: -0.02em;
}
.toc-mark svg {
  width: 11px;
  height: 11px;
  display: block;
}
.toc-mark.l2 svg {
  filter: drop-shadow(0 0 3px var(--textHighlight));
}
`

export default (() => ArticleTitle) satisfies QuartzComponentConstructor
