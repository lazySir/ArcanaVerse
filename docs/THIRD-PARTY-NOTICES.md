# 第三方软件与文本声明

核对日期：2026年12月3日。本文件记录实际安装包、锁定版本、包内许可证及复制的古典文本来源；没有为ArcanaVerse的原创代码、编辑文字或整体项目设定许可证。`package.json`中的`private: true`用于防止误发布npm包，也不等于一份项目许可证。

1.2界面与决策支持资料于2026年12月12日增补，见下节；此前文本采集、软件版本与许可核对日期保持原记录，不表示本轮重新读取了全部旧资料。

## 2.0 城市参考点

`src/data/birthplaces.ts` 收录 56 个城市参考点，坐标数据源为 [Natural Earth · 1:10m Populated Places v5.1.2](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/)，按项目数据说明标记为公有领域。区域分组、中文名称和默认时区由本项目整理。参考点只供初填，可手动校正。使用范围见 [个人空间与数据说明](PERSONAL-SPACE.md)。

## 1.2界面与决策记录设计参考

- **OHRI Decision Guides：**实际阅读[Ottawa Hospital Research Institute的官方说明页](https://decisionaid.ohri.ca/decguide.html)，仅参考其关于明确问题、澄清已知信息与个人偏好、规划下一步的通用思路。官方对原表单的许可要求包括来源署名、非商业使用、不修改表单等限制；此处链接不授予本项目复制、翻译或改编原表单的权利。ArcanaVerse没有打包、复制、翻译或改编其PDF、量表、表单结构或原文；决策手记字段、提示和界面为独立设计，不沿用原表单作为可评分测量工具，不声称临床验证、机构背书或已经验证决策效果。
- **WCAG 2.2：**实际阅读[W3C正式规范](https://www.w3.org/TR/WCAG22/)，用于界面审查、实现与测试方向。项目保留来源链接，不将整份规范复制进应用，也不把参考规范称为完整符合性认证。
- **Vercel Web Interface Guidelines：**实际阅读[项目原始规则文件](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md)，参考表单、焦点、导航、触控及响应式检查项。未把该规则文件复制、改编为产品内容或打包分发；该项目不是本应用运行依赖，也未因此取得对整个ArcanaVerse项目的授权或认证。

上述范围是参考公开设计思想与可访问性规则，未新增受保护表单、图像、字体或报告的分发。来源登记与适用范围见[SOURCES.md](SOURCES.md)，实现及验证记录见[ITERATION-1.2.md](ITERATION-1.2.md)与[VERIFICATION-1.2.md](VERIFICATION-1.2.md)。

## 古典文本与编辑来源

`src/data/zhouyi.ts`收录64卦卦辞、384条爻辞及用九/用六。古代中文原文来自维基文库[《周易》](https://zh.wikisource.org/wiki/周易)，采集日期为2026年12月3日；没有复制现代译文或注释。各条`source`与`revision`保留具体页面和历史修订号，例如乾卦修订2404991。固定历史版本可用`https://zh.wikisource.org/w/index.php?oldid=<revision>`读取；相应页面历史列出维基文库贡献者。

本地处理移除了维基标记，将古文按卦、卦辞、六爻和特殊用辞组织为结构化数据，并在异读模板中保留正文读法。古代作品本身属于公有领域；维基文库的现代贡献另受该站[版权说明](https://zh.wikisource.org/wiki/Wikisource:版權信息)和页面所列许可约束。核对时该站贡献声明为CC BY-SA 4.0及GFDL，页脚列出[Creative Commons署名—相同方式共享4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.zh)。保留贡献者页面、修订号和修改说明用于来源追溯；这里不将可能受保护的现代编辑贡献改称为本项目原创或另行授权。各文本的具体声明以对应源页面及历史版本为准。

知识库条目和塔罗、符文、数秘、卡巴拉、矿物观察提示为本项目编写的概述或提示。参考文献链接不表示复制其全部内容或获得机构背书。没有随项目分发现代商业塔罗牌画、现代经典译本PDF、馆藏图片、Swiss Ephemeris引擎或外部字体文件。页面使用本地系统字体、原创CSS/SVG装饰及下列Lucide图标。

知识目录新增的《奇门遁甲统宗》与《神相全编》扫描本仅链接到来源；前者概述核对过的术语，后者只使用书目与目录题名信息，没有将扫描PDF或馆藏图像打包进项目。《遁甲演义》的奇门例盘及排布规则以来源链接、规则概述和复算数值说明，不复制平台的现代译文、注释或扫描影像。Cheiro手相术语经国会图书馆提供的1898年扫描镜像OCR核对，项目也未分发该书影像或整本文字。这些新增古籍入口与上文已明确声明的《周易》原文数据使用范围不同；具体核验层次见[SOURCES.md](SOURCES.md)和[QIMEN-ENGINE.md](QIMEN-ENGINE.md)。

姓名数秘的方法与公开算例参考[Numerology.com的Expression / Destiny说明](https://www.numerology.com/articles/your-numerology-chart/expression-number/)，字母表及分姓名归数方法参考[Hans Decoz的Expression说明](https://www.worldnumerology.com/numerology-expression/)。项目独立实现全名合计法，展示Nicholas Evan Smith的75 → 12 → 3数值复算；不复制两站的人格描述、付费报告、图片或页面设计。两个来源的归数顺序不同，实际实现及项目自定字符政策见[WESTERN-ENGINE.md](WESTERN-ENGINE.md)。

## 仅用于规则研究的外部代码

以下项目用于奇门排布规则的阅读与交叉核对，不是安装依赖。未复制、翻译或打包其运行代码；此处列出固定版本与原许可，供读者追溯研究依据，不将这些许可写成本项目整体的许可证。

| 参考项目                                                                                                    | 固定提交                                   | 原许可与使用范围                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [deminzhang/qimen-go](https://github.com/deminzhang/qimen-go/tree/4d3f58fa0f401b5b3a337f119138e99e90685dda) | `4d3f58fa0f401b5b3a337f119138e99e90685dda` | [MIT，Copyright 2024 deminzhang](https://github.com/deminzhang/qimen-go/blob/4d3f58fa0f401b5b3a337f119138e99e90685dda/LICENSE)；核对拆补定局、局表、值使飞宫与星门转盘规则。 |
| [Taogram/taobi](https://github.com/Taogram/taobi/tree/0be843be2190b5525d4591f843062a40dfc8b37b)             | `0be843be2190b5525d4591f843062a40dfc8b37b` | [MPL-2.0](https://github.com/Taogram/taobi/blob/0be843be2190b5525d4591f843062a40dfc8b37b/LICENSE)；核对拆补三元、中宫寄法和星干同转等规则差异。                              |

具体研究文件、所选方法及未采用分支见[QIMEN-ENGINE.md](QIMEN-ENGINE.md)。

## 独立天文验证数据

`src/data/fixtures/jpl-horizons.json`保存2026年12月3日从[NASA/JPL Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html)获取的数值、请求信息和原始响应，保留原服务名称、生成时间、返回版本及出处说明。样本覆盖两个UTC时刻的十天体，共20项黄经数值；未将它们标记为本项目生成的数据，也未将Astronomy Engine的MIT许可套用于JPL响应。该文件只由开发测试读取，不进入浏览器生产模块依赖，网页计算不调用JPL服务，生产分发包不包含此测试样本。23项检查的坐标、时标、预设一角分阈值和样本局限见[WESTERN-ENGINE.md](WESTERN-ENGINE.md)。引用与核对不表示NASA或JPL对本项目背书。

## 软件清单

以下表格由核对时的`package.json`、`package-lock.json`及已安装包的`package.json`生成。具体第三方许可原文保留在安装包中；运行时依赖原文另汇集在本文件末尾。构建/测试工具的许可证路径按`node_modules/<包名>/`给出，其附带的第三方声明也应随相关工具分发保留。

### Runtime dependencies

| Package            | Installed version | License | Local license path                                    |
| ------------------ | ----------------- | ------- | ----------------------------------------------------- |
| `astronomy-engine` | 2.1.19            | MIT     | `node_modules/astronomy-engine/astronomy.js (header)` |
| `iztro`            | 2.6.5             | MIT     | `node_modules/iztro/LICENSE`                          |
| `lucide-react`     | 0.468.0           | ISC     | `node_modules/lucide-react/LICENSE`                   |
| `lunar-typescript` | 1.8.7             | MIT     | `node_modules/lunar-typescript/LICENSE`               |
| `react`            | 19.3.1            | MIT     | `node_modules/react/LICENSE`                          |
| `react-dom`        | 19.3.1            | MIT     | `node_modules/react-dom/LICENSE`                      |
| `dayjs`            | 1.11.23           | MIT     | `node_modules/dayjs/LICENSE`                          |
| `i18next`          | 26.3.4            | MIT     | `node_modules/i18next/LICENSE`                        |
| `lunar-lite`       | 0.2.9             | MIT     | `node_modules/lunar-lite/LICENSE`                     |
| `scheduler`        | 0.28.0            | MIT     | `node_modules/scheduler/LICENSE`                      |

### Development and validation tools

| Package                | Installed version | License    | Local license path                          |
| ---------------------- | ----------------- | ---------- | ------------------------------------------- |
| `@playwright/test`     | 1.65.2            | Apache-2.0 | `node_modules/@playwright/test/LICENSE`     |
| `@types/react`         | 19.3.3            | MIT        | `node_modules/@types/react/LICENSE`         |
| `@types/react-dom`     | 19.3.0            | MIT        | `node_modules/@types/react-dom/LICENSE`     |
| `@vitejs/plugin-react` | 5.2.0             | MIT        | `node_modules/@vitejs/plugin-react/LICENSE` |
| `prettier`             | 3.10.1            | MIT        | `node_modules/prettier/LICENSE`             |
| `typescript`           | 5.9.3             | Apache-2.0 | `node_modules/typescript/LICENSE.txt`       |
| `vite`                 | 7.3.8             | MIT        | `node_modules/vite/LICENSE.md`              |
| `vitest`               | 4.1.12            | MIT        | `node_modules/vitest/LICENSE.md`            |

完整传递依赖版本见package-lock.json；上表运行依赖包括生产关系中的dayjs、i18next、lunar-lite和scheduler。开发工具可能包含其他许可证的传递组件，保留各安装包附带的LICENSE、NOTICE或ThirdPartyNoticeText文件。开发工具清单不表示它们均被嵌入浏览器产物。

## 浏览器运行依赖的许可证原文

以下许可只描述对应第三方组件。相同许可的重复原文是为了保留各包自己的版权署名。Astronomy Engine未单独提供LICENSE文件，原文取自其JavaScript源文件头的`@preserve`块。

### astronomy-engine 2.1.19

```text
MIT License

Copyright (c) 2019-2023 Don Cross <cosinekitty@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### iztro 2.6.5

```text
MIT License

Copyright (c) 2023 All Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### lucide-react 0.468.0

```text
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

### lunar-typescript 1.8.7

```text
MIT License

Copyright (c) 2020 6tail

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### react 19.3.1

```text
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### react-dom 19.3.1

```text
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### dayjs 1.11.23

```text
MIT License

Copyright (c) 2018-present, iamkun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### i18next 26.3.4

```text
The MIT License (MIT)

Copyright (c) 2011-present i18next

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### lunar-lite 0.2.9

```text
MIT License

Copyright (c) 2023 Sylar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### scheduler 0.28.0

```text
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
