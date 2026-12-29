import type {Example,Pair} from './cases.js'

export const subject:Pair=['工程制图与机械制图','Engineering drawing']
export const examples:Record<string,Example>={
  firstangle:{
    setup:['底座从前到后 60 mm。竖直底孔距前缘 18 mm，距左端 56 mm。俯视图放在主视图下方，左视图放在右方。',
      'The base is 60 mm deep. Its vertical hole is 18 mm from the front and 56 mm from the left end. The top view goes below the front view and the left view to its right.'],
    ask:['从左看，底孔轴线距图的左边多远？在左视图下沿标一下。','How far from the left edge of the left view is the vertical bore axis? Mark it.'],
    lecture:[
      ['从左往右看，离你最近的是底座左端。零件的前缘在图的右边。孔轴距右边 18，距左边就是 42 mm。','Look from the left end. The front edge is on your right. The axis is 18 mm from that edge, so it is 42 mm from the left.',undefined,'side'],
      ['退到斜上方。台面上这个孔竖着钻，耳板上的孔横着钻。先只跟着台面上的孔。','Move up to an oblique view. The hole in the base runs vertically. The eye runs horizontally. First follow the hole in the base.','start','dia'],
      ['正对前面。底孔被挡住，只能画两条虚线。它的轴距左端 56 mm。沿着蓝线往下找俯视图的圆心。','Face the front. Two dashes mark the hidden walls. The axis is 56 mm from the left end. Follow the blue line down to its center in the top view.','front','edge'],
      ['现在从上往下看。俯视图的下边就是前缘。从圆心向右走，碰到 45 度折线，再直上。','Look straight down. The bottom of the top view is the front edge. Go right from the center to the 45 degree line, then go straight up.','top','front'],
      ['到了左视图，蓝线穿过孔轴。折转前后保留同一个宽度，图下方的前缘转到了图的右边。','The line meets the bore axis in the left view. The turn preserves depth and takes the front edge from the bottom to the right.','left','side'],
      ['只把底孔往后挪，距前缘改成 42 mm。主视图的虚线没动，左视图的孔轴移到距左边 18 mm。','Move the hole back to 42 mm from the front. The dashes in the front view stay put. The axis in the left view moves to 18 mm from the left.','left','side',{front:42}],
      ['改看耳孔，圆口出现在主视图。俯视图上，两条虚线沿前后方向贯穿耳板。','Switch to the eye. Its circle appears in the front view. In the top view, two dashed lines run from front to back through the lug.','front','eye',{feature:1}],
      ['回到底孔。拖实体转一圈，图纸保持原位。再在俯视图里左右拖动圆心，这次哪一幅图不变？','Back to the base hole. Orbit the part and the sheet stays fixed. Now drag the center left and right in the top view. Which view stays unchanged?','end','side',{feature:0}],
    ],
  },
}
