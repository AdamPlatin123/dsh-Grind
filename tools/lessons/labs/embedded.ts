import type {Example,Pair} from './cases.js'

export const subject:Pair=['嵌入式系统','Embedded systems']
export const examples:Record<string,Example>={
  gpio:{
    setup:['一盏 LED 接在 GPIO 上。现在只知道输出锁存位写了 1。','An LED is connected to a GPIO pin. All we know is that 1 was written to the output latch.'],
    ask:['只知道写了 1，亮和灭还有几种可能？','With just the latch bit set to 1, how many LED states are possible?'],
    lecture:[
      ['亮和灭都有可能。先查推挽输出是否已使能、引脚有没有被复用，再看 LED 怎么接、是否限流和供电是否足够。','Both are possible. Check that push-pull GPIO drives the pin, then check the wiring, series resistor and supply.','end','possible'],
      ['现在确认是推挽输出，没有复用。已串电阻，电源也足够。写 1 接通上侧开关，引脚电位是 VDD。','Push-pull GPIO is enabled, with a series resistor and enough supply voltage. Writing 1 closes the upper switch and brings the pin to VDD.','pin','pin',{mode:1,load:1}],
      ['把阳极这一侧接到同一电源，阴极接引脚。支路两端同为 VDD，电流为零，灯灭。','Connect the anode side to the same supply and the cathode to the pin. Both ends sit at VDD. No current flows and the LED stays off.','end','led',{wire:2}],
      ['仍写 1。换成阳极接引脚，另一端接地。现在比较整条支路的两个端点，一个在 VDD，一个在地。','Keep the latch at 1. Move the anode to the pin and return the other end to ground. The branch now spans VDD and ground.','leads','far',{wire:1}],
      ['沿箭头看。电流经过上侧开关，从引脚流出，穿过 LED 和电阻回到地，灯亮。','Follow the arrows. Current leaves the pin through the LED and resistor to ground. The LED lights.','end','current'],
      ['接线不动，改写 0。下侧开关接通，引脚和支路另一端都接地，灯灭。','Keep the wiring and write 0. The lower switch closes. Both ends are at ground and the LED goes out.','end','led',{bit:0}],
      ['换回阴极接引脚。电流从电源经电阻和 LED 流入引脚，经过下侧开关回到地。写 0 也能点亮。','Reconnect the cathode to the pin. Current flows from VDD through the resistor and LED into the pin and down to ground. A 0 now lights the LED.','end','current',{wire:2}],
    ],
  },
  pwm:{
    setup:['计数时钟为 1 MHz，从 0 数到 999 后回到 0。计数值小于 250 时输出高电平。','A 1 MHz timer counts from 0 through 999 and wraps to 0. The output is high when the count is below 250.'],
    ask:['计数器回到 0 之前，完整走过几拍？','How many full ticks pass before the counter returns to 0?'],
    lecture:[
      ['时钟每微秒走一拍。0 占第一拍，999 占第一千拍。回到 0 正好过了 1 毫秒。','One tick takes a microsecond. Count 0 takes the first tick and 999 the thousandth. The wrap takes 1 ms.','end','ticks'],
      ['看放大的这一格。249 还小于 250，输出仍然高。从 0 算起，这已经是第 250 拍。','Zoom in on 249. It is below 250, so the output is still high. Starting from zero, this is tick 250.','before','count'],
      ['再走一拍，计数恰好等于 250，输出转低。高电平共 250 拍，占一轮的 25%。','One tick later, the count equals 250 and the output goes low. The 250 high ticks fill 25% of a cycle.','edge','level'],
      ['数到上限 999 时输出还低。把游标再移一拍，看看下一轮从哪儿开始。','The output is still low at the top count of 999. Move one tick to see where the next cycle starts.','last','count'],
      ['回到 0，输出重新变高。每轮 1 毫秒，每秒循环 1000 次。','At 0 the output goes high again. One cycle takes 1 ms, so the timer completes 1000 cycles per second.','end','period'],
      ['只把比较值改成 750。下降沿移到 750 微秒，占空比变成 75%。上限没动，周期和频率都没变。','Change only the compare value to 750. The falling edge moves to 750 μs and the duty cycle rises to 75%. The period and frequency stay the same.','edge','duty',{compare:750}],
      ['先把比较值调回 250，记住高电平的宽度是 250 微秒。','Restore the compare value to 250. The high pulse is 250 μs wide.','end','width',{compare:250}],
      ['这次只把上限改成 1999。高电平仍是 250 微秒，一轮却有 2000 拍。频率降到 500 赫兹，占空比是 12.5%。','Now change only the top to 1999. The high pulse still lasts 250 μs in a 2000-tick cycle. The frequency drops to 500 Hz and the duty cycle to 12.5%.','end','duty',{top:1999}],
    ],
  },
}
