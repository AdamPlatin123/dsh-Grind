/** 「耳朵」：听学习者说话、变成字的那一头。正式的在 `host-ear.ts`；没有宿主的地方（比如试玩的网页）可以换一只。 */

/** 在哪里转成字。`local`：就在这台电脑上。`cloud`：发给 DeepSeek，要花钱。`browser`：交给浏览器。`script`：念写好的示范，不是真的在听。 */
export type EarKind = 'local' | 'cloud' | 'browser' | 'script'
export type EarTrouble = 'no-mic' | 'denied' | 'no-account' | 'no-balance' | 'busy' | 'failed'

export interface EarHooks {
  /** 现在的声音有多响，0 到 1。`speaking`：听得出有人在说话。 */
  readonly onLevel: (level: number, speaking: boolean) => void
  /** 一段话变成了字。`tag` 是说这段话时的记号。按说的先后来。没听出字来就是空的。 */
  readonly onText: (text: string, tag: number) => void
  /** 还有几段没变成字。 */
  readonly onPending: (count: number) => void
  /** 出了岔子。没转成字的那几段还留着，`retry` 能再试。 */
  readonly onTrouble: (trouble: EarTrouble) => void
}
export interface Hearing {
  /** 从现在起说的话记在 `tag` 名下：学习者换了一处来指。 */
  mark(tag: number): void
  /** 不听了，马上放开麦克风。已经说的那几段照样变成字，等它们都好了才算完。 */
  stop(): Promise<void>
  /** 没转成的几段再试一次。 */
  retry(): void
  /** 全都不要了。 */
  drop(): void
}
export interface Ear {
  readonly kind: EarKind
  /** 开始听。要到麦克风才算开始；要不到就抛 `EarError`。 */
  open(tag: number, hooks: EarHooks): Promise<Hearing>
}
export class EarError extends Error {
  constructor(readonly trouble: EarTrouble) { super(trouble) }
}
/** 能用哪几只，合适的排前面。一只都没有时说差什么。 */
export interface EarOffer { readonly ears: readonly Ear[]; readonly lack?: 'no-account' | 'unprepared' | 'no-mic' | 'unknown' }
