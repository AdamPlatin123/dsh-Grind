/** DNS 和部分宿主的服务不接收取消信号。迟到的结果不再使用。 */
export async function raceAbort(pending, signal) {
    let stop;
    const timeout = new Promise((_, reject) => {
        stop = () => reject(new Error('cancelled'));
        if (signal.aborted)
            stop();
        else
            signal.addEventListener('abort', stop, { once: true });
    });
    try {
        return await Promise.race([pending, timeout]);
    }
    finally {
        signal.removeEventListener('abort', stop);
    }
}
//# sourceMappingURL=timeout.js.map