# 知进 · Zhijin Core

**少一句「每岗至少一人」，为什么答案从 84 变成了 108？** 知进把这类容易漏掉的条件交给程序复算。出题器给出题面和备选答案，校验器再从题面提取约束、独立计算、核对选项，最后检查答案字母。

Zhijin Core is a dependency-free JavaScript toolkit for offline quantitative practice in Chinese. It generates practice variants, checks supported question patterns against their visible premises, and summarizes attempt records while keeping assisted and skipped work distinct.

## 试一试

需要 Node.js 22 或更高版本。在项目根目录执行 `node --test` 即可跑测试，无需安装依赖。如果本机有 Python 3，可运行以下命令，在浏览器打开 [本地演示](http://127.0.0.1:8080/demo/)。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

在演示页切换「每岗至少一人」，然后选一次答案。六人中甲乙同岗、丙丁不同岗、戊不与丙同岗。允许空岗时有 3 × 3 × 2 × 2 × 3 = 108 种。指定某个岗位为空，剩下两个岗位有 8 种安排。丙丁必须分开，因此不会同时空两个岗。要求三岗都有人时，剩下 108 − 3 × 8 = 84 种。生成器用容斥，校验器逐一检查 729 种安排。

在根目录新建一个 `example.mjs`，用 `node example.mjs` 运行。

```js
import {
  makeDepartmentConditionQuestion, makeVerifiedPracticeQuestion,
  makeMentalPractice, verifyMathQuestion, summarizeArchiveAttempts
} from './index.js';

const q = makeDepartmentConditionQuestion(true);
console.log(q.mathCheck.exact);                          // "84"
console.log(verifyMathQuestion({...q, answer:'B'}).status); // "rejected"
console.log(makeVerifiedPracticeQuestion('growth', 42).stem);
console.log(makeMentalPractice('simplifyChain', 3).stem);

const record = {outcome:'correct', response_origin:'genuine', evaluation_validity:'valid'};
const stats = summarizeArchiveAttempts([
  {...record, aid_status:'closed_book'}, {...record, aid_status:'hint'}, {outcome:'skipped'}
]);
console.log(stats.correct, stats.closedBookCorrect, stats.skipped); // 2 1 1
```

## 接口与边界

| 接口 | 用法 |
| --- | --- |
| `makeVerifiedPracticeQuestion(family, seed)` | 支持 counting、quality、growth、geometry、work、probability、arithmetic。相同种子可重现题面，时间戳与随机 ID 会变化。 |
| `makeMentalPractice(kind, seed)` | 速算题的九种类型见 `MENTAL_KINDS`，中文名称见 `MENTAL_LABELS`。 |
| `verifyMathQuestion(q)` | 提供 module（数量关系或资料分析）、stem、四个字符串选项 options 和字母 answer。可附 material、explanation、fastMethod。 |
| `exactArithmetic(text)` | 有界四则运算、百分数与阶乘，结果为 BigInt 分子和分母。用 `formatRatio` 转成字符串。 |
| `summarizeArchiveAttempts(rows)` | 接收逐题记录。辅助作答可能同时计入正确数和辅助次数。被迫选择及明确排除的记录单独统计。 |
| `attemptTiming(attempt)` | 区分完整耗时、部分计时与缺失值。 |

校验结果可能是 `verified`（支持的规则通过）、`pending`（题面无法充分识别）或 `rejected`（校验失败，详见 reason）。模块超出支持范围时返回 `undefined`。只有明确通过的题目才适合自动计分。规则覆盖有限，无法判断任意自然语言题目或每一句解析的正确性。浏览器端生成 ID 需要支持 crypto.randomUUID 的安全上下文，如 localhost 或 HTTPS。

## 数据和贡献

从知进 Android 2.21.0 工程中提取计算与作答统计模块，转换为独立 ES 模块。演示仅在内存中运行，无网络请求或账号依赖。[学习交接包格式](schema/learning_transfer.schema.json) 是数据结构说明，仓库不附带学习档案或第三方题库。

欢迎提交能重现问题的最小例子。请附上题型、种子、预期结果和推导，用自拟题替代真实试卷与私人记录。新增规则时请同时测试正确答案和一个容易混淆的错误答案。

[MIT License](LICENSE) · Copyright © 2026 Zhijin Study contributors
