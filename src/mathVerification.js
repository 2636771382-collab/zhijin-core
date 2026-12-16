import { decimal, exactArithmetic as calc, formatRatio, minus, over, plus, ratio, rounded, same, times } from './exactArithmetic.js';
class Pending extends Error {
}
const text = (s)=>s.normalize('NFKC').replace(/\s+/g, '').replace(/[。？?！!]$/, '').replace(/[，、；;]/g, ',').replace(/−/g, '-');
const letters = [
    'A',
    'B',
    'C',
    'D'
];
const N = '(\\d+(?:\\.\\d+)?)';
const unitRatio = (a, unit)=>unit === '%' ? times(a, ratio(100n)) : a;
const counts = {
    一: '1',
    二: '2',
    两: '2',
    三: '3',
    四: '4',
    五: '5',
    六: '6',
    七: '7',
    八: '8',
    九: '9',
    零: '0'
};
const normalCounts = (s)=>s.replace(/[一二两三四五六七八九零](?=名|个人|人|个(?:不同的?)?(?:部门|岗位|小组)|位小数)/g, (c)=>counts[c]);
function target(x, unit = '', places) {
    return {
        x,
        unit,
        places
    };
}
function req(condition, message) {
    if (!condition) throw Error(message);
}
function decimals(words) {
    const m = words.match(/(?:四舍五入(?:至|到)?|保留)(整数|[0123456]位小数)/);
    return m ? m[1] === '整数' ? 0 : Number(m[1][0]) : undefined;
}
function arithmetic(stem) {
    const m = /^(?:请)?(?:计算|求)?([\d.()+*/×÷+%！!\-]+)(?:的(?:结果|值))?(?:[,，]?(?:结果)?(?:以百分数|用百分数|化为百分数|换算成百分数)?(?:表示)?[,，]?(?:(?:四舍五入(?:至|到)?|保留)(?:整数|[0-6]位小数))?)?(?:是|为)?(?:多少)?$/.exec(stem);
    if (!m) return;
    const x = calc(m[1]), unit = stem.includes('百分数') ? '%' : '', places = decimals(stem);
    const expected = target(x, unit, places), shown = unitRatio(x, unit);
    return {
        model: '精确有理数运算',
        expected: [
            expected
        ],
        steps: [
            m[1] + ' 的精确值为 ' + formatRatio(x),
            places === undefined ? '按精确值逐项核对。' : '最后统一舍入，得到 ' + decimal(shown, places) + unit + '。'
        ]
    };
}
function assignment(stem) {
    const m = /^(?:将|把)?([2-8])(?:名员工|名同学|个人|人)(?:平均)?(?:分配到|分配给|分到|分配|安排到|分入)([2-5])(?:个)?(?:不同的|不同)?(?:部门|岗位|小组)(?:中)?[,。](.*)$/.exec(stem);
    if (!m) return;
    if (stem.includes('平均')) throw new Pending('尚未核验各组等人数条件。');
    const n = Number(m[1]), k = Number(m[2]), clauses = m[3].replace(/[,。]?(?:(?:共有|有|求)?多少(?:种)?(?:不同的?)?(?:分配(?:方法|方案)?|安排|分法|分配方式|种|方法|方案)?|共有几种分法)$/, '').split(/[,。]/).filter(Boolean);
    let nonempty = false;
    const rules = [];
    const names = '甲乙丙丁戊己庚辛';
    for (const c of clauses){
        if (/^(?:且|若|要求)?(?:每(?:个)?(?:部门|岗位|岗|小组)(?:都)?(?:至少|不能少于)(?:有|分到)?1人|各(?:个)?部门均不为空)$/.test(c)) {
            nonempty = true;
            continue;
        }
        if (/^(?:允许(?:有)?(?:空组|空部门)|(?:部门|小组)可以为空|每人(?:只|仅)(?:去|进|分到)1个部门)$/.test(c)) continue;
        const r = /^([甲乙丙丁戊己庚辛])(?:和|与|、)?([甲乙丙丁戊己庚辛])(?:必须|要求)?(同一?部门|同岗|同组|在同一部门|不同岗|不同组|不同部门|不在同一部门)$/.exec(c) || /^([甲乙丙丁戊己庚辛])不与([甲乙丙丁戊己庚辛])(同岗|同组|同部门)$/.exec(c);
        if (!r) throw new Pending('分配题还有未识别的条件：' + c);
        const a = names.indexOf(r[1]), b = names.indexOf(r[2]);
        req(a < n && b < n && a !== b, '人物约束与题干人数不一致。');
        rules.push({
            a,
            b,
            equal: !c.includes('不')
        });
    }
    if (k ** n > 200000) throw new Pending('分配空间超过本机精确枚举上限。');
    let all = 0, onto = 0;
    const seat = Array(n);
    for(let i = 0; i < k ** n; i++){
        let code = i;
        for(let j = 0; j < n; j++){
            seat[j] = code % k;
            code = Math.floor(code / k);
        }
        if (rules.every((r)=>seat[r.a] === seat[r.b] === r.equal)) {
            all++;
            if (new Set(seat).size === k) onto++;
        }
    }
    const answer = nonempty ? onto : all;
    const steps = [
        '按每个人所去的部门枚举 ' + k + ' 的 ' + n + ' 次方种安排，逐项检查题干所给的同岗和不同岗限制。',
        '允许空岗时有 ' + all + ' 种，每个岗位至少一人时有 ' + onto + ' 种。'
    ];
    const constraints = rules.map((r)=>[
            Math.min(r.a, r.b),
            Math.max(r.a, r.b),
            r.equal ? '同' : '异'
        ].join('')).sort().join('|');
    if (n === 6 && k === 3 && constraints === '01同|23异|24异') {
        steps.push('甲乙合在一起有3种选岗，丙有3种；丁和戊各自避开丙，各有2种，己有3种。合计 3×3×2×2×3＝108。');
        if (nonempty) steps.push('固定一个空岗，只剩两个岗位，分法有 2×2×1×1×2＝8。丙丁不同岗，不能同时有两个空岗。扣除三次8，108−3×8＝84。');
    }
    steps.push(nonempty ? '题干明确要求每岗有人，取 ' + onto + '。' : '题干没有规定各岗都有人，无须扣除空岗，取 ' + all + '。');
    return {
        model: '不同人到有标号部门的有限枚举',
        expected: [
            target(ratio(BigInt(answer)), '个')
        ],
        steps
    };
}
function quality(stem) {
    const reverse = new RegExp('^一批商品检出并剔除' + N + '件次品后,实际出厂' + N + '件,其中漏检次品' + N + '件,原批次(?:共有多少件次品|的次品率是多少,以百分数保留[0-6]位小数)$').exec(stem);
    if (reverse) {
        const [found, sent, miss] = reverse.slice(1).map(calc);
        req([
            found,
            sent,
            miss
        ].every((x)=>x.d === 1n) && sent.n > 0n && miss.n <= sent.n, '漏检件数必须是出厂件数中的一部分，所有件数必须为整数。');
        const bad = plus(found, miss), total = plus(found, sent), rate = stem.includes('次品率');
        return {
            model: '由出厂和剔除数还原原批次',
            expected: [
                rate ? target(over(bad, total), '%', decimals(stem)) : target(bad, '个')
            ],
            steps: [
                '原次品由检出和漏检两部分组成，共 ' + formatRatio(bad) + ' 件。',
                '原批总件数为出厂加剔除，共 ' + formatRatio(total) + ' 件。'
            ]
        };
    }
    const m = new RegExp('^' + N + '件商品中(?:有)?' + N + '件次品,?(?:检出|检出并剔除)' + N + '件(?:次品)?(?:,实际出厂' + N + '件)?(?:,漏检' + N + '件)?[,.。]?(?:求|问)?(?:最终|出厂|出厂商品的|实际出厂商品的)次品率(?:约|是|为|是多少|为多少)?(?:是多少|多少)?(?:,?(?:以百分数)?保留[0-6]位小数)?$').exec(stem);
    if (!m) return;
    const [total, bad, caught, statedOut, statedMiss] = m.slice(1).map((v)=>v === undefined ? undefined : Number(v));
    const left = total - caught, miss = bad - caught;
    req([
        total,
        bad,
        caught,
        ...[
            statedOut,
            statedMiss
        ].filter((v)=>v !== undefined)
    ].every(Number.isSafeInteger) && caught <= bad && bad <= total && left > 0, '总数、次品和剔除数必须是相容的非负整数，出厂数必须大于零。');
    req((statedOut === undefined || statedOut === left) && (statedMiss === undefined || statedMiss === miss), '题干给出的出厂数或漏检数与原始计数矛盾。');
    const x = ratio(BigInt(miss), BigInt(left));
    return {
        model: '剔除次品后的条件分母',
        expected: [
            {
                ...target(x, '%', decimals(stem)),
                closest: /约/.test(stem)
            }
        ],
        steps: [
            '出厂 ' + total + '−' + caught + '＝' + left + ' 件，漏检 ' + bad + '−' + caught + '＝' + miss + ' 件。',
            '分子和分母都限于实际出厂品。' + miss + '÷' + left + ' 的精确值是 ' + formatRatio(x) + '，约为 ' + decimal(unitRatio(x, '%'), 3) + '%。'
        ]
    };
}
function growth(stem) {
    const reverse = new RegExp('^整体(增长量|基期量)为' + N + ',该部分(增长贡献率为|拉动增长)' + N + '(%|个百分点),该部分增长量是多少$').exec(stem);
    if (reverse) {
        const useContribution = reverse[1] === '增长量';
        if (useContribution !== (reverse[3] === '增长贡献率为') || useContribution !== (reverse[5] === '%')) throw new Pending('所给的整体量与比例口径不匹配。');
        const base = calc(reverse[2]);
        req(base.n > 0n, '用于反推的整体量须为正。');
        const a = over(times(base, calc(reverse[4])), ratio(100n));
        return {
            model: '按贡献或拉动反推部分增量',
            expected: [
                target(a)
            ],
            steps: [
                '先确认比例的分母是整体' + reverse[1] + '。',
                '用该分母乘 ' + reverse[4] + '%，部分增量为 ' + formatRatio(a) + '。'
            ]
        };
    }
    const m = new RegExp('^部分增长量(?:为)?' + N + ',整体增长量(?:为)?' + N + ',整体基期量(?:为)?' + N + '[。,:]?(?:求|问)?(?:该部分的?)?(增长贡献率|拉动增长|增长贡献率和拉动增长)(?:与拉动增长)?(?:分别)?(?:是|为|有)?(?:多少)?(?:个百分点)?$').exec(stem);
    if (!m) return;
    const a = calc(m[1]), b = calc(m[2]), base = calc(m[3]);
    req(base.n > 0n && b.n !== 0n, '基期量必须为正，整体增量不能为零。');
    const contribution = target(over(a, b), '%'), pull = target(times(over(a, base), ratio(100n)), '百分点');
    const both = stem.includes('增长贡献率和拉动增长') || stem.includes('与拉动增长');
    return {
        model: '贡献率与拉动百分点分母',
        expected: both ? [
            contribution,
            pull
        ] : m[4] === '增长贡献率' ? [
            contribution
        ] : [
            pull
        ],
        steps: [
            '增长贡献率按部分增量除以整体增量，为 ' + m[1] + '÷' + m[2] + '，即 ' + formatRatio(unitRatio(contribution.x, '%')) + '%。',
            '拉动增长按部分增量除以整体基期量，换算后是 ' + formatRatio(pull.x) + ' 个百分点。'
        ]
    };
}
function work(stem) {
    const m = new RegExp('^甲单独完成一项工程需' + N + '天,乙单独完成同一工程需' + N + '天,2人同时以各自恒定效率合作,完成需多少天$').exec(stem);
    if (!m) return;
    const a = calc(m[1]), b = calc(m[2]);
    req(a.n > 0n && b.n > 0n, '独做工期必须为正。');
    const x = over(times(a, b), plus(a, b));
    return {
        model: '恒定效率合作',
        expected: [
            target(x, '天')
        ],
        steps: [
            '把总工程看作 1，各自一天做 1/' + m[1] + '、1/' + m[2] + '。',
            '把两份日效率相加，再用总量除以合效率，得 ' + formatRatio(x) + ' 天。'
        ]
    };
}
function geometry(stem) {
    const m = new RegExp('^三角形的三边(?:长)?(?:分别)?为' + N + '(?:厘米)?[,和]' + N + '(?:厘米)?[,和]' + N + '厘米,求(?:该三角形的)?(周长|面积)$').exec(stem);
    if (!m) return;
    const [a, b, c] = m.slice(1, 4).map(calc);
    const sides = [
        a,
        b,
        c
    ].sort((a, b)=>{
        const diff = minus(a, b);
        return diff.n < 0n ? -1 : diff.n > 0n ? 1 : 0;
    });
    const [u, v, w] = sides;
    req(u.n > 0n && minus(plus(u, v), w).n > 0n, '三边不能围成非退化三角形。');
    if (m[4] === '周长') return {
        model: '三角形可实现性与周长',
        expected: [
            target(plus(plus(a, b), c), '厘米')
        ],
        steps: [
            '最短两边之和大于最长边。',
            '三边相加得到周长。'
        ]
    };
    if (!same(plus(times(u, u), times(v, v)), times(w, w))) throw new Pending('三角形可实现，当前面积核验只覆盖已证实的直角三角形。');
    return {
        model: '直角条件与面积',
        expected: [
            target(over(times(u, v), ratio(2n)), '平方厘米')
        ],
        steps: [
            '两条短边的平方和等于长边平方，可作为相互垂直的底和高。',
            '两直角边相乘再除以 2 得面积。'
        ]
    };
}
function probability(stem) {
    const m = new RegExp('^甲乙丙(?:分别)?(独立|互斥)?参加考试,通过概率(?:分别)?为' + N + '%?[,和]' + N + '%?[,和]' + N + '%?[。,:](恰好[12]人|至少1人)通过的概率(?:是多少|为多少)?$').exec(stem);
    if (!m) return;
    if (!m[1]) throw new Pending('已知三人的边际通过率，尚缺相互独立或联合概率。');
    const nums = stem.slice(stem.indexOf('为') + 1).match(/\d+(?:\.\d+)?%?/g).slice(0, 3).map(calc);
    req(nums.every((x)=>x.n >= 0n && x.n <= x.d), '概率必须位于 0 到 1。');
    const count = m[5], one = ratio(1n), sum = nums.reduce(plus);
    if (m[1] === '互斥') {
        req(sum.n <= sum.d, '互斥事件的概率和不能超过 1。');
        return {
            model: '互斥事件的计数口径',
            expected: [
                target(count === '恰好2人' ? ratio(0n) : sum, '%')
            ],
            steps: [
                '互斥表示不能同时发生，恰好两人通过的概率为零。',
                '恰好一人与至少一人在互斥条件下相同，概率为边际通过率之和。'
            ]
        };
    }
    const terms = [];
    for(let mask = 0; mask < 8; mask++){
        const success = nums.map((_, j)=>!!(mask & 1 << j)), k = success.filter(Boolean).length;
        if (count === '恰好2人' ? k === 2 : count === '恰好1人' ? k === 1 : k >= 1) terms.push(nums.reduce((v, p, j)=>times(v, success[j] ? p : minus(one, p)), one));
    }
    return {
        model: '独立但概率可不同的互斥枚举',
        expected: [
            target(terms.reduce(plus), '%')
        ],
        steps: [
            '按三个人各自通过或未通过列出结果，保留符合“' + count + '”的情况。每种结果内部才根据相互独立相乘。',
            '各情况互斥，概率为 ' + terms.map(formatRatio).join('、') + '，相加得结果。不能把不同概率直接平均再套二项式。'
        ]
    };
}
function multiStep(stem) {
    const geo = new RegExp('^三角形面积为' + N + '平方厘米,沿平行于底边的直线截去顶端小三角形,小三角形与原三角形的对应边之比为(\\d+):(\\d+),剩余梯形的面积是多少平方厘米$').exec(stem);
    if (geo) {
        const area = calc(geo[1]), k = over(calc(geo[2]), calc(geo[3]));
        req(area.n > 0n && k.n > 0n && k.n < k.d, '被截部分必须位于原三角形内部，面积与边长比例须为正。');
        const removed = times(area, times(k, k)), left = minus(area, removed);
        return {
            model: '平行截线相似与剩余面积',
            expected: [
                target(left, '平方厘米')
            ],
            steps: [
                '平行线截出的顶端三角形与原三角形相似，对应边之比为 ' + formatRatio(k) + '。',
                '面积按边长比的平方缩放。截掉 ' + formatRatio(removed) + ' 平方厘米，原面积减去这部分，余 ' + formatRatio(left) + ' 平方厘米。'
            ]
        };
    }
    const restore = new RegExp('^沿平行于三角形底边的直线截去顶端小三角形,其对应边长是原三角形的(\\d+)/(\\d+),余下的梯形面积为' + N + '平方厘米,原三角形面积是多少平方厘米$').exec(stem);
    if (restore) {
        const k = over(calc(restore[1]), calc(restore[2])), rest = calc(restore[3]);
        req(k.n > 0n && k.n < k.d && rest.n > 0n, '相似比须在零和一之间，剩余面积须为正。');
        const kept = minus(ratio(1n), times(k, k));
        return {
            model: '由剩余面积反推整体',
            expected: [
                target(over(rest, kept), '平方厘米')
            ],
            steps: [
                '小三角形占原面积 ' + formatRatio(times(k, k)) + '，梯形占 ' + formatRatio(kept) + '。',
                '用已知梯形面积除以剩余的面积份额，得到整个三角形。'
            ]
        };
    }
    const deadline = new RegExp('^' + N + '名同工效工人原计划' + N + '天完成工程,做了' + N + '天后增加' + N + '名同工效工人,按完整工作日计,还至少需要多少天$').exec(stem);
    if (deadline) {
        const [p, d, u, more] = deadline.slice(1).map(calc);
        req([
            p,
            more
        ].every((n)=>n.d === 1n) && p.n > 0n && minus(d, u).n > 0n, '人数必须为整数，且须有剩余工作量。');
        const left = times(p, minus(d, u)), need = over(left, plus(p, more)), whole = ratio((need.n + need.d - 1n) / need.d);
        return {
            model: '扩充人数后反求完整工作日',
            expected: [
                target(whole, '天')
            ],
            steps: [
                '扣除已经完成的工作，剩余 ' + formatRatio(left) + ' 人天。',
                '除以增加后的在岗人数，最后一个未满工作日也要计入。'
            ]
        };
    }
    const wm = new RegExp('^同工效的' + N + '名工人原计划' + N + '天完成一项工程,工作' + N + '天后,剩余工程要求再用' + N + '天完成,至少还要增加多少名同工效工人$').exec(stem);
    if (wm) {
        const [people, days, used, remaining] = wm.slice(1).map(calc);
        req(people.n > 0n && people.d === 1n && days.n > 0n && used.n >= 0n && minus(days, used).n > 0n && remaining.n > 0n, '人数必须为正整数，剩余工期和剩余工程必须为正。');
        const work = times(people, minus(days, used)), need = over(work, remaining), ceiling = (need.n + need.d - 1n) / need.d, extra = ceiling > people.n ? ceiling - people.n : 0n;
        return {
            model: '恒定人效率与整数增员',
            expected: [
                target(ratio(extra), '个')
            ],
            steps: [
                '以人天计量，剩余工作量为 ' + formatRatio(work) + ' 人天。',
                '除以剩余天数需要 ' + formatRatio(need) + ' 人；人数向上取整，再减原有人数，需增加 ' + extra + ' 人。'
            ]
        };
    }
}
const scalarUnits = {
    '件': '个',
    '种': '个',
    '种方法': '个',
    '人': '个',
    '名': '个',
    '个': '个',
    '小时': '小时',
    '天': '天',
    '厘米': '厘米',
    '平方厘米': '平方厘米',
    '百分点': '百分点',
    '个百分点': '百分点',
    '千米': '千米',
    '%': '%',
    '': ''
};
function scalar(raw, context) {
    const s = text(raw).replace(/^(?:增长贡献率|贡献率|拉动增长|拉动)[为约]?/, '').replace(/^约(?:为)?/, '');
    const m = /^([\d.()+*/×÷+%\-]+?)(种方法|种|件|人|名|个|小时|天|平方厘米|厘米|个百分点|百分点|千米|%)?$/.exec(s);
    if (!m) return;
    const unit = scalarUnits[m[2] || ''];
    if (unit && unit !== context && !(unit === '%' && context === '')) return;
    try {
        return unit === '%' ? over(calc(m[1]), ratio(100n)) : calc(m[1]);
    } catch  {
        return;
    }
}
function optionParts(option) {
    return option.split(/[，,、；;]|和|与/).map((x)=>x.trim());
}
function equalityAudit(prose) {
    const src = prose.normalize('NFKC').replace(/−/g, '-').replace(/([\d)%])约等于(?=\s*[\d(])/g, '$1≈').replace(/([\d)%])不等于(?=\s*[\d(])/g, '$1≠').replace(/([\d)%])等于(?=\s*[\d(])/g, '$1=').replace(/(\d)乘(?:以)?(?=\d)/g, '$1×').replace(/(\d)除以(?=\d)/g, '$1÷');
    const part = /[0-9.()%!+*/×÷\-]/;
    for (const mark of src.matchAll(/[=≈≠]/g)){
        const i = mark.index;
        let a = i, b = i + 1;
        while(a > 0 && (part.test(src[a - 1]) || /[ \t]/.test(src[a - 1])))a--;
        while(b < src.length && (part.test(src[b]) || /[ \t]/.test(src[b])))b++;
        const left = src.slice(a, i).trim(), right = src.slice(i + 1, b).trim().replace(/\.$/, '');
        if (!left || !right || /[a-zA-Zα-ω]/.test(src[a - 1] || '') || /[a-zA-Zα-ω]/.test(src[b] || '')) throw new Pending('解析含暂不能独立检查的等式，请展开成数字步骤。');
        let x, y;
        try {
            x = calc(left);
            y = calc(right);
        } catch  {
            throw new Pending('解析中的算式没有完整的可核对运算或括号。');
        }
        const op = mark[0];
        if (op === '≈') {
            const digits = /^(\d+)(?:\.(\d+))?(%)?$/.exec(right);
            if (!digits) throw new Pending('近似式缺少可判定的保留位数。');
            const shown = digits[3] ? times(x, ratio(100n)) : x, claimed = digits[3] ? times(y, ratio(100n)) : y;
            req(same(rounded(shown, (digits[2] || '').length), claimed), '解析的近似式与所写小数位数不符：' + left + '≈' + right + '。');
        } else req(op === '=' ? same(x, y) : !same(x, y), '解析包含不成立的数值关系：' + left + op + right + '。');
    }
}
function sharedStatistics(material, stem) {
    const lines = material.normalize('NFKC').trim().split(/\n/).map((x)=>x.trim()).filter(Boolean);
    if (lines.length < 3 || lines.length > 100 || !/^模拟统计资料[：:]各项目单位均为件[。，,]基期和现期口径一致[。]?$/.test(lines[0])) throw new Pending('共用材料中的单位、时期或统计口径尚不能全部核实。');
    const rows = new Map();
    for (const line of lines.slice(1)){
        const r = /^([\u4e00-\u9fa5]{1,14})[：:]基期(\d+(?:\.\d+)?)件[,，]现期(\d+(?:\.\d+)?)件[。]?$/u.exec(line);
        if (!r) throw new Pending('有一行统计材料不能准确读取。');
        req(!rows.has(r[1]), '统计材料含重名项目。');
        rows.set(r[1], [
            calc(r[2]),
            calc(r[3])
        ]);
    }
    const m = /^([\u4e00-\u9fa5]{1,14})的(基期量|现期量|增长量|增长率)(?:是多少|为多少)(?:,以百分数保留([0-6])位小数)?$/.exec(stem);
    const pair = /^([\u4e00-\u9fa5]{1,14})的(现期量|增长量)占([\u4e00-\u9fa5]{1,14})的同口径数量的百分之几,以百分数保留([0-6])位小数$/.exec(stem);
    if (!m && !pair) throw new Pending('共用材料已读取，设问还缺对应的核验规则。');
    const name = (m || pair)[1], row = rows.get(name);
    if (!row) throw new Pending('未在共用材料中找到题干要求的项目。');
    const [base, current] = row, delta = minus(current, base);
    if (pair) {
        const denominator = rows.get(pair[3]);
        if (!denominator) throw new Pending('题目点名的分母未在统计材料出现。');
        const useCurrent = pair[2] === '现期量', bottom = useCurrent ? denominator[1] : minus(denominator[1], denominator[0]);
        req(bottom.n > 0n, '所比较的同口径分母必须为正。');
        return {
            model: '共用统计材料的同口径占比',
            expected: [
                target(over(useCurrent ? current : delta, bottom), '%', Number(pair[4]))
            ],
            steps: [
                '从材料分别找到 ' + name + ' 和 ' + pair[3] + '，统一取' + pair[2] + '。',
                '前一项除以后项，再按百分数的指定位数舍入。'
            ]
        };
    }
    const kind = m[2], rates = kind === '增长率';
    if (rates) req(base.n > 0n, '增长率的基期分母必须为正。');
    if (rates !== (m[3] !== undefined)) throw new Pending('百分数与题干所问的量或精度不匹配。');
    const value = kind === '基期量' ? base : kind === '现期量' ? current : kind === '增长量' ? delta : over(delta, base);
    return {
        model: '共用统计材料的期间与增长口径',
        expected: [
            target(value, rates ? '%' : '个', rates ? Number(m[3]) : undefined)
        ],
        steps: [
            '从材料取 ' + name + ' 的基期 ' + formatRatio(base) + ' 件、现期 ' + formatRatio(current) + ' 件。',
            '现期减基期得增长量 ' + formatRatio(delta) + ' 件；增长率以基期为分母。'
        ]
    };
}
function hashText(s) {
    let a = 2166136261, b = 5381;
    for(let i = 0; i < s.length; i++){
        a = Math.imul(a ^ s.charCodeAt(i), 16777619);
        b = Math.imul(b, 33) ^ s.charCodeAt(i);
    }
    return s.length + '-' + (a >>> 0).toString(16) + '-' + (b >>> 0).toString(16);
}
const cacheKey = (q)=>JSON.stringify([
        q.module,
        q.stem,
        q.material || '',
        q.options,
        q.answer ?? null,
        q.explanation || '',
        q.fastMethod || ''
    ]);
