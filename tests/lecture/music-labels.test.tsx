// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/music.js'

it('圈问频率比或拍频，读到的和正在讲的量一致', () => {
  function check(name: string, p: Record<string, number>, focus: string, id: string, zh: boolean, expected: string) {
    const View = views[name]!
    const box = document.createElement('div')
    box.innerHTML = renderToStaticMarkup(<svg><View uid="music" name={name} p={p} t={3} zh={zh} focus={focus} /></svg>)
    const node = box.querySelector(`[data-spot="${id}"]`)!
    expect(node.textContent?.replace(/\s+/g, ' ')).toBe(expected)
    expect(node.getAttribute('data-name')).toBe(node.textContent)
  }
  const pitch = { base: 440, steps: 12 }
  const forks = { fork: 440, gap: 2 }
  check('temperament', pitch, 'ratio', 'change', true, '频率比 2')
  check('temperament', pitch, 'difference', 'change', false, 'Increase 440 Hz')
  check('temperament', { ...pitch, steps: -12 }, 'difference', 'change', true, '降低 220 Hz')
  check('temperament', { ...pitch, steps: -12 }, 'difference', 'change', false, 'Decrease 220 Hz')
  check('temperament', { ...pitch, steps: 0 }, 'difference', 'change', true, '频差 0 Hz')
  check('beats', forks, 'hz', 'result', false, 'Beat frequency 2 Hz')
  check('beats', forks, 'amplitude', 'result', true, '同向叠加')
})
