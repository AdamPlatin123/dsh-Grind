/** DNS 和部分宿主的服务不接收取消信号。迟到的结果不再使用。 */
export declare function raceAbort<T>(pending: Promise<T>, signal: AbortSignal): Promise<T>;
//# sourceMappingURL=timeout.d.ts.map