export function mathFingerprint(q) {
    return hashText(cacheKey(q));
}
export const isMathModule = (m)=>m === '资料分析' || m === '数量关系';
const cache = new Map();
export function verifyMathQuestion(q) {
    if (!isMathModule(q.module)) return;
    const key = cacheKey(q), fingerprint = hashText(key), cached = cache.get(key);
    if (cached) return cached;
    const result = {
        version: 1,
        status: 'pending',
        model: '尚无可独立复核的模型',
        reason: '尚未完整识别题干的量、条件和设问。',
        steps: [],
        fingerprint
    };
    try {
        const stem = normalCounts(text(q.stem));
        if (q.options.length !== 4) throw new Pending('缺少四个完整选项，不能核对唯一选择。');
        let proof;
        if (q.material?.trim()) proof = sharedStatistics(q.material, stem);
        else if (/^以下四个(?:正)?分数中(?:最大|最小)的是(?:哪一个)?$/.test(stem) || /^分母为\d+或\d+的以下四个正分数中(?:最大|最小)的是哪一个$/.test(stem)) {
            const denoms = /^分母为(\d+)或(\d+)/.exec(stem);
            if (denoms) req(q.options.every((o)=>{
                const f = /^(\d+)\/(\d+)$/.exec(text(o));
                return f && Number(f[1]) > 0 && denoms.slice(1).includes(f[2]);
            }), '分数选项的分母或正值与题干不一致。');
            const xs = q.options.map((v)=>calc(v));
            const max = stem.includes('最大');
            const value = xs.reduce((a, b)=>minus(a, b).n > 0n === max ? a : b);
            proof = {
                model: '分数共同基准与精确交叉比较',
                expected: [
                    target(value)
                ],
                steps: [
                    '统一分母或交叉相乘，逐对核验，目标分数为 ' + formatRatio(value) + '。'
                ]
            };
        } else if (/^下列数值中最接近/.test(stem)) {
            const match = /^下列数值中最接近([\d.()%!+*/×÷\-]+)的是$/.exec(stem);
            if (match) {
                const x = calc(match[1]), scores = q.options.map((o)=>{
                    const val = calc(o), diff = minus(val, x);
                    return ratio(diff.n < 0n ? -diff.n : diff.n, diff.d);
                });
                let best = 0;
                for(let i = 1; i < scores.length; i++)if (minus(scores[i], scores[best]).n < 0n) best = i;
                req(scores.filter((y)=>same(y, scores[best])).length === 1, '两个选项到精确结果的距离相同。');
                proof = {
                    model: '精确反乘与选项间距',
                    expected: [
                        target(calc(q.options[best]))
                    ],
                    steps: [
                        '原算式精确值为 ' + formatRatio(x) + '。',
                        '四项的绝对误差依次为 ' + scores.map(formatRatio).join('、') + '，取唯一最小者。'
                    ]
                };
            }
        } else proof = arithmetic(stem) || assignment(stem) || quality(stem) || growth(stem) || multiStep(stem) || work(stem) || geometry(stem) || probability(stem);
        if (!proof) throw new Pending(result.reason);
        result.model = proof.model;
        result.steps = proof.steps;
        result.exact = proof.expected.map((e)=>formatRatio(unitRatio(e.x, e.unit)) + (e.unit === '个' ? '' : e.unit)).join('，');
        const normalized = q.options.map((o)=>{
            const parts = optionParts(o);
            if (parts.length !== proof.expected.length) throw new Pending('选项数量或量的口径尚不能核对。');
            return parts.map((p, j)=>{
                const v = scalar(p, proof.expected[j].unit);
                if (!v) throw new Pending('选项包含无法确证的量或单位：' + p);
                return v;
            });
        });
        const vectors = normalized.map((v)=>v.map(formatRatio).join('|'));
        req(new Set(vectors).size === 4, '有数值等价的选项，请重出选项。');
        const answers = normalized.map((values, i)=>values.every((v, j)=>{
                const e = proof.expected[j];
                const unit = e.unit;
                if (e.places !== undefined) return same(rounded(unitRatio(e.x, unit), e.places), unitRatio(v, unit));
                if (same(e.x, v)) return true;
                if (e.closest) {
                    const digits = /^(?:约)?\d+(?:\.(\d+))?%$/.exec(text(optionParts(q.options[i])[j]));
                    return !!digits && same(rounded(unitRatio(e.x, '%'), (digits[1] || '').length), unitRatio(v, '%'));
                }
                return false;
            }) ? i : -1).filter((i)=>i >= 0);
        req(answers.length === 1, answers.length ? '多个选项符合题设精度。' : '没有选项符合独立计算的结果和题设精度。');
        result.correctLabel = letters[answers[0]];
        req(q.answer === result.correctLabel, '原标准答案为 ' + (q.answer || '未填') + '，独立验算得到 ' + result.correctLabel + '。');
        const prose = [
            q.explanation,
            q.fastMethod
        ].filter(Boolean).join('\n');
        for (const claim of prose.matchAll(/(?:故选|所以应选|本题选|正确答案(?:为|是|[：:]))\s*([ABCD])/g))req(claim[1] === result.correctLabel, '解析中给出的答案字母与独立验算不一致。');
        equalityAudit(prose);
        result.status = 'verified';
        result.reason = '题干条件、唯一选项与标准答案已通过程序验算。';
    } catch (e) {
        result.status = e instanceof Pending ? 'pending' : 'rejected';
        result.reason = e instanceof Error ? e.message : '尚不能独立复核。';
    }
    if (cache.size >= 1000) cache.clear();
    Object.freeze(result.steps);
    Object.freeze(result);
    cache.set(key, result);
    return result;
}
