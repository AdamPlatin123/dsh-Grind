export interface WorkspaceFile {
    /** 绝对路径，交给现有的 /import。 */
    readonly path: string;
    readonly name: string;
    /** 相对工作区根目录，给界面看。 */
    readonly relative: string;
    readonly size: number;
}
export interface WorkspaceListing {
    readonly root: string;
    readonly files: readonly WorkspaceFile[];
    /** 符合格式的文件超过了本次返回的数量。 */
    readonly truncated: boolean;
    readonly limit: number;
}
export declare const WORKSPACE_LIMIT = 500;
/** 和 /import 认的格式同一套规则：Word、PPT、PDF 和原生读的 EPUB、Markdown、txt。 */
export declare const importable: (name: string) => boolean;
export declare function listWorkspaceFiles(cwd: string, limit?: number): Promise<WorkspaceListing>;
//# sourceMappingURL=workspace.d.ts.map