export function nameChat(ctx, sessionId, topic) {
    try {
        const titles = ctx.get('sessionTitle');
        const session = ctx.get('agents')?.get(sessionId)?.session;
        if (titles && session && !titles.get(session))
            titles.rename(session, topic);
    }
    catch (error) {
        ctx.logger.warn(`[diagnostic-tutor] could not name the chat: ${String(error)}`);
    }
}
//# sourceMappingURL=name-chat.js.map