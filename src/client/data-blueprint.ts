/**
 * 大纲（学习蓝图）的学习者操作：请导师起草、试算、存成新版本、请导师重排、确认、读历史版本。
 *
 * - 都经 `request.ts` 发请求，出错时抛 `ApiError`（带 `code` 和 `issues`）。
 * - 保存和确认成功后用返回的 view 更新共享 store；试算不写存储、不唤醒导师，结果只给编辑中的表格用。
 * - 请求体只放接口认的字段（服务端用 strictObject 校验，多一个字段就会 400）。
 */
import type { Issue } from '../model/blueprint.js'
import type { GoalView } from '../model/derive.js'
import type { Blueprint, LearnerOp } from '../model/schema.js'
import { updateTutorRunning, updateView } from './goal-store.js'
import { request } from './request.js'

export interface BlueprintPreview {
  readonly ok: true
  readonly modules: Blueprint['modules']
  readonly warnings: readonly Issue[]
  readonly lessonCount: number
  readonly totalMinutes: number
}

/** 只唤醒导师、不返回 view 的写操作（起草、重排）。 */
export interface PromptedResponse {
  readonly ok: true
  readonly prompted: boolean
  readonly promptReason?: string
}

export interface BlueprintChange {
  readonly sessionId: string
  readonly basedOnRev: number
  readonly ops: readonly LearnerOp[]
}

function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** 用当前全部改动试算：返回改后的模块、课数、总分钟和学习者档的提示。 */
export function previewBlueprint({ sessionId, basedOnRev, ops }: BlueprintChange): Promise<BlueprintPreview> {
  return post<BlueprintPreview>('/blueprint/preview', { sessionId, basedOnRev, ops })
}

/** 把改动存成一个新版本（作者是学习者），可附一句说明。 */
export async function editBlueprint(input: BlueprintChange & { readonly note?: string | undefined }): Promise<GoalView> {
  const { sessionId, basedOnRev, ops, note } = input
  const body = { sessionId, basedOnRev, ops, ...(note ? { note } : {}) }
  const { view } = await post<{ readonly view: GoalView }>('/blueprint/edit', body)
  updateView(sessionId, view)
  return view
}

/** 还没有大纲、导师也没在跑时，请导师起草。新版本由导师工具写入，这里只更新导师在不在跑。 */
export async function requestDraft(sessionId: string): Promise<PromptedResponse> {
  const res = await post<PromptedResponse>('/blueprint/draft', { sessionId })
  updateTutorRunning(sessionId, res.prompted)
  return res
}

/** 把一句要求发给导师重排。和起草一样，新版本由导师工具写入。 */
export async function replanBlueprint(sessionId: string, text: string): Promise<PromptedResponse> {
  const res = await post<PromptedResponse>('/blueprint/replan', { sessionId, request: text })
  updateTutorRunning(sessionId, res.prompted)
  return res
}

/** 确认最新版；之后导师不能再改大纲。 */
export async function confirmBlueprint(sessionId: string, rev: number): Promise<GoalView> {
  const { view } = await post<{ readonly view: GoalView }>('/blueprint/confirm', { sessionId, rev })
  updateView(sessionId, view)
  return view
}

/** 读某个历史版本（只读查看）。 */
export async function fetchBlueprintRev(sessionId: string, rev: number): Promise<Blueprint> {
  const query = `sessionId=${encodeURIComponent(sessionId)}&rev=${rev}`
  const { blueprint } = await request<{ readonly blueprint: Blueprint }>(`/blueprint?${query}`)
  return blueprint
}
