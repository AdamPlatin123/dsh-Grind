export function guarded(handler) {
    return async (req, res, peer) => {
        if (peer === undefined) {
            res.statusCode = 401;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: { code: 'unauthorized' } }));
            return;
        }
        await handler(req, res);
    };
}
//# sourceMappingURL=trust-fence.js.map