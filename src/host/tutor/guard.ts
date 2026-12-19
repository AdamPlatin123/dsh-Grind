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
  private readonly counts = new Map<string, Map<string, number>>()

  private sessionCounts(sessionId: string): Map<string, number> {
    let counts = this.counts.get(sessionId)
    if (!counts) {
      counts = new Map()
      this.counts.set(sessionId, counts)
    }
    return counts
  }

  clearSession(sessionId: string): void {
    this.counts.delete(sessionId)
  }

  getCount(sessionId: string, toolName: string): number {
    return this.counts.get(sessionId)?.get(toolName) ?? 0
  }

  /** 包装单次工具执行：成功清零；连续失败达到上限时在报错末尾追加停止提示。 */
  async run<T>(toolName: string, sessionId: string | undefined, task: () => Promise<T>): Promise<T> {
    if (sessionId === undefined) return task()
    // 只更新本次调用开始时的计数表，避免会话销毁后迟到的结果污染同 ID 的新会话。
    const counts = this.sessionCounts(sessionId)
    try {
      const result = await task()
      counts.delete(toolName)
      return result
    } catch (error: unknown) {
      if (toolName === 'tutor_blueprint' && !(error instanceof BlueprintValidationError)) throw error
      const failures = (counts.get(toolName) ?? 0) + 1
      counts.set(toolName, failures)
      if (failures >= CONSECUTIVE_FAILURE_LIMIT) {
        const base = error instanceof Error ? error.message : String(error)
        throw new Error(`${base}\n${STOP_RETRY_HINT}`, { cause: error })
      }
      throw error
    }
  }
}
