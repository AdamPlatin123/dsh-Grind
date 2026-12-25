/** 关系图方框里的小图。旁边有名字，所以读屏时跳过。画的出处见 `art/README.md`。 */
import type { ReactNode } from 'react'

import type { Thing } from '../../model/lecture/things.js'
import astronaut from './art/thing-astronaut.webp'
import bulb from './art/thing-bulb.webp'
import cpu from './art/thing-cpu.webp'
import earth from './art/thing-earth.webp'
import ground from './art/thing-ground.webp'
import lamp from './art/thing-lamp.webp'
import people from './art/thing-people.webp'
import person from './art/thing-person.webp'
import ram from './art/thing-ram.webp'
import laptop from './art/thing-laptop.webp'
import phone from './art/thing-phone.webp'
import server from './art/thing-server.webp'
import file from './art/thing-file.webp'
import coins from './art/thing-coins.webp'
import shop from './art/thing-shop.webp'
import factory from './art/thing-factory.webp'
import bank from './art/thing-bank.webp'
import drop from './art/thing-drop.webp'
import ice from './art/thing-ice.webp'
import cloud from './art/thing-cloud.webp'
import tree from './art/thing-tree.webp'
import sun from './art/thing-sun.webp'
import torch from './art/thing-torch.webp'

const ART: Readonly<Record<Exclude<Thing, 'moon'>, string>> = { sun, earth, ground, person, people, astronaut, cpu, ram, lamp, torch, bulb, laptop, phone, server, file, coins, shop, factory, bank, drop, ice, cloud, tree }
const [WIDE, TALL] = [76, 52]

/** `x` 是正中间，`y` 是上边。月亮由程序画，亮的一半一定朝着光来的方向，`light` 是那个方向的度数。 */
export function ThingArt({ thing, x, y, light = 0 }: { readonly thing: Thing; readonly x: number; readonly y: number; readonly light?: number | undefined }): ReactNode {
  if (thing !== 'moon') return <image data-dt2-thing={thing} aria-hidden="true" href={ART[thing]} x={x - WIDE / 2} y={y} width={WIDE} height={TALL} />
  return (
    <g data-dt2-thing="moon" aria-hidden="true" className="dt2-moon" transform={`translate(${x} ${y + TALL / 2}) rotate(${Math.round(light)})`}>
      <circle r={23} /><path d="M0 -23A23 23 0 0 1 0 23Z" /><circle className="dt2-moon-edge" r={23} />
    </g>
  )
}
