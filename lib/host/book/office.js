const TIMEOUT_MS = 90_000;
const LIMITS = { maxPixels: 8_000_000, maxDimension: 4096, maxBytes: 32 * 1024 * 1024 };
const source = (id, size, read) => ({ key: `diagnostic-tutor-book:${id}`, version: id, bytes: size, read: async () => ({ bytes: await read(), version: id }) });
export function hostOffice(ctx) {
    const kit = () => { const get = ctx.get; return (get.call(ctx, 'officeKit') ?? get.call(ctx, 'officeToPdf')); };
    return {
        ready: () => kit() !== undefined,
        draws: () => kit()?.renderImages !== undefined,
        toPdf: async (bytes, id, extension) => {
            const tool = kit();
            if (!tool)
                throw new Error('unavailable');
            // 对方会把缓冲区拿走，每次都给一份新的
            return (await tool.convert({ extension, priority: 'foreground', source: source(id, bytes.length, async () => new Uint8Array(bytes)) }, AbortSignal.timeout(TIMEOUT_MS))).pdf;
        },
        draw: async (pdf, id, pages, dpi) => {
            const tool = kit();
            if (!tool?.renderImages)
                return new Map();
            const bytes = await pdf();
            const { images } = await tool.renderImages({ extension: 'pdf', source: source(id, bytes.length, async () => new Uint8Array(bytes)), pages, dpi, maxImages: pages.length, ...LIMITS }, AbortSignal.timeout(TIMEOUT_MS)).catch((error) => {
                const { code, name } = error;
                ctx.logger.warn(`[diagnostic-tutor] could not draw ${pages.length} page(s) of a ${bytes.length}-byte PDF: ${typeof code === 'string' ? code : name ?? 'unknown'}`);
                throw error;
            });
            return new Map(images.map(({ page, png }, i) => [page ?? pages[i], png]));
        },
    };
}
//# sourceMappingURL=office.js.map