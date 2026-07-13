(function () {
    const initialConfig = {
        activeSkills: [1, 7, 8, 10],
        deckList: ["skill_1", "skill_1", "skill_2", "skill_3", "skill_4", "combo", "mimic", "necro", "invest", "barrage", "shield", "heal"],
        enemyMaxHps: [30, 30, 30, 30, 30],
    };

    const registry = {
        gameConfig: structuredClone(initialConfig),
        tempDeckList: [],
        tempSkillList: [],
        tempEnemyHps: [],
        animationQueue: [],
        state: {
            player: {
                maxHp: 60,
                hp: 60,
                block: 0,
                energy: 3,
                maxEnergy: 3,
                damageBuff: 0,
                permanentDamage: 0,
                buffs: [],
                artKey: window.GameData.playerProfile.artKey,
                name: window.GameData.playerProfile.name,
            },
            nextTurnEnergyBonus: 0,
            enemies: [],
            deck: [],
            hand: [],
            discard: [],
            turn: 1,
            isPlayerTurn: true,
            selectedCardIndex: -1,
            lastPlayedCardTemplate: null,
            sequenceState: { active: false, step: 0, targets: [], skillIds: [] },
        },
    };

    function getSkillById(id) {
        return window.GameData.skills.find((skill) => skill.id === id);
    }

    function getCardTemplate(templateId) {
        return window.GameData.cards.find((card) => card.templateId === templateId);
    }

    function getEquippedSkillBySlot(slotIndex) {
        const skillId = registry.gameConfig.activeSkills[slotIndex - 1];
        return getSkillById(skillId);
    }

    function createEnemyState(index) {
        const template = window.GameData.enemyArchetypes[index];
        return {
            id: index,
            name: template.name,
            artKey: template.artKey,
            themeKey: template.themeKey,
            maxHp: registry.gameConfig.enemyMaxHps[index],
            hp: registry.gameConfig.enemyMaxHps[index],
            block: 0,
            nextMove: null,
            isDead: false,
        };
    }

    window.GameRegistry = registry;
    window.getSkillById = getSkillById;
    window.getCardTemplate = getCardTemplate;
    window.getEquippedSkillBySlot = getEquippedSkillBySlot;
    window.createEnemyState = createEnemyState;
})();
