import { checkedPractice, seedNumber } from './verifiedPractice.js';
import { decimal, exactArithmetic as calc, formatRatio, plus, ratio, times } from './exactArithmetic.js';
export const MENTAL_KINDS = [
    'fractionPercent',
    'specialMultiplier',
    'quotientRemainder',
    'reverseMultiply',
    'commonBenchmark',
    'fractionDifference',
    'simplifyChain',
    'bounding',
    'optionPrecision'
];
export const MENTAL_LABELS = {
    fractionPercent: '分数与百分数互化',
    specialMultiplier: '特殊乘数与数字拆解',
    quotientRemainder: '整十商与余数修正',
    reverseMultiply: '反乘与代入',
    commonBenchmark: '用共同基准比分数',
    fractionDifference: '差分、拆一与归一',
    simplifyChain: '连续乘除化简',
    bounding: '放缩方向与误差',
    optionPrecision: '按选项间距定精度'
};
export const MENTAL_TEACHING_GUIDE = '速算先交代为什么会想到这个方便数，写清粗估、修正、还原数量级。标明哪些量是数学精确数，哪些只够区分眼前选项。给出可复算的余数或放缩区间；选项贴近时继续精算。例：9477÷1.17，先用近120的117试除近9600的9477，估商80；117乘80为9360，余117，补1得81。原除数比117小100倍，原商8100，反乘可核验。';
export function makeMentalPractice(kind, seed) {
    if (!MENTAL_KINDS.includes(kind)) throw new RangeError('Unknown mental math kind');
    const n = seedNumber(seed), j = n % 8;
    const exercise = (stem, first, others, steps)=>checkedPractice(stem, [
            first,
            ...others
        ], MENTAL_LABELS[kind], steps, n, '资料分析');
    const integer = (expr, value, steps)=>exercise('计算' + expr + '？', String(value), [
            value + 1,
            value - 1,
            value + 10
        ].map(String), steps);
    if (kind === 'fractionPercent') {
        const den = [
            8,
            16,
            20,
            25,
            32,
            40,
            50,
            80
        ][j], num = 1 + Math.floor(n / 8) % 5, x = times(ratio(BigInt(num), BigInt(den)), ratio(100n)), pc = decimal(x, 3);
        return exercise('计算' + num + '÷' + den + '，以百分数保留三位小数？', pc + '%', [
            1,
            -1,
            3
        ].map((d)=>decimal(plus(x, ratio(BigInt(d))), 3) + '%'), '先认分母。用 100 除以分母得到一份占百分之几，再乘分子。百分号前数值按要求保留三位。');
    }
    if (kind === 'specialMultiplier') {
        const [factor, group, power] = [
            [
                125,
                8,
                1000
            ],
            [
                25,
                4,
                100
            ],
            [
                625,
                16,
                10000
            ]
        ][n % 3], a = group * (8 + n % 43);
        return integer(a + '×' + factor, a * factor, '看到 ' + factor + '，找它乘几会变成整百、整千或整万。' + group + ' 个 ' + factor + ' 合成 ' + power + '。把前面的数除以 ' + group + ' 后，再乘 ' + power + '，均为精确变形。');
    }
    if (kind === 'quotientRemainder' || kind === 'reverseMultiply') {
        const den = 117 + n % 29, m = 81 + Math.floor(n / 29) % 39, sum = den * m, anchor = Math.floor(m / 10) * 10, rem = sum - den * anchor;
        const expr = sum + '÷' + (den / 100).toFixed(2);
        if (kind === 'reverseMultiply') return exercise('下列数值中最接近' + expr + '的是？', String(m * 100), [
            -80,
            20,
            110
        ].map((delta)=>String(m * 100 + delta)), '先从整百候选开始反乘。' + m * 100 + ' 乘原除数恰好还原 ' + sum + '，余量为零，已经得到精确值。若余量不为零，仍须比较相邻候选。');
        return integer(expr, m * 100, '把除数暂看作 ' + den + '。它接近 ' + Math.round(den / 10) * 10 + '；被除数 ' + sum + ' 也靠近 ' + Math.round(den / 10) * 10 * anchor + '，两方便数相除得到整十商 ' + anchor + '。这只是粗估，再用实际除数修正' + '。反乘得 ' + den * anchor + '，余 ' + rem + '，恰为 ' + (m - anchor) + ' 个 ' + den + '，补到 ' + m + '。原除数小 100 倍，精确商为 ' + m * 100 + '。');
    }
    if (kind === 'commonBenchmark') {
        const d = 61 + 2 * (n % 71), opts = [
            (d + 1) / 2 + '/' + d,
            (d - 1) / 2 + '/' + d,
            (d + 1) / 2 + '/' + (d + 2),
            (d - 1) / 2 + '/' + (d + 2)
        ];
        return exercise('分母为' + d + '或' + (d + 2) + '的以下四个正分数中最大的是哪一个？', opts[0], opts.slice(1), '先和 1/2 比。把分子乘 2 再看是否超过分母，只有一个超过一半，已经足够区分选项。');
    }
    if (kind === 'fractionDifference') {
        const a = 32 + 2 * (n % 71), b = a + 1, expr = '1/' + a + '-1/' + b;
        return exercise('计算' + expr + '？', '1/' + a * b, [
            '2/' + a * b,
            '1/' + (a + b),
            '1/' + b * b
        ], '把两份的分子归一后，寻找共同分母。新分子是两个原分母的差，恰好为 1；不能将分子、分母各自相减。');
    }
    if (kind === 'simplifyChain') {
        const a = 27 + n % 67, b = 18 + n % 17, expr = a + '÷' + b + '×' + b * 4 + '÷2';
        return integer(expr, a * 2, '先圈出一个在分母、一个在分子的共同因子。约去后只剩 4 除以 2，不必先算第一个小数商。');
    }
    if (kind === 'bounding') {
        const a = 200 + n % 93 * 20, b = 21, near = Math.floor(a / b), expr = a + '÷' + b;
        return exercise('下列数值中最接近' + expr + '的是？', String(near), [
            String(near - 3),
            String(near + 3),
            String(near + 6)
        ], '将分母从 21 换成 20，商会变大，所获是上界。再用 21 反乘相邻整数，把真商夹在连续两个整数之间，区间内只会落到最近的那个选项。');
    }
    const den = 203 + n % 71, base = 42 + n % 41, expr = den * base + 4 + '÷' + den;
    return exercise('下列数值中最接近' + expr + '的是？', String(base), [
        String(base - 0.1),
        String(base + 0.1),
        String(base + 1)
    ], '先用候选整数反乘，余 4。误差只有 4 除以两百多，小于 0.02；两侧最近选项相距 0.1，半间距是 0.05，已经足够停算。');
}
