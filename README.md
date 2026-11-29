# SiteScout

给第一次开小店的人做候选铺位压力测试。输入地址和业态，得到一个条件判断、保本单量、租金上限、最低启动资金，以及最该先核实的一件事。

所有初始参数均为参考假设；免费地图信息只作位置证据，不代表真实客流或盈利预测。

```bash
npm install
npm test
npm run skill:evaluate -- examples/evaluation-input.json
npm run dev
```

- `skills/sitescout`：可安装 Codex Skill 与确定性计算内核
- `docs/product-plan.md`：产品定位与三阶段形态
- `docs/milestones.md`：M1–M3 验收目标
