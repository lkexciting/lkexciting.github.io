import { FilePath, QUARTZ, joinSegments } from "../../util/path"
import { QuartzEmitterPlugin } from "../types"
import fs from "fs"
import { dirname } from "path"

/**
 * 把 quartz/static/os-lab-platform/（OS 上机考试练习平台前端）
 * 拷贝到输出目录的 OS/练习平台/ 下，使其挂在 OS 课程路径上。
 * 平台源文件放在仓库 static 中，避免 content/ 被 sync-notes.mjs 重建时删掉。
 */
export const OsLabPlatform: QuartzEmitterPlugin = () => ({
  name: "OsLabPlatform",
  async *emit({ argv }) {
    const srcDir = joinSegments(QUARTZ, "static", "os-lab-platform")
    const destDir = joinSegments(argv.output, "OS", "练习平台")
    const files = ["index.html", "style.css", "app.js", "problems.js", "handbook.js"]
    for (const f of files) {
      const src = joinSegments(srcDir, f) as FilePath
      const dest = joinSegments(destDir, f) as FilePath
      await fs.promises.mkdir(dirname(dest), { recursive: true })
      await fs.promises.copyFile(src, dest)
      yield dest
    }
  },
  async *partialEmit() {},
})
