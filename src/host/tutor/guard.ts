/**
 * 导师工具连续失败上限（降级阶梯第 1 级）。
 *
 * - 按「会话 × 工具名」分别计数，存在内存里（宿主重启后清零）。
 * - 只在同一工具成功时清零。蓝图只计校验失败，阶段或版本冲突不影响计数。
 * - 第 3 次失败时仅首次起草会生成骨架，重排和其他工具在报错末尾追加停止重试提示。
 */
import { BlueprintValidationError } from '../../model/blueprint.js'

export const CONSECUTIVE_FAILURE_LIMIT = 3

export const STOP_RETRY_HINT =
  'Stop calling this tool after repeated failures. Tell the learner in one brief sentence that the tutor hit a recording error, then follow Next in [Diagnostic Tutor State] or stop and wait for the learner.'

export class ToolFailureGuard {
  /** key = `${sessionId}\0${toolName}`，仅保存在内存中，宿主重启即清零。 */
  private readonly counts = new Map<string, number>()

  private key(sessionId: string, toolName: string): string {
    return `${sessionId}\0${toolName}`
  }

  getCount(sessionId: string, toolName: string): number {
    return this.counts.get(this.key(sessionId, toolName)) ?? 0
  }

  recordSuccess(sessionId: string, toolName: string): void {
    this.counts.delete(this.key(sessionId, toolName))
  }

  recordFailure(sessionId: string, toolName: string): number {
    const k = this.key(sessionId, toolName)
    const next = (this.counts.get(k) ?? 0) + 1
    this.counts.set(k, next)
    return next
  }

  /** 包装单次工具执行：成功清零；连续失败达到上限时在报错末尾追加停止提示。 */
  async run<T>(toolName: string, sessionId: string | undefined, task: () => Promise<T>): Promise<T> {
    try {
      const result = await task()
      if (sessionId !== undefined) this.recordSuccess(sessionId, toolName)
      return result
    } catch (error: unknown) {
      if (sessionId === undefined) throw error
      if (toolName === 'tutor_blueprint' && !(error instanceof BlueprintValidationError)) throw error
      const failures = this.recordFailure(sessionId, toolName)
      if (failures >= CONSECUTIVE_FAILURE_LIMIT) {
        const base = error instanceof Error ? error.message : String(error)
        throw new Error(`${base}\n${STOP_RETRY_HINT}`, { cause: error })
      }
      throw error
    }
  }
}
