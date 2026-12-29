// A、B、C 相轴电角依次为 0°、120°、240°。三线平衡绕组，幅值不变的 Clarke 约定。
export type Phases=[number,number,number]
export const phaseNames=['A','B','C'] as const
export const clarke=([a,b,c]:Phases)=>({alpha:(2*a-b-c)/3,beta:(b-c)/Math.sqrt(3)})
export const phases=(alpha:number,beta:number):Phases=>
  [alpha,(-alpha+Math.sqrt(3)*beta)/2,(-alpha-Math.sqrt(3)*beta)/2]
