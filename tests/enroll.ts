/** 把一个假导师登记进宿主。DSH 0.4 去掉了 `agents.register`，照它原来的两步写，两代都能用。 */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'

export const enroll = (ctx: Context, agent: Agent) => ctx.effect(async function* () {
  yield ctx.agents.enter(agent)
  await ctx.agents.announce(agent, 'startup')
}, 'enroll()')
