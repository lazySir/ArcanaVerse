# ArcanaVerse 内容来源与适用边界

原有领域内容核对日期：**2026年12月3日**；1.2界面与决策支持资料增补日期：**2026年12月12日**。知识目录位于 `src/data/knowledge.ts`，包含43项：东方传统20项、星象与象征传统12项、基础知识11项；现共55条目录来源。此次增补不表示重新逐项核验了全部旧来源。`sourceIds` 关联具体来源，`status: reference` 表示文献导读，不能仅因已有介绍就视为实现了该门类算法。`status: calculator` 只表示可跳转至对应工具，也包括卡巴拉、矿物和基础图谱等学习页；具体功能及精度仍须由工具页面说明。工具专用的补充阅读见下文及各引擎文档，不把所有外部链接都重复计为目录来源。

## 1.2界面与决策支持依据

下列官方说明页及项目原始规则文件于2026年12月12日直接取得并阅读。网页检索工具未返回可用正文，因此使用官方页面和原始文件的直接HTTP响应；空检索不计为来源。此次资料用于工具选择、结果阅读、键盘与手机交互、决策记录流程，不新增术数算法或预测效验主张。

| 目录ID                     | 实际阅读的一手资料                                                                                                                      | 采用范围与限制                                                                                                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ohri-decision-guide`      | [Ottawa Hospital Research Institute：Decision Guides](https://decisionaid.ohri.ca/decguide.html)                                        | 澄清需要决定的问题、已知信息、个人重视事项和下一步的通用思路。手记由本项目独立设计，不复制、翻译或改编其表单，不宣称经过决策效果验证或属于临床决策辅助工具。原表单的使用与修改限制见第三方声明。 |
| `wcag22`                   | [W3C：Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)                                                          | 用于审查键盘操作、焦点、标签、状态提示、触控目标和窄屏重排。实现了针对本轮流程的改进与测试，不声称通过完整WCAG符合性认证。                                                                       |
| 工具专用补充，未另计目录ID | [Vercel Labs：Web Interface Guidelines原始规则](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) | 用于界面审查中可访问性、表单、导航及交互细节检查；只参考规则与链接，不打包原文件，不视为产品质量认证。                                                                                           |

工具指引由已实现的24个工具表单、结果与对应知识来源逐项整理，标明历法／天文计算、传统规则演算、象征练习及知识学习。筛选按功能与所需资料匹配，不赋予预测可信度分数。决策手记区分现实事实、未知信息和象征联想；关联探索只保存记录标识和标题，不将盘面内容自动推断为现实事实。具体目标和验收见[ITERATION-1.2.md](ITERATION-1.2.md)及[VERIFICATION-1.2.md](VERIFICATION-1.2.md)。

## 1.1新增实际阅读与独立验证

| 目录ID                  | 实际阅读的一手资料                                                                                                                               | 支持范围                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `qimen-yang-example`    | [《遁甲演义》冬至阳遁时奇起例](https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6hpf)                                                 | 阳二局丙午：天心离九、开门艮八，三奇落宫；原日期用超接，只作排布金标准。                      |
| `qimen-yin-example`     | [夏至阴遁时奇起例](https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6ucj)                                                             | 阴三局丙申：天英中五寄坤二、景门兑七；同时核对三奇。                                          |
| `qimen-deities`         | [天乙直符吉凶神说](https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x5sf7)                                                             | 八神全名与阳顺阴逆；原文螣蛇，界面作腾蛇。只取排盘规则。                                      |
| `qimen-go`              | [qimen-go 排盘源码](https://github.com/deminzhang/qimen-go/blob/4d3f58fa0f401b5b3a337f119138e99e90685dda/xuan/qimen.go)                          | 当前节气拆补、符头、值符值使、时家转盘；MIT，固定提交。                                       |
| `qimen-ju-table`        | [qimen-go 局表与符头](https://github.com/deminzhang/qimen-go/blob/4d3f58fa0f401b5b3a337f119138e99e90685dda/xuan/qimen_defs.go)                   | 完整24节气上中下元表；与古籍排布层分别溯源。                                                  |
| `taobi-qimen`           | [Taogram/taobi 源码](https://github.com/Taogram/taobi/blob/0be843be2190b5525d4591f843062a40dfc8b37b/src/pojo/taobi/TheArtOfBecomingInvisible.js) | 拆补三元、中宫寄法与天禽携干交叉核对；MPL-2.0。未复制或翻译实现。                             |
| `numerology-expression` | [Numerology.com Expression Number](https://www.numerology.com/articles/your-numerology-chart/expression-number/)                                 | A–Z循环1–9，全名合计再归数，11/22/33停止；公开示例75→12→3。支持当代方法定义，不支持预测效验。 |
| `numerology-decoz`      | [Hans Decoz 姓名分段方法](https://www.worldnumerology.com/numerology-expression/)                                                                | 同样字母表但先分别归数姓名各部分，保留方法差异；本版未实现此法。                              |
| `jpl-horizons`          | [NASA/JPL Horizons官方手册](https://ssd.jpl.nasa.gov/horizons/manual.html)与[API文档](https://ssd-api.jpl.nasa.gov/doc/horizons.html)            | 实际从官方API取两时刻×十天体；完整原响应、查询参数、坐标及时标随测试夹具保留。                |

新增资料均直接读取了正文或官方源码；识典页面只概述传统规则和少量数值实例，没有打包现代译注。网页搜索工具本轮未返回可用内容，改用直接HTTP请求取得上述资料；不将空检索结果列作证据。奇门细节、许可和全局表见[QIMEN-ENGINE.md](QIMEN-ENGINE.md)，姓名方法与星历坐标对照见[WESTERN-ENGINE.md](WESTERN-ENGINE.md)。这批新增核验提高了具体计算的可复核性，不改变下表其他条目原有的阅读层次。

## 如何理解“有来源”

- 经典原文用于说明某种术语、方法或争论确实见于某个文本，不证明其预测效验。知识目录正文为原创概述；易经工具另收录64卦卦辞、384爻辞及用九用六的古代原文，逐条保留来源与修订号，见第三方声明。
- 香港天文台用于历法、节气与时辰；Swiss Ephemeris官方文档用于天文计算概念。两者都不为命理或占星解释背书。
- 博物馆和图书馆用于实物、年代、材料与书目。馆藏书目不能代替所藏书的逐页核验。
- 古籍转录可能有异文、录入错误、现代编者按和后世增补。作品、作者、提要与转录者文字须分别辨认；涉及托名的条目保留“旧题”“传本题”等表述。
- 条目对流派与规则差异作显式说明，不把一种做法标成所有传统的唯一标准。不提供由面容或掌纹推断人格、能力、疾病、寿命的功能，不提供晶石疗法或出生干支诊疗。

## 历法与基础来源

| 来源 ID             | 原始机构或文本                                                                                                                   | 核对范围                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `hko-ganzhi`        | [香港天文台：天干和地支](https://www.hko.gov.hk/tc/gts/time/stemsandbranches.htm)                                                | 六十干支、十二时辰、干支配月与配时表；页面也区分民用与术数应用。                                                                        |
| `hko-terms`         | [香港天文台：二十四节气](https://www.hko.gov.hk/tc/gts/time/24solarterms.htm)                                                    | 太阳黄经每15度一节点；节与中气的交替、季节及地域条件。                                                                                  |
| `hko-calendar`      | [香港天文台：公历与农历对照表](https://www.hko.gov.hk/tc/gts/time/conversion.htm)                                                | 1901—2100年对照；保留官网关于远期临近午夜时刻的日期差异提示。                                                                           |
| `hko-year-boundary` | [香港天文台：今夕是何年？](https://www.hko.gov.hk/tc/education/astronomy-and-time/time-service/00506-what-year-is-it-today.html) | 正月初一农历年界与部分术数立春年界的区别。                                                                                              |
| `zhouyi`            | [中国哲学书电子化计划：《周易》](https://ctext.org/book-of-changes)                                                              | 传世经传、六十四卦、卦爻辞、《系辞》《说卦》等。不是所有后世易占法的算法说明。                                                          |
| `benyi`             | [《周易本义》四库全书本·图目](<https://zh.wikisource.org/wiki/周易本義_(四庫全書本)/圖目>)                                       | 河图洛书及伏羲、文王卦图的传世图学。图的传统题名不作为远古成图年代的证明。                                                              |
| `hongfan`           | [《尚书·洪范》](https://zh.wikisource.org/wiki/尚書/洪範)                                                                        | 五行名称与性质；不将全部后世生克规则归入此篇。                                                                                          |
| `suwen`             | [《黄帝内经·素问》第十九卷](https://zh.wikisource.org/wiki/黃帝內經/素問第十九卷)                                                | 天元纪、五运行、六微旨相关文本；仅用于医学思想史。                                                                                      |
| `lunar-engine`      | [6tail：lunar历法接口](https://6tail.cn/calendar/api.html)                                                                       | 实际使用lunar-typescript 1.8.7，提供公农历、节气、干支、十神、纳音、起运及通书字段；边界与适配规则见CHINESE-ENGINE与DIVINATION-ENGINE。 |
| `iztro-engine`      | [SylarLong：iztro](https://github.com/SylarLong/iztro)                                                                           | 实际使用2.6.5，十二宫、星曜、四化、运限；流派参数和闰月/晚子时规则随结果保存。                                                          |
| `astronomy-engine`  | [Don Cross：Astronomy Engine官方JavaScript文档](https://github.com/cosinekitty/astronomy/tree/master/source/js)                  | 实际使用2.1.19，日期黄道、地心向量、视恒星时和坐标旋转；不是对占星解释的验证。                                                          |
| `iana`              | [IANA Time Zone Database](https://www.iana.org/time-zones)                                                                       | 时间工具通过运行环境Intl/ICU解析历史时区及夏令时；数据库覆盖随浏览器环境变化，保留时区名及UTC。西方星盘页另采用显式UTC偏移。            |

## 东方传统原典与馆藏

| 来源 ID             | 原始文本或馆藏                                                                                                                                                                                                                  | 核对范围与版本限制                                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sanming`           | [万民英：《三命通会》](https://zh.wikisource.org/wiki/三命通會)                                                                                                                                                                 | 四柱、子平、干支及纳音。该入口注明缺卷十至十二；提要讨论后刻增入，不能宣称完整校勘全书。                                                                                                              |
| `ziwei-classic`     | [《紫微斗数全书》全览](https://zh.wikisource.org/wiki/紫微斗數全書/全覽)                                                                                                                                                        | 安身命、安星、十二宫、四化等传统章节；陈希夷题署与罗洪先序均按传本记录，不据此断言作者身份。                                                                                                          |
| `zengshan`          | [《增删卜易》](https://zh.wikisource.org/wiki/增刪卜易)                                                                                                                                                                         | 八宫、纳甲、六亲、世应、动变、用神；页面现代录入者自述不算古籍原文。                                                                                                                                  |
| `meihua-classic`    | [《梅花易数》卷一](https://zh.wikisource.org/wiki/梅花易數/卷一)                                                                                                                                                                | 卦数、除八、除六、互卦及年月日时等起例；邵雍归属保留传本题署。                                                                                                                                        |
| `dunjia`            | [程道生：《遁甲演义》](https://zh.wikisource.org/wiki/遁甲演義)                                                                                                                                                                 | 正文的九宫、八门九星逐时移宫诀、值符值使与诸神名称；正文转录与页面现代简介区分。不能由此合并转盘、飞盘、拆补、置闰规则。                                                                              |
| `qimen-tongzong`    | [《奇门遁甲统宗》](https://zh.wikisource.org/wiki/奇門遁甲統宗)                                                                                                                                                                 | 核对前言、源流、凡例及卷二目录：八门、九星、八神与类神章节，源流列九星简称，凡例并存异说；本次未逐项校勘全书神盘名目和排列。不采用人物与事件断语。                                                    |
| `liuren-classic`    | [《六壬大全》](https://zh.wikisource.org/wiki/六壬大全)                                                                                                                                                                         | 四课三传、神将及文献争论；提要称作者未详、明刊本题郭载騋校。                                                                                                                                          |
| `taiyi-classic`     | [王希明：《太乙金镜式经》四库全书本](<https://zh.wikisource.org/wiki/太乙金鏡式經_(四庫全書本)>)                                                                                                                                | [卷一正文](<https://zh.wikisource.org/wiki/太乙金鏡式經_(四庫全書本)/卷01>)核对上元积年、岁计、顺行八宫不游中五，并记乾西北一宫、巽东南九宫；不能将此编号当作洛书方位。提要另说明后世增入并批评推验。 |
| `zuozhuan-names`    | [《春秋左氏传》桓公篇](https://zh.wikisource.org/wiki/春秋左氏傳/桓公)                                                                                                                                                          | 桓公六年申繻论命名与避讳；不支持现代五格笔画吉凶。                                                                                                                                                    |
| `xunzi`             | [《荀子·非相篇》](https://zh.wikisource.org/wiki/荀子/非相篇)                                                                                                                                                                   | 传统内部对以形貌断德性、吉凶的批评；本库不提供照片推断。                                                                                                                                              |
| `shenxiang-scan`    | [《神相全编》文明书局扫描本的书目与目录](https://commons.wikimedia.org/wiki/File:NLC416-13jh001662-59167_神相全編.pdf)                                                                                                          | 仅核对文件元数据中的“十二宫五官之图”“十二宫诀”“五官说”等题名，未逐页校勘正文；传本陈抟题署不据此认定。目录证据用于术语史，不用于面部推断。                                                            |
| `zangshu`           | [《葬书》](https://zh.wikisource.org/wiki/葬書)                                                                                                                                                                                 | 葬地、形势与气的传统讨论；提要质疑旧题郭璞归属并涉及删编。                                                                                                                                            |
| `zhaijing`          | [《宅经》四库全书本](<https://zh.wikisource.org/wiki/宅經_(四庫全書本)>)                                                                                                                                                        | 相宅、方位与阴阳分类；提要认为黄帝题名为依托，书中阴阳宅分类与今日习惯不同。                                                                                                                          |
| `dili`              | [蒋平阶（大鸿）：《地理辨正》](https://zh.wikisource.org/wiki/地理辨正)                                                                                                                                                         | 理气文献、经典注释与流派争论背景；不是全部玄空或三合技术的统一标准。                                                                                                                                  |
| `bazhai-record`     | [国家图书馆中文古籍联合目录：《八宅明镜》](https://rbook.ncl.edu.tw/NCLSearch/Search/SearchDetail?HasImage=&SourceID=1&item=b4236a1b041547a6815489aaeaddeaf7fDUzNDUzMQ2.sfvXhL_xh3pvdrBwkYvisusfXhxj1TwE53BGiII3zz4_&page=5411) | 可核对二卷、清光绪三年刻本书目。仅馆藏记录，未据此核验游年、命卦或宅卦算法。                                                                                                                          |
| `xieji`             | [《钦定协纪辨方书》四库全书本](<https://zh.wikisource.org/wiki/欽定協紀辨方書_(四庫全書本)>)                                                                                                                                    | 择日用事、起例与规则辨析；不同通书结果不能无来源合并成分数。                                                                                                                                          |
| `shen-xuankong`     | [《沈氏玄空学》卷一](https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533)与[卷五](https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199537)                                                                      | 卷一论下卦、罗经与起星，卷五列替星；核对三元同元阴阳顺逆和原书二运乾山巽向实例。页面为传世文本转录，不称为已校勘全本影印。                                                                            |
| `dayounian`         | [《玉匣记》大游年歌](https://zh.wikisource.org/wiki/玉匣記#民俗吉凶日篇_大遊年歌)                                                                                                                                               | 八卦大游年次序；工具分别以个人命卦或坐山宅卦为伏位，明确起法，不混称门起法。关系名是传统术语。                                                                                                        |
| `kumazaki`          | [熊崎健翁《最新姓名学：開運の礎》，1939，NDL影像68](https://dl.ndl.go.jp/pid/1107089/1/68)与[影像70](https://dl.ndl.go.jp/pid/1107089/1/70)                                                                                     | 印刷页116—117五格剖象、120—121单姓单名虚数规则；用原敬10/13画实例核对。影像75说明取末位；影像169版权页为昭和十四年七月十九日发行。只支持历史公式，不支持吉凶评分。                                    |
| `kumazaki-elements` | [熊崎健翁《熊崎式姓名学大奥義・人之巻》，五聖閣，1931，NDL影像40](https://dl.ndl.go.jp/pid/1104872/1/40)与[影像41](https://dl.ndl.go.jp/pid/1104872/1/41)                                                                       | 印刷页71—72「數に五行あり」明确1/2木、3/4火、5/6土、7/8金、9/10水；这是三才配数的历史方法依据，不是效验依据。                                                                                         |

## 星象、纸牌与象征传统

目录将以下内容放在同一浏览分类，不表示印度占星或犹太卡巴拉起源于西方。其各自文化与宗教语境在条目中说明。

| 来源 ID         | 一手文本或机构                                                                                                                      | 核对范围与限制                                                                                                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tetrabiblos`   | [Ptolemy's Tetrabiblos，J. M. Ashmand译](https://www.gutenberg.org/ebooks/70850)                                                    | 古典西方占星原著英译；不将现代外行星和心理解释全部归为托勒密。                                                                                                                                                          |
| `swisseph`      | [Astrodienst：Swiss Ephemeris官方技术文档](https://www.astro.com/swisseph/swisseph.htm)                                             | 星历、时间尺度、宫制、热带与恒星黄道及岁差基准。引用文档不代表本应用已实际采用或正确实现该软件。                                                                                                                        |
| `chart-types`   | [Astrodienst：Chart types](https://www.astro.com/faq/fq_fh_owtype_e.htm)                                                            | 比较盘、组合盘中点法与参考地点法；组合盘和Davison盘需分别说明。                                                                                                                                                         |
| `brihat`        | [Varāhamihira：The Brihat Jataka，N. Chidambaram Aiyar译](https://archive.org/details/brihatjataka00varaiala)                       | 1905年历史英译影像；印度本命、行星、分盘等概念，不代表全部Jyotisha传统。                                                                                                                                                |
| `tarot-history` | [Victoria and Albert Museum：A history of tarot cards](https://www.vam.ac.uk/articles/tarot-cards)                                  | 纸牌史、后来占卜用途、Rider–Waite–Smith图像传统；不采用未经证实的古埃及起源故事。                                                                                                                                       |
| `waite`         | [A. E. Waite：The Pictorial Key to the Tarot](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot)                        | 原著说明及Pamela Colman Smith绘图署名；与马赛、托特等不同传统区分。应用不复制现代商业牌图。                                                                                                                             |
| `numbers`       | [Sepharial：Cosmic Symbolism，1912](https://www.gutenberg.org/ebooks/70749)                                                         | 近代数字象征思想的一手材料。当前生命路径数计算属于明确披露的现代约定，不宣称此书包含所有当代主数规则。                                                                                                                  |
| `yetzirah`      | [Sefaria：Sefer Yetzirah](https://www.sefaria.org/Sefer_Yetzirah)                                                                   | 《创造之书》原文入口、字母与sefirot；作者年代不定，早期文本与后世生命之树图式、赫尔墨斯对应不能混用。                                                                                                                   |
| `dice-guide`    | [Sara McCormick Soul Guide：Astrology Dice](https://www.saramccormick.com/pages/astrology-dice)                                     | 发行者对自己三枚十二面骰产品的说明；商业第一方说明仅支持此产品玩法，不支持古代起源或预测效验。                                                                                                                          |
| `runes-history` | [丹麦维京船博物馆：Runes — Viking Age alphabet](https://www.vikingeskibsmuseet.dk/en/professions/education/viking-age-people/runes) | 符文字母、碑铭及不同弗萨克系统；未以此为现代抽签义项提供历史认证。                                                                                                                                                      |
| `palmistry`     | [美国国会图书馆：Cheiro's Language of the Hand](https://www.loc.gov/item/00003979/)                                                 | 经[国会图书馆提供的1898年扫描镜像](https://archive.org/details/cheiroslanguageo00chei_1)正文OCR核对印刷页25的手与手指形状、掌纹分类，以及页63的掌丘章节。描述的是该书的术语组织，不代表中国手相传承，更非个人判断证据。 |
| `quartz`        | [Smithsonian：Quartz Crystals](https://www.si.edu/object/quartz-crystals%3Anmnheducation_10019240)                                  | 石英标本、材质和馆藏；不支持晶石疗效、招财或人体能量主张。                                                                                                                                                              |

## 已知资料缺口与实现界限

1. **玄空、三合、八宅：**已实现沈氏下卦与替卦的运/山/向三盘、24山、命卦和八方游年关系；采用上表具体章节与实例，不宣称校勘全部影印版本。三合、水法、实地形势及各派兼向规则仍属于导读范围。见[DIVINATION-ENGINE.md](DIVINATION-ENGINE.md)。
2. **奇门、大六壬、太乙、梅花、六爻：**奇门1.1新增拆补与手动时家转盘，原典排布层和现代定局层分别溯源，见[QIMEN-ENGINE.md](QIMEN-ENGINE.md)；大六壬、太乙仍为文献导读。梅花已有报数法及农历年月日时法，六爻已有八宫、纳甲、六亲、六神、世应与旬空结构。工具不自动选用神、判旺衰或给事件结论，见[DIVINATION-ENGINE.md](DIVINATION-ENGINE.md)。
3. **姓名：**《左传》支持命名文化；五格公式另以熊崎1939年原著影像核对。该书影像78—79（印刷页137—139）可核对天、人、地三格关系；影像75说明取末位的数字关系。完整五行配数另见1931年《熊崎式姓名学大奥義・人之巻》影像40—41（印刷页71—72），末位0对应其数10。不能将五行配数误称为五格公式页116—121的直接内容。工具接受使用者核实的笔画数，不猜测汉字笔画、不使用81数吉凶分表。
4. **面相、手相：**面相五官、十二宫的证据限《神相全编》目录题名；手相掌型、掌纹、掌丘则经Cheiro原书OCR核对，二者核验层次不同。只作历史与批评性阅读，没有上传人脸、手掌并推断个人特征或命运的设计。
5. **数秘与占星骰子：**区分一手现代实践说明与古典渊源。现代玩法应在工具中写明算法或随机方法，不创造未经查证的古代传承。
6. **卡巴拉：**此处只是读书入口，不宣称代表犹太宗教实践或涵盖所有注释传统。
7. **天文与历法：**来源机构可提供可核验数据，但引用来源不能替代结果校验。西方工具实现十天体地心日期黄道、主要相位、ASC/MC、整宫/等宫及落宫、比较盘与短弧组合盘。Lahiri采用注明1956 TT历元的近似变换，也可手动输入；Vimshottari采用月宿角度比例及365.25/360日年长。高纬度宫位、其他宫制、分运/分盘等限制见[WESTERN-ENGINE.md](WESTERN-ENGINE.md)。东方历法、四柱、紫微与时间规则见[CHINESE-ENGINE.md](CHINESE-ENGINE.md)。

## 工具专用的补充资料

- **周易全文：**[维基文库《周易》](https://zh.wikisource.org/wiki/周易)；本地`src/data/zhouyi.ts`逐卦记录源页面与`revision`。只取古代卦爻辞，不含现代翻译或评论。文本处理与授权记录见[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
- **独立天文锚点：**[香港天文台《2024年历》](https://www.weather.gov.hk/en/gts/astron2024/files/HKO_almanac_2024.pdf)春分时刻；[NOAA太阳计算说明](https://gml.noaa.gov/grad/solcalc/calcdetails.html)用于时间校正的计算背景。
- **吠陀大运：**[《Brihat Parashara Hora Shastra》第46章译本](https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf)提供主星顺序、年数及余额比例思想。这里只链接阅读并概述规则，未复制现代译文；所实现的角度比例与译文实际月宿时间比例有明示差异。
- **恒星黄道历元：**[Swiss Ephemeris官方技术文档](https://www.astro.com/swisseph/swisseph.htm)及[参考历元表](https://github.com/aloistr/swisseph/blob/master/sweph.h)；只参照数值定义，本项目没有安装或分发Swiss Ephemeris引擎。
- **卡巴拉与矿物补充：**[《修订佐哈尔》17a](https://www.sefaria.org/Tikkunei_Zohar.17a)、[滑铁卢大学方解石资料](https://uwaterloo.ca/earth-sciences-museum/resources/detailed-rocks-and-minerals-articles/calcite-limestone-and-marble)、[新墨西哥州立大学Zuhl萤石馆藏](https://digitalcommons.nmsu.edu/zuhlcollection/1546/)用于概念和自然史观察，无宗教仪轨模拟或疗效主张。

## 链接与数据核验记录

1.5 补充核对（2026-12-12）：实际读取 TimePassages Mobile 官方功能页和 Astro Gold 官方备份帮助正文，均返回 HTTP 200。它们分别支持记录搜索与文件恢复的产品功能对照，详见 [MARKET-RESEARCH-1.5.md](MARKET-RESEARCH-1.5.md)。Labyrinthos 本次正文读取受阻，未据此增加新结论。以上来源不用于计算或解释规则，不改变知识目录的 55 项计数。

1.6 补充核对（2026-12-12）：实际读取 Sanctuary 官方产品页，确认每日星座、问题场景与咨询分类入口；The Pattern 读取受限，Co–Star 可读正文不足以证明细节，不据此增加功能断言。本轮结论优先的改进主要依据用户明确反馈，批语与宜忌为项目原创编辑。详见 [MARKET-RESEARCH-1.6.md](MARKET-RESEARCH-1.6.md)，不改变计算来源与目录计数。

1.3补充核对（2026-12-12）：规则化解释使用逐卦`zhouyi.ts`来源与修订号、《三命通会》术语、[lunar十神映射](https://6tail.cn/calendar/lunar.shishen.html)、iztro作者的[十二宫](https://docs.iztro.com/learn/palace)、[四化](https://docs.iztro.com/learn/mutagen)、[十四主星](https://docs.iztro.com/learn/major-star)，以及Waite Part III和Tetrabiblos相位章节。lunar与iztro上述正文均在本轮实际读取；产品用法与原典核对细目见[MARKET-RESEARCH-1.3.md](MARKET-RESEARCH-1.3.md)。新增解释内逐项携带来源、命中字段及版本；现代行动提示为项目原创，并不由文献引用证明个人预测有效。研究及解读专用引用不全部增设为知识目录条目，目录计数仍为55。

1.4补充核对（2026-12-12）：同类产品公开功能对照见[MARKET-RESEARCH-1.4.md](MARKET-RESEARCH-1.4.md)，包括The Pattern、CHANI、Astro.com、Co-Star及中文产品和Labyrinthos的官方公开介绍。此类来源仅证明厂商公开列出的产品入口，不用于证明象征解释或算法的预测效果。新加的结构化关注角度与每周回顾是ArcanaVerse自有编辑功能，不声称来自厂商规则或具有心理／决策效果验证。

- 使用网页搜索及原始页面阅读核对以上来源名称、内容范围和机构身份；逐项发起链接检查。部分机构对自动请求有限制：美国国会图书馆、Sefaria和Smithsonian返回403，Project Gutenberg间歇返回503；已通过网页搜索结果核实对应书目或馆藏存在。Astrodienst的Chart types入口有防机器人中间页；相应官方页面内容可由搜索索引核对。这些情况不应误写成“所有页面都可无障碍自动抓取”。
- 其余批量检查中的页面返回200；已检查标题，避免把不存在的维基条目或无关重定向视为来源。香港天文台“今夕是何年？”另以网页检索核对。
- 1.0目录最终为43条知识、44条来源；1.1增加9条至53条；1.2新增OHRI与WCAG两条，共55条。分类数量仍为20/12/11，交互工具仍为24个，决策手记是独立记录流程，不计为新的术数工具。来源ID唯一且全部条目引用可解析，由本地测试检查。
- 知识目录当前关联23个工具标识：`bazi`、`ziwei`、`iching`、`liuyao`、`meihua`、`qimen`、`name`、`calendar`、`foundations`、`fengshui`、`date-selection`、`astrology`、`natal`、`transit`、`synastry`、`composite`、`vedic`、`tarot`、`numerology`、`dice`、`runes`、`kabbalah`、`crystals`。工具入口共24个，另有独立时间工具；知识关联数与工具总数分别记录。
- 本文件中的核对日期分别对应原内容工作与1.2增补范围，不表示所有页面于2026年12月12日重新读取，也不保证未来链接或第三方页面永久不变。
