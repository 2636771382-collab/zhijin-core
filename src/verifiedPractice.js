const uid = ()=>globalThis.crypto.randomUUID();
import { decimal, exactArithmetic as calc, formatRatio, minus, plus, ratio, times } from './exactArithmetic.js';
import { verifyMathQuestion } from './mathVerification.js';
export function seedNumber(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) return Math.abs(Math.trunc(seed)) >>> 0;
    return Array.from(String(seed)).reduce((a, c)=>Math.imul(a, 31) + c.charCodeAt(0) >>> 0, 7);
}
export function checkedPractice(stem, choices, knowledge, explanation, seed, module = '数量关系') {
    const n = seedNumber(seed), shift = n % 4, options = [
        ...choices.slice(shift),
        ...choices.slice(0, shift)
    ];
    const q = {
        id: uid(),
        stem,
        options,
        knowledge,
        module,
        explanation,
        answer: [
            'A',
            'B',
            'C',
            'D'
        ][(4 - shift) % 4],
        sourceType: '模拟题',
        source: '知进 · 本机数学变式',
        verification: 'verified',
        year: '',
        images: [],
        isDemo: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
    };
    const check = verifyMathQuestion(q);
    if (check?.status !== 'verified') throw Error('本地题未通过独立复算：' + (check?.reason || '缺少核验规则'));
    q.mathCheck = check;
    return q;
}
const alternatives = (v, unit = '')=>[
        v,
        v >= 2 ? v - 2 : v + 3,
        v + 5,
        v >= 9 ? v - 9 : v + 9
    ].map((n)=>n + unit);
