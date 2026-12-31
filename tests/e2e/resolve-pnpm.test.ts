import { describe, expect, it } from 'vitest'

// @ts-expect-error -- tools/e2e/lib/resolve-pnpm.mjs is a plain ESM helper without a .d.ts file
import { formatPnpmWrapper, resolvePnpm } from '../../tools/e2e/lib/resolve-pnpm.mjs'

describe('resolvePnpm', () => {
  it('keeps standalone native pnpm binary directly executable', () => {
    const res = resolvePnpm('/home/u/.local/share/pnpm/pnpm', {
      realpath: (p: string) => p,
      readHead: () => '\u007fELFbinary',
    })
    expect(res).toEqual({ path: '/home/u/.local/share/pnpm/pnpm', useNode: false })
    expect(formatPnpmWrapper('/opt/node/bin/node', res)).toBe(
      "#!/bin/sh\nexec '/home/u/.local/share/pnpm/pnpm' \"$@\"\n",
    )
  })

  it('unwraps Volta shim via `volta which pnpm` and resolves symlink to pnpm.mjs', () => {
    const realpaths: Record<string, string> = {
      '/home/u/.volta/bin/pnpm': '/home/u/.volta/bin/volta-shim',
      '/home/u/.volta/tools/image/packages/pnpm/bin/pnpm':
        '/home/u/.volta/tools/image/packages/pnpm/lib/node_modules/pnpm/bin/pnpm.mjs',
    }
    const res = resolvePnpm('/home/u/.volta/bin/pnpm', {
      realpath: (p: string) => realpaths[p] ?? p,
      exists: (p: string) => p === '/home/u/.volta/tools/image/packages/pnpm/bin/pnpm',
      voltaWhich: () => '/home/u/.volta/tools/image/packages/pnpm/bin/pnpm',
      readHead: () => '#!/usr/bin/env node\nconsole.log("pnpm")\n',
    })
    expect(res).toEqual({
      path: '/home/u/.volta/tools/image/packages/pnpm/lib/node_modules/pnpm/bin/pnpm.mjs',
      useNode: true,
    })
    expect(formatPnpmWrapper('/home/u/.volta/tools/image/node/24/bin/node', res)).toBe(
      "#!/bin/sh\nexec '/home/u/.volta/tools/image/node/24/bin/node' '/home/u/.volta/tools/image/packages/pnpm/lib/node_modules/pnpm/bin/pnpm.mjs' \"$@\"\n",
    )
  })

  it('preserves COREPACK_HOME when pnpm is a corepack shim', () => {
    const res = resolvePnpm('/usr/local/bin/pnpm', {
      env: { HOME: '/home/u' },
      home: '/home/u',
      realpath: () => '/usr/local/lib/node_modules/corepack/dist/pnpm.js',
      readHead: () => '#!/usr/bin/env node\nrequire("./lib/corepack.cjs").runMain(["pnpm", ...process.argv.slice(2)])\n',
    })
    expect(res).toEqual({
      path: '/usr/local/lib/node_modules/corepack/dist/pnpm.js',
      useNode: true,
      corepackHome: '/home/u/.cache/node/corepack',
    })
    expect(formatPnpmWrapper('/usr/local/bin/node', res)).toBe(
      "#!/bin/sh\nexec COREPACK_HOME='/home/u/.cache/node/corepack' '/usr/local/bin/node' '/usr/local/lib/node_modules/corepack/dist/pnpm.js' \"$@\"\n",
    )
  })

  it('respects explicit COREPACK_HOME from caller env', () => {
    const res = resolvePnpm('/usr/local/bin/pnpm', {
      env: { HOME: '/home/u', COREPACK_HOME: '/custom/corepack' },
      realpath: () => '/usr/local/lib/node_modules/corepack/dist/pnpm.js',
      readHead: () => '#!/usr/bin/env node\n',
    })
    expect(res.corepackHome).toBe('/custom/corepack')
  })

  it('safely quotes paths containing spaces and single quotes', () => {
    const script = formatPnpmWrapper("/opt/user's node/bin/node", {
      path: '/opt/my tools/pnpm.cjs',
      useNode: true,
    })
    expect(script).toBe("#!/bin/sh\nexec '/opt/user'\\''s node/bin/node' '/opt/my tools/pnpm.cjs' \"$@\"\n")
  })
})
