// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/memory.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>={},t=100000) {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg>
    <Frame uid="case" name={name} zh p={p} t={t} compact/>
  </svg>)
  const node=(key:string)=>box.querySelector('[data-spot="'+key+'"]')
  const text=(key:string)=>node(key)?.textContent
  return {box,text,node}
}


it('TLB 未命中与真正缺页分开计数，对照队列与主队列读取同一页',()=>{
  const a=scene('addressmap',{},4)
  expect(a.text('tlb')).toContain('未中')
  expect(a.text('faults')).toContain('缺页 0 次')
  expect(a.text('VPNr')).toBe(a.text('PFNr'))
  expect(scene('addressmap',{mode:2},5).text('faults')).toContain('缺页 1 次')
  const q=scene('eviction',{frames:4},7)
  expect(q.text('queued0')).toBe('2')
  expect(q.text('other-queued0')).toBe('1')
  expect(q.text('out')).toContain('1')
  expect(scene('eviction',{frames:4},12).text('conclusion')).toContain('多缺页 1 次')
})

it('偶数次翻转可漏检，同一字节的两跳片偏移基于原数据起点',()=>{
  expect(scene('parity',{},3).text('warn')).toContain('漏检')
  expect(scene('parity',{mask:2},3).text('warn')).toContain('不能定位')
  const q=scene('iproute',{},3)
  expect(q.text('parent-offset')).toBe('片偏移 185')
  expect(q.text('offset')).toBe('片偏移 185')
  expect(q.text('size')).toContain('[1480, 2080)')
  expect(scene('iproute',{df:1,payload:1000},3).text('blocked')).toContain('第 2 跳')
})

it('连续前缀确定 ACK，窗口恢复分支依据同一丢包值',()=>{
  const before=scene('tcpwindow',{},8)
  expect(before.text('sender')).toBe('发送端')
  expect(before.text('receiver')).toBe('接收端')
  expect(before.text('event')).toBe('第 4 段乱序到达')
  expect(before.text('ack')).toBe('ACK 101')
  expect(before.text('dup')).toBe('连续重复 ACK 2 次')
  expect(scene('tcpwindow',{},11).text('retry')).toBe('补发第 2 段')
  expect(scene('tcpwindow',{},12).text('event')).toBe('收到第 2 段')
  expect(before.text('recv2')).toBe('×')
  expect(before.text('recv4')).toBe('4')
  expect(scene('tcpwindow',{},12).text('ack')).toBe('ACK 101 → 501')
  const q=scene('congestion',{},8)
  expect(q.text('fast')).toBe('6 MSS')
  expect(q.text('timeout')).toBe('1 MSS')
  expect(q.text('ssthresh')).toContain('6 MSS')
})
