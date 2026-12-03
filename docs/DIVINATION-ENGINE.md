# Divination engine

This module exposes six browser-only calculators through `DivinationTools`:

| Tool id          | Scope                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `iching`         | Six-line I Ching casting with secure random three-coin throws, original/changed/mutual hexagrams, manual lines, and all 64 ancient judgments / 384 line texts.                                                |
| `liuyao`         | Liu Yao display with NaJia stems/branches, five relatives, six spirits, palace stage, world/response lines, day/month GanZhi and void branches.                                                               |
| `meihua`         | Number-reporting and original lunar year/month/day/hour method: remainder rules, moving line, changed/mutual hexagrams, body/use and elemental relationship.                                                  |
| `fengshui`       | True-north 24-mountain compass; full period/mountain/facing star charts with basic and Shen replacement methods; Ming Gua with explicit Li Chun boundary; all eight personal and house directional relations. |
| `date-selection` | Lunar-typescript JianChu 12 officers, date GanZhi, lunar day, solar-term label, Yi/Ji, clash and Sha.                                                                                                         |
| `name`           | Manual verified stroke counts only; five grids and three talents with displayed formulas.                                                                                                                     |

The engine is in `src/engine/divination.ts`, and the React adapter is in `src/components/DivinationTools.tsx`. Results include `DIVINATION_VERSION`, method text, and source links so a saved JSON record can be interpreted later. The save callback receives `(title, data)` and is intentionally supplied by the host app.

## Rules and boundaries

I Ching uses King Wen ordering for the 64 hexagrams. Lines are represented from first line (bottom) to sixth line (top); `6` is old yin, `7` young yang, `8` young yin, and `9` old yang. Mutual hexagram uses lines 2–4 as lower and 3–5 as upper. No claim is made that the generated result predicts an outcome.

Liu Yao follows the palace tables and NaJia / six-spirit / world-response rules in _Zeng Shan Bu Yi_. The engine gives the structural chart only. It does not select a question-specific用神, judge旺衰, or turn the chart into a deterministic prediction.

Meihua uses the _Meihua Yishu_ remainder rules: an exact multiple of 8 gives 坤, and an exact multiple of 6 gives the sixth moving line. When moving input is omitted the two entered numbers are summed. The separate time mode accepts verified lunar month/day and year/hour branch numbers. Upper = year branch + month + day; lower and moving seed = upper + hour branch. Leap-month mode uses the original numbered month, an explicit local convention. Date boundary is midnight. The original 观梅 example (辰年十二月十七日申时) verifies 革, first line moving, 咸; body 兑 / use 离.

The compass takes a true-north clockwise bearing. Each mountain occupies a 15° sector centered on the listed mountain; the north sector is split at 0° and wraps through 360°. The full chart shows period, mountain and facing stars separately. The period star arriving in the measured sitting/facing palace enters the center of the respective star chart. Its original Luoshu palace supplies a mountain of the same 元龙; 阳 flies forward and 阴 backward. Five-yellow uses the current period's corresponding 元龙 polarity. The basic chart follows the original 《沈氏玄空学》卷一《论下卦》.

The optional replacement chart applies the original 《论起星》 table: 子癸甲申=1; 壬卯乙未坤=2; 乾亥辰巽巳戌=6; 酉辛丑艮丙=7; 寅午庚丁=9. Five-yellow remains five. The interface shows the original star, substituted mountain, polarity, direction and final central star; it does not decide from the bearing alone which school-specific 兼向 rule to use. At offsets of at least 3° the basic mode shows a note based on the source's distinction. Actual site forms, water routes, special empty lines and personal predictions are outside this numerical chart.

Eight Mansions uses 《玉匣记》大游年歌, starting the personal gua and the sitting-direction house gua separately at 伏位 and laying the eight relations clockwise. This is an eight-direction method. The source also discusses door-starting usage; this interface clearly identifies its chosen starting basis rather than mixing it with door-starting rules.

