# 肾伴 RenalMate

供透析患者和家属使用的中文 Web App。患者可以记录饮食、饮水、体征与透析，按个人目标核对美国营养品标签，并向本机代购服务询价。

## 在手机上体验

手机可直接打开 [肾伴体验版](https://october-1030.github.io/renalmate-trial/)，也可以将同一个链接发给朋友。体验版使用示例档案，个人记录保存于各自的浏览器中。商城支持标签对比、饮用记录和清单下载。本机版另提供向商家提交询价、查看报价的功能。

## 1.1.5 版包税直邮到家估算

[代购商城](https://october-1030.github.io/renalmate-trial/#shop) 按商家提供的 A 线报价估算美国寄往中国大陆的费用。按实际重量每磅 4.80 美元，每个包裹最低 1 磅，超过 1 磅保留小数，按包裹计算后四舍五入到美分。到家估价包含商品、国际运费、关税和到家派送。代购费由商家每单另报。

商品卡按单箱或单瓶展示，询价清单按一个包裹合计，额外包装只计一次。如需拆包，请分开试算。重量不全或输入无效时，先补充实称重量。其他收货地区另询。浓缩蛋白液暂按 A 线试算，寄送前需确认。

公开版的下载清单留有本单代购费和最终报价的填写位置。本机版可在商家报价时填写整单代购费，留空表示未填，填 0 表示免收。若运费已含关税，不要在税费栏重复计入。

## 1.1.4 版直邮重量估算

在[代购商城](https://october-1030.github.io/renalmate-trial/#shop)切换口味可核对整箱或单瓶重量。2026 年 12 月 14 日核对的重量、商品规格与来源在 `shipping-weights.js`。雅培三个货号使用历史经销商目录的原箱重量，当前官网链接用于核对箱规。部分商品只有经销商按箱列出的重量，不能保证涵盖全部运输包装。RenaPlex 暂待实称。

清单按每项数量合计重量，散件按原箱比例估算。未称重的商品不计入已知部分，页面会列出缺失项。可按询价单位填入实称磅数，整单新增包装只加一次。实称值保存在本机并写入下载的清单，调整数量后需重填额外包装重量。最终计费重以承运商核定为准。

## 1.1.3 版美国零售参考价

[代购商城](https://october-1030.github.io/renalmate-trial/#shop) 的 11 种规格按 2026 年 12 月 12 日核对的美国单次购买价展示。点开商品可查看所选口味的箱价、每箱数量、折合单价和零售商原页。美国零售价和包税直邮费分开列出。公开体验版只提供询价清单下载。

维生素按瓶计价。饮品和蛋白液默认按箱询价，原来清单里的单盒、单袋仍按原单位保留。散件小计按整箱价格成比例折算并四舍五入到美分，是否能拆售需向商家确认。价格、箱规、来源和核对日期集中在 `us-prices.js`。更新时请重新核对货号、容量、口味与计价单位，再运行 `node --test` 和两种构建。

## 1.1.2 版美国营养品商城

[打开代购商城](https://october-1030.github.io/renalmate-trial/#shop)。可按品牌或口味搜索 7 款产品的 11 种规格。切换口味会更新包装图、标签、询价项目和商品链接。维生素以每片标示量对比，饮品以每盒或每袋对比，只有饮品能记录饮用量。分享时仅复制公开的商品网址。

- [Mason Natural 黄盖 100 片](https://october-1030.github.io/renalmate-trial/#shop/mason-renal) 的实物图来自 [Mason Natural](https://masonnatural.com/cdn/shop/files/1860-100.jpg?v=1771192309)，成分表来自 [NIH 膳食补充剂标签库第 336424 号标签](https://api.ods.od.nih.gov/dsld/s3/pdf/336424.pdf)。其余两款分别为 [Dialyvite 800 普通片](https://www.dialyvite.com/dialyvite%20800.html) 和 [RenaPlex 基础款](https://nephrotech.com/product/renaplex/)。
- [Nepro 香草味](https://honestmed.com/products/nepro-with-carbsteady-therapeutic-nutritional-shake) 的图片按雅培货号 64803 核对。另有混合莓果、奶油山核桃两款。雀巢提供香草、草莓、咖啡摩卡三种口味。[Kate Farms Renal Support 1.8](https://katefarmsmedical.com/products/renal-support-1-8-vanilla/) 为美国版香草味植物蛋白配方。
- 购买前请核对实物包装。是否需要补充、能否与现用药物或其他补充剂同用，应结合个人情况和透析团队确认。参见[美国国家肾脏基金会的饮食指南](https://www.kidney.org/kidney-topics/hemodialysis-and-your-diet)。

## 1.1.1 版中式家常食谱

- [打开食谱库](https://october-1030.github.io/renalmate-trial/#food)，勾选 **只看中式** 即可查看新增的 27 道家常菜，含 4 道早餐、9 道主菜、9 道配菜和 5 道主食。可搜索食材或别名，如“西红柿”，也可以按每份钾、磷、钠、蛋白质或烹调时间排序。
- 打开一道菜后，按实际吃下的量记餐。例如白菜猪肉水饺每份 8 个，点 **4 个** 会计入半份。备菜时可切换 1 份或 2 份查看食材和做法。这项切换不会改动个人记餐份量。
- 本次液体量可按个人饮食计划单独填写。只填这道菜实际需要计入的液体总量，不会再乘份数。没有把握时留空，已另行记录的液体请勿重复计入。
- 食谱配图为示意。排序只比较各食谱所列一份的估算值，各菜份量不同。个人饮食选择和份量请与透析团队确认。

## 1.1 版使用说明

- 记真实数据时，选择 **记入我的档案**。旧版误记在示例里的数据，可从右上角档案菜单进入 **找回示例档案里的记录**，逐项确认后转入个人档案。只会列出在示例档案里自行添加的记录。
- 在 **个人档案** 按透析团队提供的数值填写干体重和每日液体限额。首页能快捷记饮水、汤粥，查看体重与血压趋势。未填的餐食液体量不计入累计值。
- 在个人档案设置每周排班，或在 **透析日历** 单独调整一天的安排。可将单次安排导出为日历文件，导入后若改期需同步更新手机日历。页面不会自行推送提醒。
- 透析记录会带入档案所选方式。腹透可分开记录手工换液和机透。症状、感受与恢复用时也可单独记录。**复诊报告** 支持最近 7 天或 14 天，导出图片或打印为一页。分享前请核对隐私信息。
- **长辈模式** 放大文字和常用按钮。朗读及语音记水取决于浏览器支持，语音识别可能使用浏览器提供的在线服务，确认数值后才会保存。

## 在 Windows 上使用

1. 双击 **启动肾伴.cmd**。程序会启动本机服务并打开首页。首次从源码构建需要 Node.js 24 和 npm。
2. 先浏览示例档案。要记自己的数据，点击 **个人档案 → 填写我的档案**。称呼、过敏原、透析日期和营养目标均可在这里管理。
3. 在 **饮食管理** 选择菜品，填写实际份量并记餐。**添加记录** 支持饮水、体重、血压和透析时长等项目。营养详情仅汇总已记录的数据。
4. 在 **代购商城** 对照不同商品的每份体积、蛋白质、钾、磷、钠、能量、碳水与过敏原。已经喝过的营养饮品可单独按毫升计入今日摄入。

## 试走一笔代购询价

1. 患者核对所选商品的口味和包装，加入询价清单并调整件数。填写收货地区有助于商家估算运费。
2. 点击 **提交询价**。服务接收商品编号、数量、收货地区和该次询价凭证。患者档案与健康记录保存在浏览器中。离线时可下载文本清单。
3. 商家在同一台电脑双击 **商家报价.cmd**，选择询价序号，填写币种、商品总额、运费、税费、本单代购费和说明。检查金额后确认发布。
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

- 腹透引流液外观与联系透析团队的提示参考美国国家肾脏基金会的 [腹膜透析手册第 18 页](https://www.kidney.org/sites/default/files/peritoneal_dialysis.pdf#page=18)。

- 饮食记录、按份量计算、医护团队确认目标的设计参考 [KidneyDiet 教程](https://www.kidneydiet.com/video-tutorials/)、[myDaVita](https://davita.com/mydavita/) 和 [NIDDK 血液透析营养指南](https://www.niddk.nih.gov/health-information/kidney-disease/kidney-failure/hemodialysis/eating-nutrition)。
- 日常治疗记录参考 [Fresenius PatientHub](https://www.freseniuskidneycare.com/thriving-on-dialysis/patienthub)。原有六道食谱的营养与份量来自 DaVita，各详情页附原配方链接。
- 27 道中式食谱按食材可食部克数和调料用量逐项估算，计入配方中的油和盐，再除以出品份数。数据源为 [美国农业部 FoodData Central，SR Legacy 2018](https://fdc.nal.usda.gov/download-datasets/) 和 [卫生福利部食品药物管理署食品营养成分资料集](https://data.gov.tw/dataset/8543)（冬瓜平均值 E62001）。食材标识见 `food-ingredients.js`。面条按无盐手擀面所用干面粉估算，米饭按无盐熟重估算。实际食材、调味和弃汤等操作会影响结果。
- 商品标签分别来自 [Abbott Nepro](https://www.abbottnutrition.com/our-products/nepro-with-carbsteady)、[Medtrition ProSource NoCarb](https://www.medtrition.com/wp-content/uploads/2025/07/ProductGuide-ProSourceNocarb.pdf) 和 [Nestlé NOVASOURCE Renal](https://www.nestlemedicalhub.com/products/novasource-renal)。核对时请以实际口味和包装为准。
