import type { Params, Text } from './lab-kit.js';
import type { Collection } from './definitions.js';
/** Locations are regional anchors. An ordinal selects a record, never an interpolated ship position. */
type RecordAt = {
    date: Text;
    place: Text;
    event: Text;
    lon: number;
    lat: number;
};
export declare const ports: RecordAt[];
export declare function voyage(p: Params, t: number): {
    stage: number;
    at: number;
    person: boolean;
    record: RecordAt;
    current: RecordAt;
};
type Dated = {
    day: number;
    title: Text;
    where: Text;
};
export declare const events: Dated[];
export declare function dateLabel(day: number, zh: boolean): string;
export declare function timeline(p: Params, t: number): {
    from: number;
    current: number;
    days: number;
    span: number;
    index: number;
    stop: Dated;
    max: number;
};
export declare function dust(p: Params, t: number): {
    stage: number;
    present: boolean[];
    before: number;
    interval: number;
    record: Text;
};
export declare const models: Collection;
export {};
//# sourceMappingURL=history.d.ts.map