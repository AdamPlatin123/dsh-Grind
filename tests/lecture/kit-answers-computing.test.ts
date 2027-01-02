/** 计算机六科的素材拿课本题对答案：数是课本上的，或者另外算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { CODING, pieces, regexRun } from '../../src/model/lecture/chalk/kit-coding.js'
import { DEEP } from '../../src/model/lecture/chalk/kit-deep.js'
import { GRAPHS } from '../../src/model/lecture/chalk/kit-graphs.js'
import { NETS } from '../../src/model/lecture/chalk/kit-nets.js'
import { ROUTE } from '../../src/model/lecture/chalk/kit-route.js'
import { SHARE } from '../../src/model/lecture/chalk/kit-share.js'
import { hamming, STACK } from '../../src/model/lecture/chalk/kit-stack.js'
import { bTree, radixRun, shellRun, STORES } from '../../src/model/lecture/chalk/kit-stores.js'
import { crcRun, shortIpv6, TALK } from '../../src/model/lecture/chalk/kit-talk.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]

const CASES: readonly Case[] = [
  // 计算机网络
  ['protocol-talk', { how: 'dhcp' }, { count: 4 }],
  ['packet-fields', { how: 'tcp' }, { size: 20 }],
  ['packet-fields', { how: 'udp' }, { size: 8 }],
  ['packet-fields', { how: 'ipv6' }, { size: 40 }],
  ['packet-fields', { how: 'ethernet' }, { size: 18 }],
  // 1 km、2×10⁵ km/s、1 Gbit/s：最短帧 10⁴ 位
  ['cable-clash', { length: 1000, speed: 200, rate: 1000 }, { worst: 10, least: 10000 }],
  ['cable-clash', { length: 2500, speed: 200, rate: 10 }, { worst: 25, least: 250 }],
  ['channel-limit', { B: 3, snr: 30, levels: 4 }, { C: 29.902, N: 12, best: 12 }],
  ['channel-limit', { B: 3, snr: 20, levels: 1024 }, { C: 19.975, best: 19.975 }],
  ['wait-your-turn', { a: 3, b: 7 }, { first: 'A' }],
  ['firewall-rules', { rules: ['allow tcp 443', 'deny tcp 22', 'allow tcp any', 'deny any'], packet: 'tcp 80' }, { out: '放行' }],
  ['firewall-rules', { rules: ['allow tcp 443', 'deny tcp 22', 'allow tcp any', 'deny any'], packet: 'udp 53' }, { out: '拦下' }],
  ['ipv6-short', { address: 'FF01:0:0:0:0:0:0:101' }, { many: 6 }],
  ['port-doors', { ports: ['80', '443'], names: ['网站', '加密网站'], to: '80' }, { who: '网站' }],
  // 15 Gbit、服务器 30 Mbit/s、每人下载 2 上传 0.7 Mbit/s、1000 个人
  ['file-swarm', { F: 15000, us: 30, d: 2, u: 0.7, N: 100 }, { cs: 50000, p2p: 15000 }],
  ['file-swarm', { F: 15000, us: 30, d: 2, u: 0.3, N: 100 }, { p2p: 25000 }],
  ['vlan-ports', { vlans: ['10', '10', '20', '10', '20', '30'], from: 3 }, { got: 1 }],
  ['break-loops', { links: ['1-2', '1-3', '2-3', '2-4', '3-4'] }, { cut: 2, far: 2 }],
  ['as-route', { paths: ['AS2 AS5 AS9', 'AS3 AS9', 'AS4 AS6 AS7 AS9'] }, { least: 2 }],
  ['trace-route', { hops: 3 }, { sent: 4 }],
  // 操作系统
  ['read-write-lock', { kinds: ['r', 'r', 'w', 'r'], come: [0, 1, 2, 3], long: [4, 4, 3, 4], how: 'readers first' }, { wait: 5, all: 10 }],
  ['read-write-lock', { kinds: ['r', 'r', 'w', 'r'], come: [0, 1, 2, 3], long: [4, 4, 3, 4], how: 'fair' }, { wait: 3, all: 12 }],
  ['dining-round', { n: 5, fix: 'none' }, { stuck: '会' }],
  ['dining-round', { n: 5, fix: 'one fewer' }, { stuck: '不会' }],
  ['dining-round', { n: 6, fix: 'last one starts right' }, { stuck: '不会' }],
  ['copy-on-write', { pages: 4, write: 3 }, { frames: 5, saved: 3 }],
  ['into-kernel', {}, { switches: 2 }],
  ['fit-holes', { holes: [100, 500, 200, 300, 600], asks: [212, 417, 112, 426], how: 'first' }, { failed: 1 }],
  ['fit-holes', { holes: [100, 500, 200, 300, 600], asks: [212, 417, 112, 426], how: 'best' }, { failed: 0 }],
  ['fit-holes', { holes: [100, 500, 200, 300, 600], asks: [212, 417, 112, 426], how: 'worst' }, { failed: 1 }],
  ['segment-table', { table: ['1400 1000', '6300 400', '4300 400'], seg: 2, offset: 53 }, { address: 4353 }],
  ['segment-table', { table: ['1400 1000', '6300 400', '4300 400'], seg: 0, offset: 1222 }, { bad: '越界' }],
  ['working-set', { refs: [2, 6, 1, 5, 7, 7, 7, 7, 5, 1], window: 10, t: 10 }, { size: 5 }],
  ['feedback-queues', { burst: [5, 10, 20], quanta: [4, 8, 16] }, { mean: 22.3333, all: 35 }],
  ['file-blocks', { table: ['217:618', '618:339', '339:end'], start: 217 }, { count: 3 }],
  ['free-bitmap', { bits: '1101001000111000', need: 3 }, { at: 7, free: 9 }],
  ['thread-share', { threads: 3 }, { stacks: 3, heaps: 1 }],
  ['double-buffer', { T: 100, C: 50, P: 50, blocks: 5, how: 'single' }, { all: 800, each: 150 }],
  ['double-buffer', { T: 100, C: 50, P: 50, blocks: 5, how: 'double' }, { all: 600, each: 100 }],
  ['path-tree', { paths: ['home/ann/notes.txt', 'etc/hosts'], find: '/home/ann/notes.txt' }, { deep: 3 }],
  // 组成原理
  ['hamming-code', { data: '10011010', wrong: 10 }, { bad: 10, checks: 4 }],
  ['hamming-code', { data: '1011', wrong: 0 }, { bad: 0, checks: 3 }],
  ['raid-stripes', { level: '5', disks: 4, lost: 2 }, { use: 3, safe: '救得回来' }],
  ['raid-stripes', { level: '0', disks: 4, lost: 2 }, { use: 4, safe: '丢' }],
  ['raid-stripes', { level: '10', disks: 4, lost: 1 }, { use: 2 }],
  ['chip-array', { words: 4, bits: 4, toWords: 16, toBits: 8 }, { chips: 8, inside: 12, pick: 2 }],
  ['disk-access', { rpm: 7200, seek: 9, sectors: 400 }, { wait: 4.1667, all: 13.1875 }],
  ['write-policy', { ops: ['wA', 'wA', 'wB', 'rA', 'rC', 'wC'], how: 'back', lines: 2 }, { writes: 1 }],
  ['write-policy', { ops: ['wA', 'wA', 'wB', 'rA', 'rC', 'wC'], how: 'through', lines: 2 }, { writes: 4 }],
  ['shift-add', { a: '1011', b: '1101' }, { product: 143 }],
  ['five-parts', { op: '×', a: 7, b: -5 }, { out: -35 }],
  ['dram-leak', { half: 60, refresh: 120, least: 25 }, { left: 25, longest: 120 }],
  // 数据结构
  ['array-address', { base: 1000, size: 4, n: 6, i: 3 }, { address: 1012 }],
  ['linked-nodes', { shape: 'single', values: ['A', 'B', 'C'], act: 'insert', place: 1, value: 'X' }, { links: 2 }],
  ['linked-nodes', { shape: 'double', values: ['A', 'B', 'C'], act: 'insert', place: 1, value: 'X' }, { links: 4 }],
  ['linked-nodes', { shape: 'double', values: ['A', 'B', 'C'], act: 'delete', place: 2 }, { moves: 0 }],
  ['packed-matrix', { n: 5, i: 4, j: 2 }, { index: 7, room: 15 }],
  ['packed-matrix', { n: 5, i: 2, j: 4 }, { index: 7 }],
  ['fenwick', { list: [3, 2, 5, 1, 4, 6, 2, 7], i: 7 }, { sum: 23, pieces: 3 }],
  ['bucket-pass', { list: [278, 109, 63, 930, 589, 184, 505, 269] }, { passes: 3 }],
  ['b-tree', { keys: [10, 20, 30, 40, 50, 60, 70, 80, 90], m: 3, find: 60 }, { reads: 2, levels: 3 }],
  ['graph-store', { links: ['A-B', 'A-C', 'B-C', 'C-D'], node: 'C' }, { degree: 3, cells: 16, items: 8 }],
  ['all-pairs', { links: ['A>B 4', 'A>C 11', 'B>A 6', 'B>C 2', 'C>A 3'] }, { changes: 3 }],
  ['critical-path', { links: ['1>2 6', '1>3 4', '1>4 5', '2>5 1', '3>5 1', '4>6 2', '5>7 9', '5>8 7', '6>8 4', '7>9 2', '8>9 4'] }, { all: 18, loose: 3 }],
  ['strong-parts', { links: ['A>B', 'B>C', 'C>A', 'C>D', 'D>E', 'E>F', 'F>D', 'E>G'] }, { count: 3 }],
  ['range-table', { sizes: [30, 35, 15, 5, 10, 20, 25] }, { least: 15125 }],
  ['split-merge', { list: [8, 3, 5, 1, 7] }, { levels: 3 }],
  ['merge-runs', { runs: ['5 12 30', '8 9 41', '3 20 22'] }, { ways: 3 }],
  // 编程和数据库
  ['class-objects', {}, { copies: 1 }],
  ['yield-turns', { values: ['0', '1', '4', '9'], stop: 3 }, { made: 3, saved: 1 }],
  ['regex-walk', { pattern: '[a-z]+\\d*@\\w+', text: 'bob42@mail' }, { ok: '对上了' }],
  ['regex-walk', { pattern: 'a+b', text: 'aaac' }, { ok: '没有' }],
  ['lock-cross', { order: 'crossed' }, { stuck: '会' }],
  ['lock-cross', { order: 'same order' }, { stuck: '不会' }],
  ['cache-through', { asks: 1000, exists: 90, fix: 'none' }, { past: 100 }],
  ['cache-through', { asks: 1000, exists: 90, fix: 'bloom filter' }, { past: 0 }],
  ['sub-query', { rows: ['Ann 82', 'Bob 95', 'Cid 70', 'Dan 91'], how: 'above average' }, { rows: 2 }],
  ['sub-query', { rows: ['Ann 82', 'Bob 95', 'Cid 70', 'Dan 91'], how: 'the largest' }, { rows: 1 }],
  ['api-call', { method: 'GET', path: '/users/7', code: '404' }, { who: '发请求的' }],
  ['api-call', { method: 'GET', path: '/users/7', code: '500' }, { who: '服务器' }],
  ['pattern-shape', { pattern: 'singleton' }, { callers: 3 }],
  // 人工智能
  ['loss-curves', { shape: 'underfitting' }, { gap: '欠拟合' }],
  ['optimizer-race', { rate: 0.05, steep: 10, steps: 20 }, { r0: 1.434 }],
  ['position-waves', { d: 8, pos: 5 }, { v0: -0.959, v1: 0.479, v2: 0.05 }],
  ['batch-norm', { list: [2, 4, 6, 8] }, { first: -1.34164 }],
  ['dropout-net', { keep: 60 }, { kept: 0.6 }],
  ['quantise-weights', { list: [-0.82, -0.31, 0.07, 0.44, 0.93], bits: 3 }, { step: 0.31, worst: 0.13, less: 10.6667 }],
  ['forest-vote', { votes: ['cat', 'dog', 'cat', 'cat', 'dog'] }, { answer: 'cat', most: 3 }],
  ['forward-pass', { x: [1, 2], layer1: ['0.5 -1 1', '1 0.5 0'], layer2: ['2 -1 0.5'], act: 'relu' }, { out: -1.5 }],
  ['forward-pass', { x: [1, 2], layer1: ['0.5 -1 1', '1 0.5 0'], layer2: ['2 -1 0.5'], act: 'none' }, { out: -2.5 }],
  ['game-tree', { leaves: [3, 12, 8, 2, 4, 6, 14, 5, 2], each: 3 }, { best: 3, skipped: 2 }],
  ['lstm-gates', { old: 0.8, forget: 0.5, fresh: 0.6, take: 0.9, give: 0.7 }, { memory: 0.94, said: 0.51466 }],
  ['transformer-stack', { d: 768, heads: 12 }, { each: 64 }],
  ['expert-router', { scores: [1.2, 0.3, 2.1, -0.5, 0.8, 1.7], top: 2 }, { idle: 4, share: 59.9 }],
  ['agent-loop', {}, { runs: '外面的程序' }],
  ['pull-push', { near: 1.8, far: 2.2, margin: 1 }, { loss: 0.6 }],
  ['pull-push', { near: 1, far: 3, margin: 1 }, { loss: 0 }],
  ['gan-densities', { real: 1.5, fake: -1.5, spread: 1 }, { half: 0.0109869 }],
  ['vae-latent', { mean: 0.8, spread: 0.5, noise: 1.2 }, { z: 1.4 }],
  ['overlap-score', { truth: [1, 1, 4, 4], guess: [3, 2, 4, 4] }, { iou: 0.230769, dice: 0.375 }],
  ['more-pictures', { n: 1000 }, { all: 6000 }],
]

it.each(CASES)('%s 算得对', (of, fields, want) => {
  const made: Chalk = { type: 'chalk', id: 'k', domain: 'kit', example: true, parts: [{ id: 'm', kind: 'use', of, ...fields }] }
  expect(engine.check(made)).toEqual([])
  const got = new Map(new Kit(made, true, false).board().reads.map((read) => [read.id.replace('m/', ''), read]))
  for (const [id, value] of Object.entries(want)) {
    const read = got.get(id)
    if (typeof value === 'string') expect(read?.options?.[read.value] ?? '', `${of} ${id}`).toContain(value)
    else expect(Math.abs((read?.value ?? NaN) - value), `${of} ${id}: ${read?.value}`).toBeLessThanOrEqual(Math.max(1e-6, Math.abs(value) * 6e-4))
  }
})

it('一步步走出来的那几样，走完的样子和课本一样', () => {
  expect(crcRun('101001', '1101').rest).toBe('001')
  expect(crcRun('1010001101', '110101').rest).toBe('01110')
  expect(shortIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329')?.short).toBe('2001:db8::ff00:42:8329')
  expect(hamming('10011010').code.slice(1).join('')).toBe('011100101010')
  const list = [49, 38, 65, 97, 76, 13, 27, 50], sorted = [...list].sort((a, b) => a - b)
  expect(shellRun(list, [4, 2, 1])[0]).toEqual([49, 13, 27, 50, 76, 38, 65, 97])
  expect(shellRun(list, [4, 2, 1]).at(-1)).toEqual(sorted)
  expect(radixRun([278, 109, 63, 930, 589, 184, 505, 269]).map(({ after }) => after)[0]).toEqual([930, 63, 184, 505, 278, 109, 589, 269])
  expect(regexRun(pieces('a*ab')!, 'aaab')).toEqual({ took: [2, 1, 1], ok: true })
  // B 树：换几组数，每个结点不超、不太空、从左到右是排好的、叶子一样深
  for (const m of [3, 4, 5]) for (let seed = 1; seed < 20; seed += 1) {
    const keys = [...new Set(Array.from({ length: 14 }, (_, i) => (seed * 37 + i * i * 17 + i * 53) % 101))], { root } = bTree(keys, m), deep = new Set<number>(), walked: number[] = []
    const walk = (at: typeof root, level: number, top: boolean): void => {
      expect(at.keys.length).toBeLessThan(m); if (!top) expect(at.keys.length).toBeGreaterThanOrEqual(Math.ceil(m / 2) - 1)
      if (!at.kids.length) { deep.add(level); walked.push(...at.keys); return }
      expect(at.kids.length).toBe(at.keys.length + 1)
      at.kids.forEach((kid, i) => { walk(kid, level + 1, false); if (i < at.keys.length) walked.push(at.keys[i]!) })
    }
    walk(root, 1, true)
    expect(deep.size).toBe(1); expect(walked).toEqual([...keys].sort((a, b) => a - b))
  }
})

it('没有数可对的才不在这张表里', () => {
  const have = new Set(CASES.map(([of]) => of)), look = ['crc-divide', 'share-line', 'tunnel-wrap', 'distance-tables', 'cell-handover', 'gap-sort']
  expect([TALK, ROUTE, SHARE, STACK, STORES, GRAPHS, CODING, NETS, DEEP].flat().map(({ name }) => name).filter((name) => !have.has(name) && !look.includes(name))).toEqual([])
})
