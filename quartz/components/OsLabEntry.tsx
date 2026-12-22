import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"

/** 仅在 OS 课程索引页顶部展示「上机考试练习平台」入口横幅 */
const OsLabEntry: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const slug = fileData.slug ?? ""
  // 仅在 OS 课程索引页渲染（该页由 FolderPage 覆盖生成，slug 为 OS/index）
  if (slug !== "OS" && slug !== "OS/index") return null
  return (
    <div class={classNames(displayClass, "os-lab-entry")}>
      <div class="os-lab-entry-icon">&gt;_</div>
      <div class="os-lab-entry-body">
        <div class="os-lab-entry-title">上机考试练习平台</div>
        <div class="os-lab-entry-desc">
          18 道编程题（题面 / 讲解 / 头文件 / 测试用例 / 参考答案）+ 复习手册，可在线写代码。
          判题需本机 gcc：在本机运行平台目录的 start.bat 后，本页即可连接本机判题。
        </div>
        <a class="os-lab-entry-btn" href="/OS/练习平台/">
          进入练习平台 →
        </a>
      </div>
    </div>
  )
}

OsLabEntry.css = `
.os-lab-entry {
  display: flex;
  gap: 0.9rem;
  align-items: flex-start;
  margin: 0 0 1.4rem 0;
  padding: 1.05rem 1.25rem;
  border-radius: 10px;
  background: var(--highlight);
  border: 1px solid var(--lightgray);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}
.os-lab-entry-icon {
  flex-shrink: 0;
  width: 2.4rem;
  height: 2.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--secondary);
  color: var(--light);
  font-family: var(--codeFont);
  font-weight: 700;
  font-size: 1rem;
}
.os-lab-entry-title {
  font-weight: 700;
  font-size: 1.02rem;
  margin-bottom: 0.25rem;
}
.os-lab-entry-desc {
  font-size: 0.86rem;
  color: var(--darkgray);
  line-height: 1.55;
  margin-bottom: 0.55rem;
}
.os-lab-entry-btn {
  display: inline-block;
  padding: 0.38rem 0.95rem;
  border-radius: 7px;
  background: var(--secondary);
  color: var(--light) !important;
  font-size: 0.88rem;
  font-weight: 600;
}
.os-lab-entry-btn:hover {
  text-decoration: none;
  filter: brightness(1.08);
}
`
export default (() => OsLabEntry) satisfies QuartzComponentConstructor
