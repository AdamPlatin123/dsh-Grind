import type {Example,Pair} from './cases.js'

export const subject:Pair=['生物化学 · 电荷、结合与催化','Biochemistry · charge, binding and catalysis']
export const examples:Record<string,Example>={
  aminocharge:{
    p:{amino:0,ph:9.6},
    setup:['游离甘氨酸的两个 pKa 分别为 2.34 和 9.60。每失去一个 H⁺，电荷数就减 1。让 pH 从 0 扫到 9.60。图中每条横条对应一种整数电荷。',
      'Free glycine has pKa values of 2.34 and 9.60. Each H⁺ lost lowers the charge number by one. Scan from pH 0 to 9.60. Each bar represents an integer charge.'],
    ask:['在 pH 9.60 的竖线上，标出这群甘氨酸分子的平均电荷数。','Mark the mean charge number of the glycine population on the pH 9.60 line.'],
    lecture:[
      ['看末端的两根长条。电荷为 0 和 −1 的两群等量，另有极少量带正电。加权得到约 −0.5。每个分子仍有整数个净电荷。',
        'The two long bars show equal populations with charges 0 and −1, plus a trace of positive ions. The mean is about −0.5. Each molecule still has an integer charge.',undefined,'charge'],
      ['回到酸端，看氮上的正号。羧基还带着氢，主要形态的电荷数是 +1。现在沿曲线往右看，哪一组先失去质子？',
        'At the acidic end, find the positive nitrogen. The carboxyl group retains its hydrogen and the main form has charge +1. Which group loses a proton first?','start','positive'],
      ['停在 pH 2.34。羧基解离前后的两组各占近一半。一个正号和一个负号可以在同一个分子上共存。',
        'At pH 2.34 the two forms on either side of carboxyl dissociation each account for almost half. A single molecule can carry both signs.','pk1','neutral'],
      ['把金点移到 pI。pH 5.97 时，少量正离子和负离子恰好抵消。主形态同时有铵基和羧酸根，平均电荷为零。',
        'At pI, pH 5.97, the small positive and negative populations cancel. The main zwitterion still has ammonium and carboxylate groups. The mean charge is zero.','pi','charge'],
      ['换成天冬氨酸，停在 pH 7。多出的羧基也大多失去了质子。看零电荷两侧的 pK₁ 和 pK₂，等电点降到约 2.765。',
        'Switch to aspartic acid at pH 7. The extra carboxyl group is largely deprotonated. The neutral form lies between pK₁ and pK₂, with pI about 2.765.','end','pi',{amino:1,ph:7}],
      ['保持 pH 7，换成赖氨酸。侧链的氨基大多仍带正电。为什么这次要用 pK₂ 和 pK₃ 估算 pI？点下方的 pI 去核对。',
        'Keep pH 7 and select lysine. The side-chain amino group is mostly protonated. Why do pK₂ and pK₃ now bracket pI? Select pI below to check.','end','charge',{amino:2}],
    ],
  },
  bufferpair:{
    p:{total:20,pka:7,ratio:1,load:5},
    setup:['一元弱酸 HA 的 pKa 为 7。起始 [A⁻]/[HA] = 1，总浓度为 20 mmol/L。恒容、25 °C，净碱当量 q 从 0 变到 +5 mmol/L。上方细条保留起始比例。',
      'A monoprotic acid HA has pKa 7. The initial [A⁻]/[HA] ratio is 1 and the total is 20 mmol/L. At constant volume and 25 °C, the net base load q goes from 0 to +5 mmol/L. The thin strip keeps the initial ratio.'],
    ask:['在横轴上标出这次扰动后的 pH。','Mark the new pH on the horizontal axis.'],
    lecture:[
      ['看粗条上的分界。HA 约剩 5，A⁻ 约有 15，单位都是 mmol/L。比值接近 3，pH 约为 7 加上 3 的常用对数，也就是 7.477。',
        'The boundary on the thick strip leaves about 5 mmol/L HA and 15 mmol/L A⁻. Their ratio is close to 3, giving pH about 7 plus log base ten of 3, or 7.477.',undefined,'ph'],
      ['回到虚线起点，两种形态等量，pH 就是 pKa。看蓝线的峰，缓冲对本身的局部容量约为每单位 pH 11.51 mmol/L。',
        'At the dashed starting line the partners are equal, so pH equals pKa. At the blue peak this pair contributes about 11.51 mmol/L of capacity per pH unit.','start','beta'],
      ['停在一半。分界向左移，说明 HA 减少了。金点偏离蓝线的峰。猜猜下半程同样的当量会让 pH 移动得更远还是更近。',
        'Pause halfway. The boundary moves left as HA declines. The gold point moves off the peak. Will the next equal load move the pH a longer or shorter distance?','half','change'],
      ['只把总浓度变为 100 mmol/L，走到原来的 +5。起始 pH 仍是 7，终点却只升了约 0.087。原来相同的当量只改变了这对分子的一小部分。',
        'Change only the total to 100 mmol/L and return to +5. The initial pH is still 7, but now it rises by about 0.087. The same load changes a smaller fraction of the pair.','end','change',{total:100}],
      ['恢复总浓度 20，把 q 改成 −5，表示等量的酸扰动。换成 A⁻ 接受质子，pH 降到约 6.523。哪一段横条变短了？',
        'Restore 20 mmol/L and set q to −5 for an equal acid load. A⁻ accepts protons and the pH falls to about 6.523. Which segment shrinks?','end','ph',{total:20,load:-5}],
      ['把 q 调到 +10。若直接把 HA 扣到零，对数就算不下去。这里用完整平衡计算，仍有少量 HA，pH 约为 9.65。蓝线只表示共轭对的贡献。',
        'At +10, subtracting all the HA would leave a logarithm with a zero denominator. The equilibrium still contains some HA. The pH is about 9.65, and blue tracks the pair alone.','end','all',{load:10}],
    ],
  },
}
