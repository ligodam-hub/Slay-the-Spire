(function () {
    const skills = [
        { id: 1, name: "单体刺击", desc: "单体5伤害。<br><span style=\"color:#d1735c\">1槽加成：</span>额外+2伤害", targetType: "enemy", isAoe: false, value: 5, iconKey: "single-stab" },
        { id: 2, name: "群体横扫", desc: "全体1伤害。<br><span style=\"color:#d1735c\">加成：</span>场上每有1尸体+1伤害", targetType: "enemy", isAoe: true, value: 1, iconKey: "sweeping-ash" },
        { id: 3, name: "战意激增", desc: "本回合伤害+1。<br><span style=\"color:#d1735c\">3槽加成：</span>恢复1能量", targetType: "self", isAoe: false, value: 1, iconKey: "battle-surge" },
        { id: 4, name: "连环计", desc: "抽2张牌并0费打出。<br>无额外效果", targetType: "self", isAoe: false, value: 2, iconKey: "chain-plan" },
        { id: 5, name: "绝命一击", desc: "单体15伤害，自伤5。<br><span style=\"color:#d1735c\">濒死加成：</span>免疫死亡并回10血", targetType: "enemy", isAoe: false, value: 15, iconKey: "desperate-strike" },
        { id: 6, name: "圣光护体", desc: "获得5格挡。<br><span style=\"color:#7aa3d1\">2槽加成：</span>额外+2格挡", targetType: "self", isAoe: false, value: 5, iconKey: "holy-guard" },
        { id: 7, name: "弱点识破", desc: "单体3伤害。<br><span style=\"color:#7aa3d1\">2槽加成：</span>额外+3伤害", targetType: "enemy", isAoe: false, value: 3, iconKey: "weakness-sight" },
        { id: 8, name: "剑刃风暴", desc: "全体1伤害。<br><span style=\"color:#d1735c\">加成：</span>每有1个敌人伤害+1", targetType: "enemy", isAoe: true, value: 1, iconKey: "blade-tempest" },
        { id: 9, name: "双重射击", desc: "随机2个敌人3伤害。<br><span style=\"color:#d1735c\">加成：</span>敌人>2时伤害+1", targetType: "enemy", isAoe: true, value: 3, iconKey: "double-shot" },
        { id: 10, name: "灵魂收割", desc: "单体1伤害。<br><span style=\"color:#d1735c\">尸体加成：</span>若目标已死，伤害+2（2回合）", targetType: "enemy", isAoe: false, value: 1, iconKey: "soul-reap" },
    ];

    const cards = [
        { templateId: "skill_1", skillId: 1, cost: 1, name: "释放技能 1", desc: "激活第1个技能槽", artKey: "skill_1" },
        { templateId: "skill_2", skillId: 2, cost: 1, name: "释放技能 2", desc: "激活第2个技能槽", artKey: "skill_2" },
        { templateId: "skill_3", skillId: 3, cost: 1, name: "释放技能 3", desc: "激活第3个技能槽", artKey: "skill_3" },
        { templateId: "skill_4", skillId: 4, cost: 1, name: "释放技能 4", desc: "激活第4个技能槽", artKey: "skill_4" },
        { templateId: "shield", cost: 1, name: "护盾发生器", desc: "获得 5 护盾", targetType: "self", type: "direct", value: 5, artKey: "shield" },
        { templateId: "heal", cost: 1, name: "急救包", desc: "恢复 5 生命", targetType: "self", type: "direct", value: 5, artKey: "heal" },
        { templateId: "charge", cost: 1, name: "能量蓄力", desc: "下回合能量 +2", targetType: "self", type: "direct", value: 2, artKey: "charge" },
        { templateId: "combo", cost: 2, name: "元素连击", desc: "弃1牌，依次释放技能1/2/3", targetType: "sequence", type: "combo", sequence: [1, 2, 3], artKey: "combo" },
        { templateId: "mimic", cost: 1, name: "镜像", desc: "再次触发上一张打出的牌", targetType: "special_mimic", type: "mimic", artKey: "mimic" },
        { templateId: "necro", cost: 2, name: "亡灵复生", desc: "复活敌人，每复活1个伤害+1（永久）", targetType: "self", type: "necro", artKey: "necro" },
        { templateId: "invest", cost: 1, name: "力量透支", desc: "下回合费-1，伤害+2（2回合）", targetType: "self", type: "invest", artKey: "invest" },
        { templateId: "barrage", cost: 3, name: "奥术飞弹", desc: "对目标释放5次技能1，下回合费-1", targetType: "enemy", type: "barrage", artKey: "barrage" },
    ];

    const enemyArchetypes = [
        { id: "bone-lantern-monk", name: "白骨灯僧", artKey: "bone-lantern-monk", themeKey: "bone" },
        { id: "ember-beetle", name: "余烬甲虫", artKey: "ember-beetle", themeKey: "ember" },
        { id: "ashen-duelist", name: "灰袍决斗者", artKey: "ashen-duelist", themeKey: "steel" },
        { id: "bog-seer", name: "沼泽先知", artKey: "bog-seer", themeKey: "bog" },
        { id: "iron-throat-husk", name: "铁喉亡躯", artKey: "iron-throat-husk", themeKey: "rust" },
    ];

    const playerProfile = {
        name: "灰烬行者",
        artKey: "player",
    };

    window.GameData = {
        skills,
        cards,
        enemyArchetypes,
        playerProfile,
    };
})();

