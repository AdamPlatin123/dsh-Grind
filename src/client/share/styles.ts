/** 存成文件的那一页：没有 DSH 的主题可用，深色时要自己给出这几样颜色，取的是 DSH 深色主题的数值。 */
export const SHARE_STYLES = `
body { background: #ffffff; }
body[data-ds-dark-theme] {
  background: #151517; color-scheme: dark;
  --dsw-alias-bg-base: #151517; --dsw-alias-bg-layer-2: #2c2c2e;
  --dsw-alias-border-l1: rgba(255, 255, 255, 0.06); --dsw-alias-border-l2: rgba(255, 255, 255, 0.12);
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.08); --dsw-alias-interactive-bg-active: rgba(255, 255, 255, 0.14);
  --dsw-alias-label-primary: #f9fafb; --dsw-alias-label-secondary: #cdcfd4; --dsw-alias-label-tertiary: #9ea2ab;
  --dsw-alias-state-error-primary: #ff6b6b; --dsw-alias-scrollbar-bg-l1: #55555a;
}
.dt2-shared { height: 100%; display: flex; flex-direction: column; }
.dt2-shared > .dt2-wb-root { flex: 1 1 0; height: auto; background: var(--dt2-board); }
.dt2-shared-foot { flex: 0 0 auto; display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 18px; padding: 8px 16px; border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1)); color: var(--dsw-alias-label-secondary, #61666b); font-size: 12px; line-height: 1.6; text-align: center; }
.dt2-shared-foot a { color: inherit; text-underline-offset: 2px; }
`
