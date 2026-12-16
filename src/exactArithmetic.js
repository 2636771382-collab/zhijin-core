export function ratio(n, d = 1n) {
    if (d === 0n) throw Error('分母不能是零。');
    if (d < 0n) {
        n = -n;
        d = -d;
    }
    let a = n < 0n ? -n : n, b = d;
    while(b)[a, b] = [
        b,
        a % b
    ];
    return {
        n: n / a,
        d: d / a
    };
}
export function plus(a, b) {
    return ratio(a.n * b.d + b.n * a.d, a.d * b.d);
}
export function times(a, b) {
    return ratio(a.n * b.n, a.d * b.d);
}
export function minus(a, b) {
    return plus(a, {
        n: -b.n,
        d: b.d
    });
}
export function over(a, b) {
    return ratio(a.n * b.d, a.d * b.n);
}
export function same(a, b) {
    return a.n === b.n && a.d === b.d;
}
export function formatRatio(a) {
    return a.d === 1n ? String(a.n) : a.n + '/' + a.d;
}
export function rounded(a, places) {
    const scale = 10n ** BigInt(places), abs = a.n < 0n ? -a.n : a.n;
    const rounded = (2n * abs * scale + a.d) / (2n * a.d);
    return ratio((a.n < 0n ? -1n : 1n) * rounded, scale);
}
export function decimal(a, places) {
    const x = rounded(a, places), v = x.n * 10n ** BigInt(places) / x.d;
    const chars = String(v < 0n ? -v : v).padStart(places + 1, '0');
    return (v < 0n ? '-' : '') + (places ? chars.slice(0, -places) + '.' + chars.slice(-places) : chars);
}
export function exactArithmetic(text) {
    const src = text.normalize('NFKC').replace(/\s/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
    if (!src || src.length > 300) throw Error('算式为空或太长。');
    let pos = 0;
    function atom() {
        if (src[pos] === '+') {
            pos++;
            return atom();
        }
        if (src[pos] === '-') {
            pos++;
            const x = atom();
            return ratio(-x.n, x.d);
        }
        let x;
        if (src[pos] === '(') {
            pos++;
            x = addition();
            if (src[pos++] !== ')') throw Error('算式括号未配对。');
        } else {
            const m = /^(?:\d+(?:\.\d+)?|\.\d+)/.exec(src.slice(pos));
            if (!m || m[0].length > 40) throw Error('算式包含尚不能核对的量。');
            pos += m[0].length;
            const [i, f = ''] = m[0].split('.');
            x = ratio(BigInt((i || '0') + f), 10n ** BigInt(f.length));
        }
        if (src[pos] === '%') {
            pos++;
            x = over(x, ratio(100n));
        }
        if (src[pos] === '!') {
            pos++;
            if (x.d !== 1n || x.n < 0n || x.n > 60n) throw Error('阶乘的对象必须是范围内的非负整数。');
            let a = 1n;
            for(let i = 2n; i <= x.n; i++)a *= i;
            x = ratio(a);
        }
        return x;
    }
    function product() {
        let x = atom();
        while(src[pos] === '*' || src[pos] === '/'){
            const op = src[pos++], b = atom();
            x = op === '*' ? times(x, b) : over(x, b);
        }
        return x;
    }
    function addition() {
        let x = product();
        while(src[pos] === '+' || src[pos] === '-'){
            const op = src[pos++], b = product();
            x = op === '+' ? plus(x, b) : minus(x, b);
        }
        return x;
    }
    const result = addition();
    if (pos !== src.length) throw Error('算式含有未识别的运算或单位。');
    return result;
}
