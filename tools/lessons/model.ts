/** 示范课程：零基础搞懂大模型。五节连着讲，前三节能上，后两节只排在路线上。 */
import type { Course } from './course.js'
import { heed } from './heed.js'
import { place } from './place.js'
import { talk } from './talk.js'

export const MODEL: Course = {
  title: '零基础搞懂大模型',
  kind: '从零开始 · 5 节课',
  facts: '每节答一个问题。不用会数学，不用会写代码。',
  note: '你天天在用它，但是没学过，想弄明白它里面到底在转什么。那就从你自己会的事讲起，一节接一节往里走。前 3 节连起来，就是它回你一句话的时候，里面转的整台机器。',
  stops: [
    { unit: '它回你一句话的时候', title: '它说话的时候，其实在做什么？', after: '它为什么一个字一个字往外蹦，又为什么会瞎编', minutes: 8, lesson: talk },
    { title: '它不识字，那它看见的是什么？', after: '字怎么变成数，意思怎么还能加减', minutes: 8, lesson: place },
    { title: '它怎么听懂前后文？', after: '同一个「苹果」，它怎么分得清是水果还是手机', minutes: 9, lesson: heed },
    { unit: '它是怎么练出来的', title: '那么多数，是怎么一点点调对的？', after: '猜错了，它怎么知道该改哪一个', minutes: 9 },
    { title: '它只会接话，怎么就会帮忙了？', after: '从一台接话的机器，到你手边的助手', minutes: 8 },
  ],
}
