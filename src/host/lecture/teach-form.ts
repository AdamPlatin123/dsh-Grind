/** Give the model the shape of a step before it has to choose among all the actions. */
import { parameterSchemaSpecToJsonSchema } from '@deepseek-ai/dsh-tools'
import type { JsonSchemaNode, ParameterSchemaSpec, ToolDefinition } from '@deepseek-ai/dsh-tools'
import { MAX_STEPS, StepSchema, TeachArgsSchema } from '../../model/lecture/schema.js'
import { toSpec } from './tool-spec.js'

// DSH accepts only boolean additionalProperties. Keep the open part shape so misplaced
// actions can reach unpackDraft. The actual field constraints still live in chalk-schema.
const flat = 'Direct fields only: number, boolean, string (<=256 chars), number[] or string[] (<=128 entries, <=96 chars each). No objects or nested arrays.'

function describe(node: JsonSchemaNode, notes: Record<string, string>) {
  const fields = node.properties
  if (!fields) return
  for (const [name, description] of Object.entries(notes)) {
    const field = fields[name]
    if (field) fields[name] = { description, ...field }
  }
}

export function teachParameters(): ToolDefinition['parameters'] {
  const spec = toSpec(TeachArgsSchema) as { properties: ParameterSchemaSpec }
  const form = parameterSchemaSpecToJsonSchema(spec.properties)
  form.properties.repair = { type:'string', description:'Only after rejection. Copy the returned ticket and step numbers to replace just those steps.' }
  describe(form, {
    kind: `lesson = next part (up to ${MAX_STEPS.lesson} steps). answer = reply to a pending hand or response (up to ${MAX_STEPS.answer}, no ask).`,
    title: 'Short part title, up to 60 characters.',
    steps: 'One part. Show each object at first use. Sample is syntax only. Use exact givens. Write conversions explicitly.',
    replyTo: 'For answer, copy pending IDs from state.',
    covers: '1-based lesson point numbers taught here (1-8).',
    missed: '1-based point numbers actually missed in a written response.',
    lesson: 'Course lesson ID from state, e.g. l2.',
  })
  const card=form.properties.card?.properties
  const terms=card?.words?.items
  if(terms)describe(terms,{
    en:'Required for Chinese terms.',
    plain:'For a beginner, describe and use the object before naming it. Use plain labels in the opening title, questions and first four steps unless the learner named it or chose direct/book. If the part ends sooner, introduce the new term later. Never pad the lesson.',
  })
  const goals=card?.see?.items
  if(goals)describe(goals,{
    with:'Action type or exact experiment name.',
    id:'Board id, not part id.',
  })
  const steps = form.properties.steps!
  steps.examples = [[
    { say: 'Take two stops A and B as an example.', do: { type: 'chalk', id: 'g', domain: 'graph', example: true,
      parts: [{ id: 'A', kind: 'vertex' }, { id: 'B', kind: 'vertex' }] } },
    { say: 'Connect them both ways.', do: { type: 'revise', target: 'g', add: [{ id: 'e', kind: 'edge', from: 'A', to: 'B' }] } },
    { say: 'Make that road one-way from A to B.', do: { type: 'revise', target: 'g', set: [{ id: 'e', directed: true }] } },
    { say: 'What changed?', do: { type: 'ask', question: 'Can you still go from B to A?' } },
  ]]
  const step = steps.items!
  describe(step, {
    say: `1-3 short spoken sentences, up to ${StepSchema.shape.say.maxLength} characters. Inline math in $…$.`,
    do: 'One optional action object. Each plane, table, term, write or ask belongs in its own step as do.type, never inside another action. Use a fresh board id (ASCII letter first, up to 32 letters/digits/_/-). target reuses a board id.',
  })
  for (const action of step.properties!.do!.oneOf!) {
    const type=action.properties?.type?.const
    if((type==='chalk'||type==='revise')&&action.properties?.at)
      action.properties.at={oneOf:[action.properties.at,{type:'string'}]}
    switch (type) {
      case 'chalk':
        describe(action, {
          domain: 'Use the part kinds and units of this domain.',
          parts: '1-80 objects, each with a unique local id and domain kind. ' + flat,
          focus: 'Part IDs in this drawing.',
          at: '0-based frame. Omit for the last frame.',
          example: 'True only for your own stated example.',
        })
        break
      case 'revise':
        describe(action, {
          target: 'Existing chalk board id, not a part id.',
          add: 'New parts in the same domain, each with id and kind. ' + flat,
          set: 'Existing part id plus changed fields only. Omit kind. ' + flat,
          drop: 'Part IDs to remove, including any incident links.',
          at: '0-based frame, start, end, or graph visit:n (BFS/DFS) or settle:n (Dijkstra), n starts at 1. Omit to keep the cursor.',
        })
        break
      case 'scene':
      case 'grow': {
        const list=action.properties?.[type==='scene'?'parts':'add']
        if(list?.items)describe(list.items,{sides:'Only for polygons, 3–12. Omit sides for a circle or dot.'})
        break
      }
      case 'physics':
        describe(action, {
          model: 'Match the setup and use the listed keys and units.',
          guess: 'Omit unless this exact model lists “guess:”. Never use guess to add a generic question.',
        })
        break
      case 'light':
      case 'fill':
        describe(action, { row: '1-based row.', col: '1-based column.' })
        break
      case 'ask':
        describe(action, {
          question: 'Only the final step of a lesson part.',
          point: '1-based lesson point number.',
          replies: 'One brief reply per option in order, then one for skipping. End both the ask object and its step after replies.',
        })
    }
  }
  return { ...form }
}