Ming Gua uses the traditional male/female binary formula and requires the user to choose whether the birth instant was before Li Chun. It does not treat January 1 as the traditional year boundary and does not infer gender from a name.

The name calculator accepts only supplied stroke numbers. It applies single-surname and single-given-name virtual-one rules and shows every formula. External primary evidence: 熊崎健翁《最新姓名学：開運の礎》, 1939, NDL digital item 1107089 (scan169 colophon: 昭和十四年七月十九日發行). Printed pp.116–117 (scan68) explain 五格剖象; printed pp.120–121 (scan70) show the virtual one for a single-character surname/given name, exclude that virtual one from the total, and show an outer value of 2 in single+single examples. The 原敬 example (10,13) is a test fixture: heaven11, person23, earth14, outer2, total23. The element pairs are independently supported by 熊崎健翁《熊崎式姓名学大奥義・人之巻》, 五聖閣, 1931, NDL item1104872 scans40–41, printed pp.71–72: 1/2木, 3/4火, 5/6土, 7/8金, 9/10水. The 1939 work's scan75 explains grouping values by their last digit; a last digit of zero therefore corresponds to ten. These sources establish the historical method, not predictive validity. The calculator does not guess strokes, rate an 81-number table, or promise naming outcomes.

`src/data/zhouyi.ts` contains only public-domain ancient text extracted from Wikisource 周易; no modern translation or commentary was copied. Each of 64 entries retains its source URL and revision id. All 384 line texts, and special 用九/用六, are present. Source alternate-reading templates preserve the base reading. Tests check the six line labels and ensure markup was removed without deleting base-text variants.

Every form marks its last result stale after input edits and disables the save button until recalculation. The name display retains the computed name snapshot. Date filtering only filters the already-computed rows and does not change the underlying query.

The date selector delegates JianChu and almanac data to `lunar-typescript` 1.8.7. The visible “宜 / 忌” are traditional almanac fields and are not safety, medical, legal or financial recommendations.

## Sources

- [《周易》](https://zh.wikisource.org/wiki/周易)
- [《增删卜易》：八卦各宫全图](https://zh.wikisource.org/wiki/增刪卜易/3/八卦各宮全圖)
- [《增删卜易》：纳甲歌、起六神诀、安世应要领](https://zh.wikisource.org/wiki/增刪卜易#納甲歌)
- [《梅花易数》卷一](https://zh.wikisource.org/wiki/梅花易數/卷一)
- [《灵城精义》](https://zh.wikisource.org/wiki/靈城精義)
- [《八宅明镜》卷上](https://www.shidianguji.com/book/SDZJ0176/chapter/1kjnh07ut4ppe)
- [lunar-typescript](https://github.com/6tail/lunar-typescript)
- [《沈氏玄空学》卷一：论下卦、论罗经、论起星](https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533)
- [《沈氏玄空学》卷五：替星与子山午向实例](https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199537)
- [《玉匣记》大游年歌](https://zh.wikisource.org/wiki/玉匣記#民俗吉凶日篇_大遊年歌)
- [熊崎健翁原著，第116–117页](https://dl.ndl.go.jp/pid/1107089/1/68)
- [熊崎健翁原著，第120–121页](https://dl.ndl.go.jp/pid/1107089/1/70)

## Verification

The divination, fengshui and Zhouyi corpus suites contain 47 tests. They cover the complete 64/384 corpus; 64 unique binary mappings and palace coverage; pure Qian/Kun; moving and mutual lines; invalid inputs; coin outcomes; compass boundaries; all 216 basic period/bearing chart permutations; primary-text mountain/facing star fixtures and replacement fixtures; eight directional relations; Li Chun choice; original Meihua time fixture; JianChu; manual strokes and Kumazaki's original diagram. A mobile browser smoke at 390px verified all six tool calculations, result rendering without page overflow, stale-save blocking, and the original Meihua time example. TypeScript compilation passed after the expanded UI was integrated.
