# ArcanaVerse 实施记录

目标：中文、响应式、纯前端；43 项领域均有知识与核心依据；历法、八字、紫微、易经六爻梅花、方位风水与西方工具使用独立计算层；用户不参与设计审批问答。

技术：React + TypeScript + Vite，lunar-typescript 1.8.7，iztro 2.6.5，Astronomy Engine 2.1.19，Vitest，Playwright。

## 实现进度

- [x] 从空目录建立 Git 仓库、分支与远程关联。
- [x] `src/data/knowledge.ts`：43 项中文条目、分类、核心概念、来源与适用范围。
- [x] `src/data/zhouyi.ts`：64 卦／384 爻原文、用九用六、源页与修订号。
- [x] `src/engine/chinese.ts`：双向历法、四柱、十神、藏干、关系、纳音、运限、教学分析；紫微安星、自定义四化与宫干飞化。
- [x] `src/engine/time.ts`：IANA 时间、夏令时歧义、太阳时、JD、太阳黄经与岁差坐标转换。
- [x] `src/engine/divination.ts`、`fengshui.ts`：易经、纳甲、梅花、罗盘、玄空、八宅、历书与姓名五格。
- [x] `src/engine/western.ts`、`western-advanced.ts`：十天体、相位、ASC／MC、宫位、对盘、恒星黄道、Dasha、随机与归数。
- [x] `src/engine/foundations.ts`：五行、干支、八卦、纳音、地支与五运六气术语索引。
- [x] 页面：23 工具、可检索知识、分类、书签、本地记录、中文快照、导出／删除、来源页。
- [x] 响应式侧栏／底栏、表单校验、修改后旧结果失效、键盘跳过导航。
- [x] 独立西方数学审查：修正精确月宿／宫头边界的浮点误差。
- [x] 独立应用审查：发现存储失败仍显示已保存，以及个别快照缺来源，加入对应修复与回归验收。
- [x] 运行部署说明、逐项需求覆盖表、第三方声明和自动验证配置。
- [x] 完成最终全量测试、生产构建、浏览器验收、截图与交付记录，见 `VERIFICATION.md`。

## 交付约定

完整范围映射以 `REQUIREMENTS.md` 为准，最终执行证据写入 `VERIFICATION.md`。知识导读与专业自动起局分开计数；未核验的流派不伪装成已认证的算法。算法实现不是其预测解释的实证证明。

仓库现有工作保存在 `feat/arcana-platform` 分支。持续集成只检查，发布流程由 README 说明，不会在本次本地开发中自动公开网站。
