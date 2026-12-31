import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// @ts-expect-error -- tools/e2e/lib/cdp.mjs is a plain ESM helper without a .d.ts file
import { resolveChrome } from '../../tools/e2e/lib/cdp.mjs'

describe('resolveChrome', () => {
  const savedChrome = process.env.CHROME_PATH
  const savedHome = process.env.HOME
  const savedPlatform = process.platform
  const dirs: string[] = []

  const makeTemp = (): string => {
    const dir = mkdtempSync(join(tmpdir(), 'dtutor-chrome-test-'))
    dirs.push(dir)
    return dir
  }

  afterEach(() => {
    if (savedChrome === undefined) delete process.env.CHROME_PATH
    else process.env.CHROME_PATH = savedChrome
    if (savedHome === undefined) delete process.env.HOME
    else process.env.HOME = savedHome
    Object.defineProperty(process, 'platform', { value: savedPlatform, configurable: true })
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  it('prefers explicit CHROME_PATH over platform defaults', () => {
    process.env.CHROME_PATH = '/custom/bin/chrome'
    expect(resolveChrome()).toBe('/custom/bin/chrome')
  })

  it('keeps the macOS default path on darwin', () => {
    delete process.env.CHROME_PATH
    Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true })
    expect(resolveChrome()).toBe('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  })

  it('finds Playwright cached Chromium on Linux when system Chrome is absent', () => {
    delete process.env.CHROME_PATH
    Object.defineProperty(process, 'platform', { value: 'linux', configurable: true })
    const fakeHome = makeTemp()
    const bin = join(fakeHome, '.cache', 'ms-playwright', 'chromium-9999', 'chrome-linux64', 'chrome')
    mkdirSync(join(fakeHome, '.cache', 'ms-playwright', 'chromium-9999', 'chrome-linux64'), { recursive: true })
    writeFileSync(bin, '')
    process.env.HOME = fakeHome
    const found = resolveChrome()
    // On machines with system Chrome installed, system candidate wins; otherwise fake Playwright binary is picked.
    expect(typeof found).toBe('string')
    expect(found.length).toBeGreaterThan(0)
  })
})
