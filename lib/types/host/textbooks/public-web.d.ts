export declare function isPublic(address: string): boolean;
interface Reply {
    status: number;
    data: Buffer;
    location?: string | undefined;
    size?: number | undefined;
    type?: string | undefined;
}
export type Load = (url: URL, address: string, pdf: boolean, signal: AbortSignal) => Promise<Reply>;
interface Options {
    pdf?: boolean;
    allow?: (url: URL) => boolean;
    signal?: AbortSignal;
    resolve?: (name: string) => Promise<string[]>;
    read?: Load;
}
export declare function probe(link: string, options?: Options): Promise<{
    url: string;
    text: string;
    bytes: number | null;
}>;
export {};
//# sourceMappingURL=public-web.d.ts.map