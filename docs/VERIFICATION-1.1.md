# ArcanaVerse 1.1.0 交付验收

验收日期：2026-12-12。资料采集与规则核对日期：2026-12-03，原始响应、规则版本与核对日期保留原值。工作目录为D:/桌面/work/ArcanaVerse，分支feat/arcana-platform；本轮在604eff7基础上迭代。以下检查针对最新生产构建，预览地址为http://127.0.0.1:4174/，依赖本机预览进程运行。

## 新增功能和对应依据

| 要求                 | 实现和可检查证据                                                    | 核验范围                                                                                                                |
| -------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 奇门可复核计算       | src/engine/qimen.ts、src/components/QimenTools.tsx、QIMEN-ENGINE.md | 时家转盘、拆补／手动阴阳遁与1–9局；符头三元、地盘、天盘干、九星八门八神、旬首、值符值使与步骤。                         |
| 奇门原典对照         | qimen.test.ts及页面两条一键复算                                     | 《遁甲演义》阳二局丙午、阴三局丙申的值符、值使和三奇落宫；不将超接历史日期作为拆补定局金标准。                          |
| 拆补来源和流派口径   | QIMEN_SOURCES、知识目录、QIMEN-ENGINE.md                            | 固定提交的qimen-go与taobi源码，分别注明MIT／MPL-2.0，只研究规则，无复制实现。明确东八区、子初／子正、中五寄坤、禽随芮。 |
| 姓名命运数字         | src/engine/numerology.ts与数秘页姓名模式                            | Numerology.com全名字母合计法，公开实例Nicholas Evan Smith为75→12→3；逐字母、分隔符、原始输入、规则与来源随记录保存。    |
| 姓名流派差异         | 姓名模式说明与WESTERN-ENGINE.md                                     | 与Hans Decoz姓名各部分先归数法分开；只接受A–Z和明确分隔符；保留11/22/33，关闭主数为项目比较选项。                       |
| 独立天文样例         | src/data/fixtures/jpl-horizons.json、astronomy-reference.test.ts    | NASA/JPL官方API两时刻×十天体，含完整原响应、URL、参数、UTC及地心日期黄道视坐标定义。                                    |
| 中文纯前端与移动适配 | hash路由、结果与本地记录、生产浏览器检查                            | 43领域、53条目录来源、24工具；无后端或运行时远端推算服务，桌面及手机可操作。                                            |

## 本次实际验证

环境为Windows、Node.js26.11.0、npm11.20.0；依赖版本以package-lock.json为准。浏览器为Playwright Chromium，手机为视窗与触控模拟。

| 检查           | 命令／证据                                | 实际结果                                                                                                                                    |
| -------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 全量单元与数据 | npm test                                  | 14文件203项通过，含新增奇门11、姓名27、JPL23及记录显示2项。                                                                                 |
| 奇门结构       | qimen.test.ts                             | 1080种局×时干支检查各层完整唯一、禽随芮；两条原例、寄中起点与落点、甲时遁干、交节秒级边界、23时两日界、手动覆盖及输入拒绝。                 |
| JPL独立参考    | astronomy-reference.test.ts               | 20个黄经对照及3项数据／太阳时间检查通过；容差依据库预先公布的1角分方向目标并按黄纬投影，未按结果放宽。样本最大黄经差11.467角秒。            |
| 类型与构建     | npm run build                             | TypeScript与Vite生产构建成功，22个输出文件；新增奇门页面单独分块。                                                                          |
| 桌面／手机操作 | ARCANA_TEST_URL指向4174，npm run test:e2e | 44项通过；1440×1050及390×844，覆盖24工具路由、原例、自动／手动局、姓名与主数、无效字符、旧结果清除、记录回看、导出和存储失败。              |
| 西方工具回归   | node scripts/western-advanced-smoke.mjs   | 26项通过；12工具×两视窗保存和来源，加宫位限制、无宫位退路、手动岁差和360日年。                                                              |
| 窄屏与键盘     | node scripts/layout-smoke.mjs             | 320／768px各28路由，共56项检查通过；无脚本错误及横向溢出。另生成18张结果／局部截图，新增局宫可聚焦并按Enter选中。                           |
| 视觉复核       | .local/screenshots/                       | 已查看1440px奇门、390及320px奇门九宫、390px姓名数秘截图；中文层级、局宫文本换行、焦点及底部导航可见。                                       |
| 前端与产物     | 全工具加载网络监听及生产assets检查        | 工具加载没有外部API、字体或跟踪请求。测试用JPL rawResponse、ObsEcLon及夹具文件未进入生产JS／CSS。第三方声明文本提及夹具路径，仅为授权说明。 |
| 静态文件       | 预览HTTP检查                              | 首页与THIRD-PARTY-NOTICES.txt均200；布局脚本另检查声明含MIT原文。                                                                           |
| 格式与差异     | npm run format:check、git diff --check    | 通过。                                                                                                                                      |
| 独立审查       | 引擎、集成及交付文档审查                  | 已修复记录把yang姓名翻成阳遁的问题，保留用户原始文本并限制枚举翻译字段；原型键也按自身属性检查。已纠正面相资料目录证据的表述。              |

本轮没有升级运行依赖；1.0的依赖审计结果保留在原验收文档，不将旧审计结果当作本日扫描。测试数量表示本仓库的检查范围，不表示全部历史日期或所有流派均已认证。原典两个实例是外部预期值；1080种组合属于结构不变量检查，不是1080份独立排盘金标准。星历20样本误差不能推广为1900–2100统一误差保证。

## 新版交付物

- 生产目录：dist/，可将内容上传HTTPS静态托管；相对资源路径和hash路由支持子目录。
- 静态压缩包：.local/ArcanaVerse-web-1.1.0.zip，共22文件、513782字节。
- 包SHA-256：01DDF30C75DB9CE8A22146315EF26493A24C328DE4EF19988BED7BA9EA5FF2BD。
- scripts/package-release.ps1生成版本化压缩包，并逐个核对压缩包与dist的文件名、数量及SHA-256；本次一致。清单在.local/release-package-1.1.0.json。
- 浏览器报告：playwright-report/index.html；操作报告test-results/western-smoke-report.json；布局报告.local/layout-report.json及.local/screenshots/。这些本地产物不提交Git。
- 规则与源文：[SOURCES.md](SOURCES.md)、[QIMEN-ENGINE.md](QIMEN-ENGINE.md)、[WESTERN-ENGINE.md](WESTERN-ENGINE.md)。原版记录[VERIFICATION.md](VERIFICATION.md)保留，避免以新版结果覆盖旧交付历史。

复核：先npm ci、npm run build，再启动npm run preview -- --port 4174 --strictPort；另一个PowerShell终端设置$env:ARCANA_TEST_URL='http://127.0.0.1:4174'后执行浏览器测试与两项smoke脚本。首次运行需安装Playwright Chromium。打包执行& ./scripts/package-release.ps1。

## 适用范围

奇门本版不含飞盘、置闰／超接日期定局、其他寄宫法、暗干或断事。姓名数秘未含Decoz分段法、其他字母体系或汉字自动转写；显示算法结果，不生成姓名／人格评分。传统规则的文献出处不能单独证明预测有效。大六壬、太乙及其他尚为导读的领域仍按REQUIREMENTS.md所列范围交付。

全站使用本地存储，无账号、云同步、导入恢复或Service Worker离线安装。此轮交付为本地版本与生产包，未推送远程或公开部署。手机测试不等于实体手机及Safari认证。
