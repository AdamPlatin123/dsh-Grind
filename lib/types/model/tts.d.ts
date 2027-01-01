/**
 * 多来源 TTS 的 Zod 校验 Schema（仅供宿主端使用；纯类型和工具函数见 `tts-types.ts`）。
 */
import { z } from 'zod';
import type { TtsConfig } from './tts-types.js';
export * from './tts-types.js';
export declare const TtsUrlSchema: z.ZodString;
export declare const GptSovitsVoiceSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    refAudio: z.ZodString;
    refFileName: z.ZodOptional<z.ZodString>;
    promptText: z.ZodDefault<z.ZodString>;
    promptLang: z.ZodDefault<z.ZodEnum<{
        zh: "zh";
        en: "en";
        auto: "auto";
        ja: "ja";
        ko: "ko";
        yue: "yue";
    }>>;
    textLang: z.ZodDefault<z.ZodEnum<{
        zh: "zh";
        en: "en";
        auto: "auto";
        ja: "ja";
        ko: "ko";
        yue: "yue";
    }>>;
    gptWeights: z.ZodOptional<z.ZodString>;
    sovitsWeights: z.ZodOptional<z.ZodString>;
    modelVersion: z.ZodOptional<z.ZodEnum<{
        v2: "v2";
        v4: "v4";
        auto: "auto";
        v5turbo: "v5turbo";
        v2Pro: "v2Pro";
        v2ProPlus: "v2ProPlus";
    }>>;
    source: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const GptSovitsConfigSchema: z.ZodObject<{
    enabled: z.ZodDefault<z.ZodBoolean>;
    mode: z.ZodDefault<z.ZodEnum<{
        local: "local";
        remote: "remote";
    }>>;
    baseUrl: z.ZodDefault<z.ZodString>;
    installDir: z.ZodDefault<z.ZodString>;
    command: z.ZodDefault<z.ZodString>;
    version: z.ZodDefault<z.ZodEnum<{
        v2: "v2";
        v4: "v4";
        auto: "auto";
        v5turbo: "v5turbo";
        v2Pro: "v2Pro";
        v2ProPlus: "v2ProPlus";
    }>>;
    device: z.ZodDefault<z.ZodEnum<{
        cpu: "cpu";
        auto: "auto";
        cuda: "cuda";
        mps: "mps";
    }>>;
    mirror: z.ZodDefault<z.ZodEnum<{
        "modelscope-first": "modelscope-first";
        "modelscope-only": "modelscope-only";
        "hf-mirror": "hf-mirror";
    }>>;
    pipMirror: z.ZodDefault<z.ZodEnum<{
        aliyun: "aliyun";
        tuna: "tuna";
        ustc: "ustc";
        sjtu: "sjtu";
        pypi: "pypi";
    }>>;
    repoUrl: z.ZodDefault<z.ZodString>;
    repoBranch: z.ZodDefault<z.ZodString>;
    idleMinutes: z.ZodDefault<z.ZodNumber>;
    apiKey: z.ZodOptional<z.ZodString>;
    voices: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        refAudio: z.ZodString;
        refFileName: z.ZodOptional<z.ZodString>;
        promptText: z.ZodDefault<z.ZodString>;
        promptLang: z.ZodDefault<z.ZodEnum<{
            zh: "zh";
            en: "en";
            auto: "auto";
            ja: "ja";
            ko: "ko";
            yue: "yue";
        }>>;
        textLang: z.ZodDefault<z.ZodEnum<{
            zh: "zh";
            en: "en";
            auto: "auto";
            ja: "ja";
            ko: "ko";
            yue: "yue";
        }>>;
        gptWeights: z.ZodOptional<z.ZodString>;
        sovitsWeights: z.ZodOptional<z.ZodString>;
        modelVersion: z.ZodOptional<z.ZodEnum<{
            v2: "v2";
            v4: "v4";
            auto: "auto";
            v5turbo: "v5turbo";
            v2Pro: "v2Pro";
            v2ProPlus: "v2ProPlus";
        }>>;
        source: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const OpenAiTtsVoiceSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    voice: z.ZodString;
    model: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const VoiceKindSchema: z.ZodString;
export declare const VoiceExtraSchema: z.ZodRecord<z.ZodString, z.ZodString>;
export declare const OpenAiTtsEndpointSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodOptional<z.ZodString>;
    extra: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    name: z.ZodString;
    baseUrl: z.ZodString;
    apiKey: z.ZodOptional<z.ZodString>;
    model: z.ZodDefault<z.ZodString>;
    responseFormat: z.ZodDefault<z.ZodEnum<{
        wav: "wav";
        mp3: "mp3";
        opus: "opus";
        aac: "aac";
        flac: "flac";
    }>>;
    voices: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        voice: z.ZodString;
        model: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const TtsConfigSchema: z.ZodObject<{
    v: z.ZodDefault<z.ZodLiteral<1>>;
    gptsovits: z.ZodDefault<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        mode: z.ZodDefault<z.ZodEnum<{
            local: "local";
            remote: "remote";
        }>>;
        baseUrl: z.ZodDefault<z.ZodString>;
        installDir: z.ZodDefault<z.ZodString>;
        command: z.ZodDefault<z.ZodString>;
        version: z.ZodDefault<z.ZodEnum<{
            v2: "v2";
            v4: "v4";
            auto: "auto";
            v5turbo: "v5turbo";
            v2Pro: "v2Pro";
            v2ProPlus: "v2ProPlus";
        }>>;
        device: z.ZodDefault<z.ZodEnum<{
            cpu: "cpu";
            auto: "auto";
            cuda: "cuda";
            mps: "mps";
        }>>;
        mirror: z.ZodDefault<z.ZodEnum<{
            "modelscope-first": "modelscope-first";
            "modelscope-only": "modelscope-only";
            "hf-mirror": "hf-mirror";
        }>>;
        pipMirror: z.ZodDefault<z.ZodEnum<{
            aliyun: "aliyun";
            tuna: "tuna";
            ustc: "ustc";
            sjtu: "sjtu";
            pypi: "pypi";
        }>>;
        repoUrl: z.ZodDefault<z.ZodString>;
        repoBranch: z.ZodDefault<z.ZodString>;
        idleMinutes: z.ZodDefault<z.ZodNumber>;
        apiKey: z.ZodOptional<z.ZodString>;
        voices: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            refAudio: z.ZodString;
            refFileName: z.ZodOptional<z.ZodString>;
            promptText: z.ZodDefault<z.ZodString>;
            promptLang: z.ZodDefault<z.ZodEnum<{
                zh: "zh";
                en: "en";
                auto: "auto";
                ja: "ja";
                ko: "ko";
                yue: "yue";
            }>>;
            textLang: z.ZodDefault<z.ZodEnum<{
                zh: "zh";
                en: "en";
                auto: "auto";
                ja: "ja";
                ko: "ko";
                yue: "yue";
            }>>;
            gptWeights: z.ZodOptional<z.ZodString>;
            sovitsWeights: z.ZodOptional<z.ZodString>;
            modelVersion: z.ZodOptional<z.ZodEnum<{
                v2: "v2";
                v4: "v4";
                auto: "auto";
                v5turbo: "v5turbo";
                v2Pro: "v2Pro";
                v2ProPlus: "v2ProPlus";
            }>>;
            source: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    openai: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodOptional<z.ZodString>;
        extra: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
        name: z.ZodString;
        baseUrl: z.ZodString;
        apiKey: z.ZodOptional<z.ZodString>;
        model: z.ZodDefault<z.ZodString>;
        responseFormat: z.ZodDefault<z.ZodEnum<{
            wav: "wav";
            mp3: "mp3";
            opus: "opus";
            aac: "aac";
            flac: "flac";
        }>>;
        voices: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            voice: z.ZodString;
            model: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
/**
 * 读存着的那份。有写得不对的，一处一处去掉，直到读得懂；必填的缺了，就去掉它所在的那个声音或那家服务。
 * 会改 `raw`。`flawed`：去掉过东西，盖掉原来那份之前要先留一份。
 */
export declare function readTtsConfig(raw: unknown): {
    readonly config: TtsConfig;
    readonly flawed: boolean;
};
//# sourceMappingURL=tts.d.ts.map