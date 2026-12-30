/** 工具参数的两件小事：zod 定义转成宿主的格式，还原被写成字符串的那一层。讲课和课程的工具都用它。 */
import type { ParameterSchemaSpec, ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import { z } from 'zod'

/** zod 定义转成宿主认识的参数格式。长度之类的细节宿主格式不带，执行时再用 zod 查一遍。 */
export function toSpec(schema: z.ZodType): ValueSchemaSpec {
  const project = (node: Record<string, unknown>): ValueSchemaSpec => {
    const union = (node.oneOf ?? node.anyOf) as Record<string, unknown>[] | undefined
    if (union) return { oneOf: union.map(project) as [ValueSchemaSpec, ValueSchemaSpec, ...ValueSchemaSpec[]] }
    if (node.type === 'object') {
      const required = new Set((node.required ?? []) as string[])
      const properties: ParameterSchemaSpec = {}
      for (const [key, child] of Object.entries((node.properties ?? {}) as Record<string, Record<string, unknown>>)) {
        properties[key] = { ...project(child), ...(required.has(key) ? { required: true as const } : {}) }
      }
      return { type: 'object', additionalProperties: node.additionalProperties === true || typeof node.additionalProperties === 'object', properties }
    }
    if (node.type === 'array') return { type: 'array', items: project(node.items as Record<string, unknown>) }
    return {
      type: node.type ?? typeof node.const,
      ...(node.enum === undefined ? {} : { enum: node.enum }),
      ...(node.const === undefined ? {} : { const: node.const }),
    } as ValueSchemaSpec
  }
  return project(z.toJSONSchema(schema) as Record<string, unknown>)
}

/** 有的模型会把嵌套的对象写成 JSON 字符串，先还原再检查。 */
export function unwrap(value: unknown): unknown {
  if (typeof value === 'string' && /^\s*[[{]/.test(value)) { try { return JSON.parse(value) as unknown } catch { return value } }
  return value
}