export function makeDepartmentConditionQuestion(requireAll) {
    const stem = '六人分到三个不同岗位，甲乙同岗、丙丁不同岗、戊不与丙同岗' + (requireAll ? '，每岗至少一人' : '') + '，有多少种分法？';
    const reasoning = '甲乙作为一个选择，有3个岗位可选。丙选任意岗位，丁和戊各避开丙所在的岗位，己任选。总数 3×3×2×2×3＝108。' + (requireAll ? '固定一个空岗时只有两个岗位可用，分法 2×2×1×1×2＝8。丙丁不同岗，两个岗位不可能同时为空。每岗均有人时 108−3×8＝84。' : '题干没有要求三个岗位都有人，取108。');
    return checkedPractice(stem, requireAll ? [
        '84种',
        '108种',
        '36种',
        '72种'
    ] : [
        '108种',
        '36种',
        '72种',
        '84种'
    ], '限制分配 · 同岗、不同岗及岗位人数', reasoning, requireAll ? 0 : 3);
}
export function makeVerifiedPracticeQuestion(family, seed) {
    if (![
        'counting',
        'quality',
        'growth',
        'geometry',
        'work',
        'arithmetic',
        'probability'
    ].includes(family)) throw new RangeError('Unknown family');
    const n = seedNumber(seed), t = 1 + Math.floor(n / 3) % 91;
    if (family === 'counting') {
        const people = 5 + Math.floor(n / 6) % 4, departments = 2 + Math.floor(n / 24) % 3, full = n % 2 === 0, extra = Math.floor(n / 2) % 3 === 1, alternate = Math.floor(n / 2) % 3 === 2;
        if (people === 6 && departments === 3 && extra) return makeDepartmentConditionQuestion(full);
        const stem = people + '人分配到' + departments + '个不同部门，' + (alternate ? '甲乙不同岗，丙丁同岗，甲丙不同岗' : '甲乙同部门') + (extra ? '，丙丁不同岗，戊不与丙同岗' : '') + (full ? '，每个部门至少1人' : '，允许空部门') + '，共有多少种分法？';
        const allowed = (groups)=>alternate ? groups * (groups - 1) ** 2 * groups ** (people - 4) : extra ? groups * groups * (groups - 1) ** 2 * groups ** (people - 5) : groups ** (people - 1);
        let a = allowed(departments);
        if (full) {
            let combinations = 1;
            for(let omitted = 1; omitted <= departments; omitted++){
                combinations = combinations * (departments - omitted + 1) / omitted;
                a += (omitted % 2 ? -1 : 1) * combinations * allowed(departments - omitted);
            }
        }
        return checkedPractice(stem, alternatives(a, '种'), '有限分配 · 占用与相斥', (alternate ? '先给丙丁选共同部门。甲避开丙，乙避开甲。' : '先把甲乙看成一项。') + (full ? '题目要求每部门有人。用容斥扣去指定部门为空的情况，并依次修正多个空部门的重复计算。' : '允许空部门，因此不扣去部门没被选中的分法。') + (extra ? '丙先选岗，丁和戊各自排除丙所在岗。' : ''), n);
    }
    if (family === 'quality') {
        const sent = 600 + t * 20, found = 50 + t, bad = found + 18 + t, total = sent + found;
        if (n % 3) {
            const rate = n % 3 === 2;
            const opts = rate ? [
                bad / total,
                (bad - found) / sent,
                found / total,
                bad / sent
            ].map((x)=>(x * 100).toFixed(3) + '%') : alternatives(bad, '件');
            return checkedPractice('一批商品检出并剔除' + found + '件次品后，实际出厂' + sent + '件，其中漏检次品' + (bad - found) + '件，原批次' + (rate ? '的次品率是多少，以百分数保留三位小数' : '共有多少件次品') + '？', opts, '还原原批次 · 检出与漏检', '检出的次品和出厂的漏检次品互不重叠。合计得到原次品；还原原总件数时要把剔除的件数加回来。', n, '资料分析');
        }
        const value = decimal(times(ratio(BigInt(bad - found), BigInt(sent)), ratio(100n)), 3);
        const opts = [
            value + '%',
            decimal(times(ratio(BigInt(bad - found), BigInt(total)), ratio(100n)), 3) + '%',
            decimal(times(ratio(BigInt(bad), BigInt(total)), ratio(100n)), 3) + '%',
            decimal(times(ratio(BigInt(found), BigInt(bad)), ratio(100n)), 3) + '%'
        ];
        return checkedPractice(total + '件商品中有' + bad + '件次品，检出并剔除' + found + '件次品，出厂商品的次品率是多少，以百分数保留三位小数？', opts, '漏检与条件分母', '先从全部次品中扣除检出的次品，再从总件数中扣除被剔除的件数。把剩余次品除以实际出厂数，最后统一舍入。', n, '资料分析');
    }
    if (family === 'growth') {
        const total = 100 * (2 + t), pc = [
            15,
            20,
            25,
            30,
            35,
            40,
            45,
            50,
            60
        ][Math.floor(n / 7) % 9], inc = total * pc / 100, base = total * [
            2,
            4,
            5,
            10
        ][n % 4], pull = inc * 100 / base;
        if (n % 3) {
            const contribution = n % 3 === 1;
            return checkedPractice((contribution ? '整体增长量为' + total + '，该部分增长贡献率为' + pc + '%' : '整体基期量为' + base + '，该部分拉动增长' + pull + '个百分点') + '，该部分增长量是多少？', alternatives(inc), '反推部分增量', '读清比率的分母，先换成小数，再乘对应的整体量。', n, '资料分析');
        }
        return checkedPractice('部分增长量为' + inc + '，整体增长量为' + total + '，整体基期量为' + base + '。增长贡献率和拉动增长分别是多少？', [
            pc + '%，' + pull + '个百分点',
            pc + '%，' + pc + '个百分点',
            pull + '%，' + pc + '个百分点',
            pull + '%，' + pull + '个百分点'
        ], '贡献率与拉动 · 两种分母', '圈出部分增量，分别与整体增长量、整体基期量相比；后者换算成拉动增长的百分点。', n, '资料分析');
    }
    if (family === 'geometry') {
        if (n % 3 === 0) {
            const s = t + 2;
            return checkedPractice('三角形的三边长分别为' + 3 * s + '厘米、' + 4 * s + '厘米和' + 5 * s + '厘米，求该三角形的面积？', alternatives(6 * s * s, '平方厘米'), '辨别直角与面积', '先检验两短边的平方和等于长边的平方，再将两短边看作底和高。', n);
        }
        const scale = 3 + Math.floor(n / 13) % 5, small = 1 + Math.floor(n / 17) % (scale - 1), area = scale * scale * (t + 5), removed = (t + 5) * small * small;
        if (n % 3 === 2) return checkedPractice('沿平行于三角形底边的直线截去顶端小三角形，其对应边长是原三角形的' + small + '/' + scale + '，余下的梯形面积为' + (area - removed) + '平方厘米，原三角形面积是多少平方厘米？', alternatives(area, '平方厘米'), '相似面积 · 由剩余还原整体', '相似比平方是截掉的份额，从一整份里扣除这一份。已知剩余多少，除以剩余所占的份额即可还原整体。', n);
        return checkedPractice('三角形面积为' + area + '平方厘米，沿平行于底边的直线截去顶端小三角形，小三角形与原三角形的对应边之比为' + small + '：' + scale + '，剩余梯形的面积是多少平方厘米？', alternatives(area - removed, '平方厘米'), '平行截线 · 相似面积与差量', '先把对应边长之比平方得到小三角形占原面积的份额，再从原面积扣掉小三角形面积。', n);
    }
    if (family === 'work') {
        const p = t + 5, d = 14 + t % 4, done = 2 + t % 3, remaining = 6 + t % 2, need = Math.ceil(p * (d - done) / remaining);
        if (n % 3 === 1) {
            const extra = 3 + t, days = Math.ceil(p * (d - done) / (p + extra));
            return checkedPractice(p + '名同工效工人原计划' + d + '天完成工程，做了' + done + '天后增加' + extra + '名同工效工人，按完整工作日计，还至少需要多少天？', alternatives(days, '天'), '增员后反求工期', '把已完成部分减去，以人天记剩余量，再除以所有在岗人数。按整天回答须向上取整。', n);
        }
        if (n % 3 === 2) {
            const days = 6 * (t + 2);
            return checkedPractice('甲单独完成一项工程需' + days + '天，乙单独完成同一工程需' + days / 2 + '天，两人同时以各自恒定效率合作，完成需多少天？', alternatives(days / 3, '天'), '两人合作的恒定效率', '将工程看作一份。乙每天做甲的两倍，两人一起每一天做甲的三倍，所以合作工期是甲单独做的三分之一。', n);
        }
        return checkedPractice('同工效的' + p + '名工人原计划' + d + '天完成一项工程，工作' + done + '天后，剩余工程要求再用' + remaining + '天完成，至少还要增加多少名同工效工人？', alternatives(need - p, '人'), '工程效率 · 人天与整数增员', '先算原班人马做剩余工程需要多少人天，除以新的工期。人数要向上取整，最后扣除原有工人。', n);
    }
    if (family === 'probability') {
        const a = 30 + Math.floor(n / 3) % 49, b = 40 + Math.floor(n / 7) % 31, c = 27 + Math.floor(n / 13) % 39;
        const question = [
            '恰好两人',
            '恰好一人',
            '至少一人'
        ][n % 3];
        const value = n % 3 === 0 ? a * b * (100 - c) + a * (100 - b) * c + (100 - a) * b * c : n % 3 === 1 ? a * (100 - b) * (100 - c) + (100 - a) * b * (100 - c) + (100 - a) * (100 - b) * c : 1000000 - (100 - a) * (100 - b) * (100 - c);
        const pc = decimal(ratio(BigInt(value), 10000n), 4);
        const choices = [
            pc + '%',
            ...[
                1,
                -2,
                -4
            ].map((d)=>decimal(ratio(BigInt(value + d * 10000), 10000n), 4) + '%')
        ];
        const steps = n % 3 === 2 ? '至少一人与无人通过互为补集。相互独立才能把三个人的不通过概率连乘；用一减去这个乘积。' : n % 3 === 0 ? '固定唯一失败的人，逐种计算两人通过及一人失败的概率。三个事件互斥，所以可加。' : '固定唯一通过的人，把其通过率和另外两人的不通过率相乘。三个互斥情况相加。';
        return checkedPractice('甲乙丙分别独立参加考试，通过概率分别为' + a + '%、' + b + '%、' + c + '%。' + question + '通过的概率是多少？', choices, '不同通过率的独立事件', steps, n);
    }
    const rate = 105 + t, sum = (75 + t) * rate, expr = sum + '÷' + (rate / 100).toFixed(2);
    if (n % 2) return checkedPractice('下列数值中最接近' + (sum + 13) + '÷' + (rate / 100).toFixed(2) + '的是？', [
        (75 + t) * 100,
        (75 + t) * 100 - 100,
        (75 + t) * 100 + 100,
        (75 + t) * 100 + 200
    ].map(String), '反乘定精度', '用各选项反乘原除数，看生成的数离被除数多远。候选商相差一百，乘回去相差一百多；只有原整数候选对应的差是十三。', n, '资料分析');
    return checkedPractice('计算' + expr + '，四舍五入至整数？', alternatives((75 + t) * 100), '反乘定商', '把除数扩大一百倍成为整数，先找整十商比较余量；最后将原式的数量级还原。', n, '资料分析');
}
