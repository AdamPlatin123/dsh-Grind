import type { Context } from '@deepseek-ai/cordis';
export declare class NoRoomError extends Error {
}
export declare function openRoom(ctx: Context, workspaceId: string): Promise<string>;
export declare function openRoomAt(ctx: Context, cwd: string | undefined): Promise<string>;
//# sourceMappingURL=room.d.ts.map