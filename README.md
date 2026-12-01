# 肾伴 RenalMate

供透析患者和家属使用的中文 Web App。患者可以记录饮食、饮水、体征与透析，按个人目标核对美国营养品标签，并向本机代购服务询价。

## 在手机上体验

手机可直接打开 [肾伴体验版](https://october-1030.github.io/renalmate-trial/)，也可以将同一个链接发给朋友。体验版使用示例档案，个人记录保存于各自的浏览器中。商城支持标签对比、饮用记录和清单下载。本机版另提供向商家提交询价、查看报价的功能。

## 在 Windows 上使用

1. 双击 **启动肾伴.cmd**。程序会启动本机服务并打开首页。首次从源码构建需要 Node.js 24 和 npm。
2. 先浏览示例档案。要记自己的数据，点击 **个人档案 → 启用我的档案**。称呼、过敏原、透析日期和营养目标均可在这里管理。
3. 在 **饮食管理** 选择菜品，填写实际份量并记餐。**添加记录** 支持饮水、体重、血压和透析时长等项目。营养详情仅汇总已记录的数据。
4. 在 **代购商城** 对照不同商品的每份体积、蛋白质、钾、磷、钠、能量、碳水与过敏原。已经喝过的营养饮品可单独按毫升计入今日摄入。

## 试走一笔代购询价

1. 患者核对所选商品的口味和包装，加入询价清单并调整件数。填写收货地区有助于商家估算运费。
2. 点击 **提交询价**。服务接收商品编号、数量、收货地区和该次询价凭证。患者档案与健康记录保存在浏览器中。离线时可下载文本清单。
3. 商家在同一台电脑双击 **商家报价.cmd**，选择询价序号，填写币种、商品总额、运费、税费和说明。检查金额后确认发布。
4. 患者在 **我的询价 → 刷新报价** 查看报价明细。当前版本到报价为止。付款、履约和物流由双方另行安排。

## 启动与数据

```sh
npm ci
npm run build
npm start
```

默认地址为 [本机首页](http://127.0.0.1:5173)。修改界面源码后需重新构建。前端单独开发可运行 `npm run dev`，完整询价流程使用 `npm start`。

分享页发布于 GitHub Pages 的 `main` 分支 `docs/` 目录。运行 `npm run build:pages` 重新生成该目录，提交更新即可发布新版。本机版仍由 `npm run build` 生成到 `dist/`。

健康记录分为示例档案和个人档案，保存在当前浏览器的同一站点下。清理站点数据会清除健康记录、收藏和询价查看凭证。复诊前可从健康记录页导出 CSV。首次在线打开构建版并完成缓存后，食谱和本机记录可离线使用。

本机商家数据默认保存在 Windows 用户配置目录 `%LOCALAPPDATA%\RenalMate`。可用 `PORT` 更换本机服务端口，使用 `RENALMATE_DATA_DIR` 指定另一数据目录。商家报价工具在本机运行。公开体验页只提供静态前端，在线报价、跨设备账户、收款与物流尚未接入。

## 产品与营养资料

- 饮食记录、按份量计算、医护团队确认目标的设计参考 [KidneyDiet 教程](https://www.kidneydiet.com/video-tutorials/)、[myDaVita](https://davita.com/mydavita/) 和 [NIDDK 血液透析营养指南](https://www.niddk.nih.gov/health-information/kidney-disease/kidney-failure/hemodialysis/eating-nutrition)。
- 日常治疗记录参考 [Fresenius PatientHub](https://www.freseniuskidneycare.com/thriving-on-dialysis/patienthub)。六道食谱的营养与份量来自 DaVita，各详情页附原配方链接。餐盘图片为示意图。
- 商品标签分别来自 [Abbott Nepro](https://www.abbottnutrition.com/our-products/nepro-with-carbsteady)、[Medtrition ProSource NoCarb](https://www.medtrition.com/wp-content/uploads/2025/07/ProductGuide-ProSourceNocarb.pdf) 和 [Nestlé NOVASOURCE Renal](https://www.nestlemedicalhub.com/products/novasource-renal)。核对时请以实际口味和包装为准。
