#!/usr/bin/env node
/**
 * 离线解包 Electron app.asar（只读源文件，不联网、不装依赖）。
 * 用法：node tools/e2e/asar-extract.mjs <app.asar> <空的目标目录>
 */
import {
  chmodSync, closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, openSync, readSync,
  readdirSync, readlinkSync, symlinkSync, writeSync,
} from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const [sourceArg, targetArg] = process.argv.slice(2)
if (!sourceArg || !targetArg) {
  console.error('usage: node asar-extract.mjs <app.asar> <empty-target-dir>')
  process.exit(2)
}

const source = resolve(sourceArg)
const target = resolve(targetArg)
const unpackedRoot = `${source}.unpacked`

if (existsSync(target) && readdirSync(target).length > 0) {
  console.error(`refusing to extract into a non-empty directory: ${target}`)
  process.exit(2)
}
mkdirSync(target, { recursive: true })

function inside(targetPath) {
  const rel = relative(target, targetPath)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error(`path escapes target directory: ${targetPath}`)
  }
  return targetPath
}

function checkName(name) {
  if (name === '' || name === '.' || name === '..' || name.includes('/') || name.includes('\\') || name.includes('\0')) {
    throw new Error(`unsafe entry name: ${JSON.stringify(name)}`)
  }
}

const fd = openSync(source, 'r')
const sizeBuffer = Buffer.alloc(8)
readSync(fd, sizeBuffer, 0, 8, 0)
const headerSize = sizeBuffer.readUInt32LE(4)
const headerBuffer = Buffer.alloc(headerSize)
readSync(fd, headerBuffer, 0, headerSize, 8)
const jsonLength = headerBuffer.readInt32LE(4)
const header = JSON.parse(headerBuffer.toString('utf8', 8, 8 + jsonLength))
const dataStart = 8 + headerSize

const CHUNK = 4 * 1024 * 1024
const chunk = Buffer.alloc(CHUNK)
let files = 0
let bytes = 0
let links = 0
let unpacked = 0

function copyPacked(entry, out) {
  const size = Number(entry.size)
  let position = dataStart + Number(entry.offset)
  const outFd = openSync(out, 'w')
  try {
    let remaining = size
    while (remaining > 0) {
      const length = Math.min(CHUNK, remaining)
      const read = readSync(fd, chunk, 0, length, position)
      if (read <= 0) throw new Error(`unexpected end of archive while reading ${out}`)
      writeSync(outFd, chunk, 0, read)
      position += read
      remaining -= read
    }
  } finally {
    closeSync(outFd)
  }
  bytes += size
}

function copyUnpacked(relPath, out) {
  const from = join(unpackedRoot, ...relPath.split('/'))
  const stat = lstatSync(from)
  if (stat.isSymbolicLink()) {
    const link = readlinkSync(from)
    inside(resolve(dirname(out), link))
    symlinkSync(link, out)
    links += 1
    return
  }
  copyFileSync(from, out)
  chmodSync(out, stat.mode & 0o777)
  unpacked += 1
}

function walk(node, relDir, parentUnpacked) {
  for (const [name, entry] of Object.entries(node.files)) {
    checkName(name)
    const relPath = relDir === '' ? name : `${relDir}/${name}`
    const out = inside(join(target, ...relPath.split('/')))
    const isUnpacked =
      parentUnpacked ||
      entry.unpacked === true ||
      (entry.files === undefined && entry.link === undefined && entry.offset === undefined)
    if (entry.files !== undefined) {
      mkdirSync(out, { recursive: true })
      walk(entry, relPath, isUnpacked)
    } else if (entry.link !== undefined) {
      const linkTarget = inside(join(target, ...String(entry.link).split('/')))
      mkdirSync(dirname(out), { recursive: true })
      symlinkSync(relative(dirname(out), linkTarget), out)
      links += 1
    } else if (isUnpacked) {
      mkdirSync(dirname(out), { recursive: true })
      copyUnpacked(relPath, out)
    } else {
      mkdirSync(dirname(out), { recursive: true })
      copyPacked(entry, out)
      if (entry.executable === true) chmodSync(out, 0o755)
      files += 1
    }
  }
}

try {
  walk(header, '', false)
} finally {
  closeSync(fd)
}

console.log(
  `extracted ${files} packed files (${(bytes / 1024 / 1024).toFixed(1)} MiB), ${unpacked} unpacked files, ${links} links -> ${target}`,
)
