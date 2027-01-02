const serviceOf = (ctx, name) => ctx.get.call(ctx, name);
export const llmOf = (ctx) => serviceOf(ctx, 'llm');
/** 现在用哪个：单独给 DSH-Grind 选过就是那个，没有就是 DSH 里的。 */
export const chosenOf = (ctx, own) => own() ?? serviceOf(ctx, 'agentDefaultModel')?.currentSelection();
/** 问一次，等它说完。这些活不用多想，想得最少的那一档又快又省。没说完的带着原因抛出来。 */
export async function askOnce(llm, by, { system, content, most, think = false }, signal) {
    const call = await llm.prepareCall({ provider: by.provider, model: by.model }, signal, (controls, model) => {
        const least = model.reasoning?.efforts?.find(({ id }) => !think || id !== 'off')?.id;
        return { ...controls, maxTokens: Math.min(most, model.defaultMaxTokens ?? most), ...(least === undefined ? {} : { reasoningEffort: least }) };
    });
    let [text, tokens] = ['', 0];
    for await (const chunk of call.stream({ ...call.config, system, messages: [{ role: 'user', content }], signal })) {
        if (chunk.type === 'text-delta')
            text += chunk.text ?? '';
        else if (chunk.type === 'usage')
            tokens = (chunk.usage?.inputTokens ?? 0) + (chunk.usage?.outputTokens ?? 0);
        else if (chunk.type === 'finish' && (chunk.reason?.kind === 'error' || chunk.reason?.kind === 'aborted'))
            throw Object.assign(new Error('the model did not finish'), chunk.reason.failure);
    }
    return { text, tokens };
}
export const hostAsk = (ctx, own = () => null, most = 4000) => async (system, asked, signal) => {
    const [llm, by] = [llmOf(ctx), chosenOf(ctx, own)];
    if (!llm || !by)
        throw new Error('no model to ask');
    const { text, tokens } = await askOnce(llm, by, { system, content: [{ type: 'text', text: asked }], most }, signal);
    ctx.logger.debug(`[diagnostic-tutor] ${by.model} answered a side question for ${tokens} tokens`);
    return text;
};
//# sourceMappingURL=ask-model.js.map