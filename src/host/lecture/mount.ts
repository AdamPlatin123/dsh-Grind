/** 把白板讲课的接口接到宿主上。编号带着课号的，是一门课里的一节，导师还是那个对话里的导师。 */
import type { Context } from '@deepseek-ai/cordis'

import { splitKey } from '../../model/course/types.js'
import type { CourseSide } from '../course/mount.js'
import type { WebServerLike } from '../http.js'
import type { Study } from '../study.js'
import { registerHearHttp } from './dictate.js'
import { API_PREFIX, createHandler } from './http.js'
import type { HttpDeps } from './http.js'
import type { Pictures } from './pictures.js'
import { registerPictureHttp } from './pictures-tool.js'
import { wake } from './prompt.js'
import { registerShareHttp } from './share.js'
import { registerVoiceHttp } from './speech.js'

/** 出声的和听声的：导师念课文，和学习者开口讲。 */
export function registerSoundHttp(ctx: Context, server: WebServerLike): () => void {
  const disposers = [registerVoiceHttp(ctx, server), registerHearHttp(ctx, server)]
  return () => { for (const dispose of disposers) dispose() }
}

export function registerLectureHttp(ctx: Context, server: WebServerLike, { study, course, pictures, ...deps }: Pick<HttpDeps, 'store' | 'running' | 'onStudied'> & {
  readonly study: Study
  readonly course: CourseSide | undefined
  readonly pictures: Pictures
}): () => void {
  const disposers = [registerPictureHttp(server, pictures), registerShareHttp(server, deps.store, pictures), server.register({
    kind: 'prefix', path: API_PREFIX, auth: 'required',
    handler: createHandler({
      ...deps,
      running: (key) => deps.running(splitKey(key).sessionId),
      teaching: (key) => study.mode(splitKey(key).sessionId) === (splitKey(key).lessonId ? 'course' : 'teach'),
      wake: (key, text) => {
        const { sessionId, lessonId } = splitKey(key)
        if (lessonId !== undefined && course) return course.wake(sessionId, text)
        void study.enter(sessionId, 'teach')
        return wake(ctx, sessionId, text, study.active(sessionId) === 'teach')
      },
    }),
  })]
  return () => { for (const dispose of disposers) dispose() }
}
