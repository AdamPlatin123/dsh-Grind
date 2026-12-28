import { splitKey } from '../../model/course/types.js';
import { registerHearHttp } from './dictate.js';
import { API_PREFIX, createHandler } from './http.js';
import { registerPictureHttp } from './pictures-tool.js';
import { wake } from './prompt.js';
import { registerShareHttp } from './share.js';
import { registerVoiceHttp } from './speech.js';
/** 出声的和听声的：导师念课文，和学习者开口讲。 */
export function registerSoundHttp(ctx, server) {
    const disposers = [registerVoiceHttp(ctx, server), registerHearHttp(ctx, server)];
    return () => { for (const dispose of disposers)
        dispose(); };
}
export function registerLectureHttp(ctx, server, { study, course, pictures, ...deps }) {
    const disposers = [registerPictureHttp(server, pictures), registerShareHttp(server, deps.store, pictures), server.register({
            kind: 'prefix', path: API_PREFIX, auth: 'required',
            handler: createHandler({
                ...deps,
                running: (key) => deps.running(splitKey(key).sessionId),
                teaching: (key) => study.mode(splitKey(key).sessionId) === (splitKey(key).lessonId ? 'course' : 'teach'),
                wake: (key, text) => {
                    const { sessionId, lessonId } = splitKey(key);
                    if (lessonId !== undefined && course)
                        return course.wake(sessionId, text);
                    return study.during(sessionId, 'teach', () => wake(ctx, sessionId, text, study.active(sessionId) === 'teach'));
                },
            }),
        })];
    return () => { for (const dispose of disposers)
        dispose(); };
}
//# sourceMappingURL=mount.js.map