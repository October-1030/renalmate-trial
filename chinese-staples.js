export const staples = [
  {
    id: "cn-crepes",
    title: "葱花鸡蛋饼",
    category: "早餐",
    minutes: 15,
    portion: "中等薄饼 1 张，约用 1 个鸡蛋",
    yield: 2,
    items: { egg: 100, flour: 80, scallion: 12, oil: 6, salt: 0.6 },
    steps: [
      (servings) =>
        `面粉里分次加入 ${65 * servings} 毫升清水，调成细腻的面糊。打入鸡蛋，加盐和切碎的小葱搅匀。`,
      (servings) =>
        servings === 1
          ? "平底锅薄薄刷油，倒入全部面糊，转动锅底摊成 1 张中等薄饼。"
          : "面糊均分，平底锅薄薄刷油，每次倒入一半，转动锅底摊成圆饼，共做 2 张。",
      "每张都用中小火煎至表面凝固，再翻面煎到两面微黄、中心熟透。折起来趁热吃。",
    ],
    allergens: "鸡蛋、小麦",
    aliases: "早餐饼 葱油饼 蛋煎饼 鸡蛋煎饼 面食",
  },
  {
    id: "cn-custard",
    title: "鲜虾蒸蛋羹",
    category: "早餐",
    minutes: 20,
    portion: "小碗 1 碗，含约 1 个鸡蛋、虾仁 30 克",
    yield: 2,
    items: { egg: 100, shrimp: 60, scallion: 4, sesameOil: 2 },
    steps: [
      (servings) =>
        `鸡蛋打散，加入 ${70 * servings} 毫升温水搅匀。滤去浮沫，装入 ${servings} 个耐热小碗，每碗装同样深。`,
      "每碗盖上小碟，水开后上锅，中小火蒸约 8 分钟，至蛋液初步凝固。先切好葱花，另用刀板将去虾线的虾仁切段。",
      (servings) =>
        `将 ${30 * servings} 克虾仁铺在蛋羹上，每碗约 30 克。撒葱花，盖好再蒸约 6 分钟。确认虾肉完全不透明、蛋羹中心凝固，再点入芝麻油。`,
    ],
    fluidNote:
      "每碗配方加水约 70 毫升。实际需计入多少液体，请按透析团队的记录方法填写。",
    allergens: "鸡蛋、甲壳类、芝麻",
    aliases: "水蒸蛋 蒸水蛋 鸡蛋羹 虾仁炖蛋",
  },
  {
    id: "cn-radish-cake",
    title: "香煎萝卜丝饼",
    category: "早餐",
    minutes: 20,
    portion: "小饼 2 个，含白萝卜 80 克（生重）",
    yield: 2,
    items: { radish: 160, flour: 70, egg: 50, scallion: 10, oil: 8, salt: 0.6 },
    steps: [
      (servings) =>
        `白萝卜去皮擦细丝，小葱切末。鸡蛋打散，取 ${25 * servings} 克蛋液，拌入萝卜丝、葱末和盐。`,
      (servings) =>
        `分次拌入面粉，搅到能挂住萝卜丝。若太干，可少量多次加入清水，最多约 ${7.5 * servings} 毫升。`,
      (servings) =>
        `平底锅刷油，把面糊分成 ${2 * servings} 份，逐个压成小饼。中小火把两面煎至金黄，掰开确认中间没有生面糊。`,
    ],
    allergens: "小麦、鸡蛋",
    aliases: "萝卜饼 萝卜煎饼 面食",
  },
  {
    id: "cn-spring-roll",
    title: "素三丝春饼卷",
    category: "早餐",
    minutes: 35,
    portion: "薄春饼卷 2 个，约用面粉 50 克",
    yield: 2,
    items: {
      flour: 100,
      cabbage: 90,
      sprouts: 80,
      carrot: 40,
      oil: 8,
      vinegar: 6,
      salt: 0.6,
    },
    steps: [
      (servings) =>
        `面粉加约 ${30 * servings} 毫升温水揉匀，盖好醒 15 分钟。分成 ${2 * servings} 个面剂，逐个擀成薄圆饼。`,
      (servings) =>
        `平底锅小火将 ${2 * servings} 张薄饼逐张烙熟，叠放并盖好，保持柔软。`,
      "圆白菜和胡萝卜切丝。锅里放油，先炒胡萝卜丝，再放圆白菜和绿豆芽，翻炒到豆芽完全熟透。加盐和醋，炒到锅底没有积水。",
      (servings) =>
        `把菜丝均匀分到饼上，每张先收起两边再卷紧，共做 ${2 * servings} 卷。`,
    ],
    allergens: "小麦",
    aliases: "春饼 素卷饼 三丝卷 合菜 包菜 豆芽",
  },
  {
    id: "cn-cold-noodles",
    title: "鸡丝黄瓜凉面",
    category: "主食",
    minutes: 40,
    portion: "1 碗，约用面粉 70 克、鸡胸肉 60 克（生重）",
    yield: 2,
    items: {
      flour: 140,
      chicken: 120,
      cucumber: 100,
      garlic: 5,
      vinegar: 14,
      sesameOil: 6,
      salt: 0.8,
    },
    steps: [
      (servings) =>
        `面粉加约 ${34 * servings} 毫升清水揉成偏硬的面团，盖好醒 15 分钟。擀成薄片，切成细面。`,
      "黄瓜洗净切丝，蒜剁成末。另用刀板把生鸡胸肉片薄，放入沸水煮至中心熟透。用干净筷子夹到干净盘中，稍凉后顺着纹理撕成细丝。",
      (servings) =>
        `面条另锅煮熟，用凉开水过一下，沥干后装成 ${servings} 碗。蒜末、白醋、盐和芝麻油拌成汁。`,
      "鸡丝和黄瓜按面量铺在碗里，淋上调好的汁拌匀，现拌现吃。",
    ],
    allergens: "小麦、芝麻",
    aliases: "鸡丝拌面 手擀面 面条 凉拌面",
  },
  {
    id: "cn-chicken-rice",
    title: "香菇鸡肉焖饭",
    category: "主食",
    minutes: 20,
    portion: "1 碗，含熟米饭 150 克、鸡胸肉 60 克（生重）",
    yield: 2,
    items: {
      rice: 300,
      chicken: 120,
      mushroom: 60,
      ginger: 5,
      scallion: 8,
      oil: 8,
      salt: 0.8,
    },
    steps: [
      "准备刚煮好的白米饭。鲜香菇切片，姜切丝，小葱切碎。另用刀板把生鸡胸肉切小丁。",
      (servings) =>
        `锅里放油炒香姜丝，倒入鸡丁炒至变色，再下香菇翻炒。撒盐，加 ${20 * servings} 毫升清水煮到鸡肉熟透。`,
      (servings) =>
        `把热米饭平铺在鸡肉上，加盖小火焖 3 分钟。撒葱花，翻拌均匀，装成 ${servings} 碗。`,
    ],
    allergens: "请按个人过敏史核对全部食材。",
    aliases: "鸡丁饭 鸡肉饭 拌饭 米饭 盖饭",
  },
  {
    id: "cn-dumplings",
    title: "白菜猪肉水饺",
    category: "主食",
    minutes: 55,
    portion: "中等水饺 8 个，不含蘸料和饺子汤",
    yield: 2,
    items: {
      flour: 120,
      napa: 120,
      pork: 100,
      scallion: 8,
      ginger: 4,
      sesameOil: 5,
      salt: 0.8,
    },
    steps: [
      (servings) =>
        `面粉加约 ${30 * servings} 毫升水揉成团，盖好醒 20 分钟。大白菜切碎，轻轻挤去多余水分，葱姜切末。`,
      (servings) =>
        `另用刀板把猪里脊剁成馅。加入葱姜、盐和 ${7.5 * servings} 毫升清水，朝同一方向搅到上劲。拌入白菜和芝麻油。`,
      (servings) =>
        `将面团在干净的案板上搓成长条，切成 ${8 * servings} 个大小相近的剂子，擀成皮。馅料均分，逐个包紧，共包 ${8 * servings} 个饺子。`,
      "水沸后下饺子，轻推防粘。保持微沸，煮到面皮熟、肉馅中心完全熟透，捞出沥干。",
    ],
    allergens: "小麦、芝麻",
    aliases: "饺子 白菜肉馅 猪肉饺子 北方 面食",
  },
  {
    id: "cn-veg-rice",
    title: "双色蔬菜炒饭",
    category: "主食",
    minutes: 12,
    portion: "1 碗，含熟米饭 150 克",
    yield: 2,
    items: {
      rice: 300,
      carrot: 60,
      pepper: 70,
      scallion: 8,
      oil: 8,
      salt: 0.8,
    },
    steps: [
      "胡萝卜和青甜椒切成小丁，小葱切末。把煮熟的白米饭轻轻拨散。",
      "锅中加油，先把胡萝卜丁炒软，再放青甜椒丁炒至断生。",
      "米饭下锅，边压散边翻炒，等米饭全部热透，撒盐和葱花翻匀出锅。",
    ],
    allergens: "请按个人过敏史核对全部食材。",
    aliases: "素炒饭 什锦炒饭 米饭 青椒",
  },
  {
    id: "cn-tomato-noodles",
    title: "番茄鸡蛋拌面",
    category: "主食",
    minutes: 35,
    portion: "1 碗，约用面粉 70 克、鸡蛋 1 个",
    yield: 2,
    items: {
      flour: 140,
      tomato: 160,
      egg: 100,
      scallion: 8,
      oil: 8,
      salt: 0.8,
    },
    steps: [
      (servings) =>
        `面粉加约 ${34 * servings} 毫升清水，揉匀后盖好醒 15 分钟。擀薄，切成面条。`,
      "番茄切小块，鸡蛋打散。用一半油将蛋液炒至凝固，盛出。",
      "余油炒香葱花，下番茄炒到出汁，把鸡蛋倒回锅里，加盐炒匀，煮成浓稠的浇头。",
      (servings) =>
        `另锅把面条煮熟，捞出沥干后装成 ${servings} 碗。按面量浇上番茄鸡蛋，拌匀即可。`,
    ],
    allergens: "小麦、鸡蛋",
    aliases: "西红柿鸡蛋面 西红柿打卤面 面条 手擀面 鸡蛋面",
  },
];
