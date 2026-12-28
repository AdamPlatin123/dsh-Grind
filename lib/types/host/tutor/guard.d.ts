export declare const CONSECUTIVE_FAILURE_LIMIT = 3;
export declare const STOP_RETRY_HINT = "Stop calling this tool after repeated failures. Tell the learner in one brief sentence that the tutor hit a recording error, then follow Next in [Diagnostic Tutor State] or stop and wait for the learner.";
export declare class ToolFailureGuard {
    private readonly counts;
    private sessionCounts;
    clearSession(sessionId: string): void;
    getCount(sessionId: string, toolName: string): number;
    /** 包装单次工具执行：成功清零；连续失败达到上限时在报错末尾追加停止提示。 */
    run<T>(toolName: string, sessionId: string | undefined, task: () => Promise<T>): Promise<T>;
}
//# sourceMappingURL=guard.d.ts.map