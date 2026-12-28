import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function populations(p: Params, t: number): {
    seconds: number;
    A: number;
    B: number;
    C: number;
    feed: number;
    loss: number;
};
export declare const peakB: (p: Params) => number;
export declare const nuclides: readonly [readonly [4, 2, "He", 7073.9156, 2424.91587], readonly [6, 3, "Li", 5332.3312, 14086.88044], readonly [8, 4, "Be", 7062.4356, 4941.672], readonly [12, 6, "C", 7680.1446, 0], readonly [16, 8, "O", 7976.2072, -4737.00217], readonly [20, 10, "Ne", 8032.2412, -7041.93217], readonly [24, 12, "Mg", 8260.7103, -13933.578], readonly [28, 14, "Si", 8447.7445, -21492.79711], readonly [32, 16, "S", 8493.1301, -26015.53714], readonly [40, 20, "Ca", 8551.3046, -34846.402], readonly [56, 26, "Fe", 8790.3563, -60607.163], readonly [62, 28, "Ni", 8794.5555, -66746.44], readonly [84, 36, "Kr", 8717.4473, -82439.34527], readonly [98, 42, "Mo", 8635.1691, -88115.98], readonly [104, 41, "Nb", 8453.3832, -71810.997], readonly [120, 50, "Sn", 8504.488, -91097.741], readonly [136, 54, "Xe", 8396.1889, -86429.17], readonly [208, 82, "Pb", 7867.453, -21748.519]];
export declare const splits: readonly [readonly [8, 4, 4], readonly [12, 8, 4], readonly [16, 12, 4], readonly [208, 104, 104]];
export declare function balance(p: Params): {
    source: readonly [4, 2, "He", 7073.9156, 2424.91587] | readonly [6, 3, "Li", 5332.3312, 14086.88044] | readonly [8, 4, "Be", 7062.4356, 4941.672] | readonly [12, 6, "C", 7680.1446, 0] | readonly [16, 8, "O", 7976.2072, -4737.00217] | readonly [20, 10, "Ne", 8032.2412, -7041.93217] | readonly [24, 12, "Mg", 8260.7103, -13933.578] | readonly [28, 14, "Si", 8447.7445, -21492.79711] | readonly [32, 16, "S", 8493.1301, -26015.53714] | readonly [40, 20, "Ca", 8551.3046, -34846.402] | readonly [56, 26, "Fe", 8790.3563, -60607.163] | readonly [62, 28, "Ni", 8794.5555, -66746.44] | readonly [84, 36, "Kr", 8717.4473, -82439.34527] | readonly [98, 42, "Mo", 8635.1691, -88115.98] | readonly [104, 41, "Nb", 8453.3832, -71810.997] | readonly [120, 50, "Sn", 8504.488, -91097.741] | readonly [136, 54, "Xe", 8396.1889, -86429.17] | readonly [208, 82, "Pb", 7867.453, -21748.519];
    one: readonly [4, 2, "He", 7073.9156, 2424.91587] | readonly [6, 3, "Li", 5332.3312, 14086.88044] | readonly [8, 4, "Be", 7062.4356, 4941.672] | readonly [12, 6, "C", 7680.1446, 0] | readonly [16, 8, "O", 7976.2072, -4737.00217] | readonly [20, 10, "Ne", 8032.2412, -7041.93217] | readonly [24, 12, "Mg", 8260.7103, -13933.578] | readonly [28, 14, "Si", 8447.7445, -21492.79711] | readonly [32, 16, "S", 8493.1301, -26015.53714] | readonly [40, 20, "Ca", 8551.3046, -34846.402] | readonly [56, 26, "Fe", 8790.3563, -60607.163] | readonly [62, 28, "Ni", 8794.5555, -66746.44] | readonly [84, 36, "Kr", 8717.4473, -82439.34527] | readonly [98, 42, "Mo", 8635.1691, -88115.98] | readonly [104, 41, "Nb", 8453.3832, -71810.997] | readonly [120, 50, "Sn", 8504.488, -91097.741] | readonly [136, 54, "Xe", 8396.1889, -86429.17] | readonly [208, 82, "Pb", 7867.453, -21748.519];
    two: readonly [4, 2, "He", 7073.9156, 2424.91587] | readonly [6, 3, "Li", 5332.3312, 14086.88044] | readonly [8, 4, "Be", 7062.4356, 4941.672] | readonly [12, 6, "C", 7680.1446, 0] | readonly [16, 8, "O", 7976.2072, -4737.00217] | readonly [20, 10, "Ne", 8032.2412, -7041.93217] | readonly [24, 12, "Mg", 8260.7103, -13933.578] | readonly [28, 14, "Si", 8447.7445, -21492.79711] | readonly [32, 16, "S", 8493.1301, -26015.53714] | readonly [40, 20, "Ca", 8551.3046, -34846.402] | readonly [56, 26, "Fe", 8790.3563, -60607.163] | readonly [62, 28, "Ni", 8794.5555, -66746.44] | readonly [84, 36, "Kr", 8717.4473, -82439.34527] | readonly [98, 42, "Mo", 8635.1691, -88115.98] | readonly [104, 41, "Nb", 8453.3832, -71810.997] | readonly [120, 50, "Sn", 8504.488, -91097.741] | readonly [136, 54, "Xe", 8396.1889, -86429.17] | readonly [208, 82, "Pb", 7867.453, -21748.519];
    a: {
        names: string;
        A: number;
        Z: number;
        excess: number;
        B: number;
    };
    b: {
        names: string;
        A: number;
        Z: number;
        excess: number;
        B: number;
    };
    q: number;
};
export declare const nuclei: Collection;
//# sourceMappingURL=lattice-nucleus.d.ts.map