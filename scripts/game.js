(function () {
    const registry = window.GameRegistry;

    function bindUi() {
        document.getElementById("start-game-btn").addEventListener("click", startGame);
        document.getElementById("open-deck-editor-btn").addEventListener("click", openDeckEditor);
        document.getElementById("open-skill-editor-btn").addEventListener("click", openSkillEditor);
        document.getElementById("open-enemy-editor-btn").addEventListener("click", openEnemyEditor);

        document.getElementById("save-deck-btn").addEventListener("click", saveDeckAndReturn);
        document.getElementById("cancel-deck-btn").addEventListener("click", () => window.returnToMenu());
        document.getElementById("deck-editor-close-btn").addEventListener("click", () => window.returnToMenu());

        document.getElementById("save-skills-btn").addEventListener("click", saveSkillsAndReturn);
        document.getElementById("cancel-skills-btn").addEventListener("click", () => window.returnToMenu());
        document.getElementById("skill-editor-close-btn").addEventListener("click", () => window.returnToMenu());

        document.getElementById("save-enemies-btn").addEventListener("click", saveEnemiesAndReturn);
        document.getElementById("cancel-enemies-btn").addEventListener("click", () => window.returnToMenu());
        document.getElementById("enemy-editor-close-btn").addEventListener("click", () => window.returnToMenu());

        document.getElementById("restart-btn").addEventListener("click", () => window.returnToMenu());
        document.getElementById("exit-battle-btn").addEventListener("click", () => window.returnToMenu(true));
        document.getElementById("end-turn-btn").addEventListener("click", endTurn);
        document.getElementById("player-container").addEventListener("click", handlePlayerClick);
    }

    function openDeckEditor() {
        registry.tempDeckList = [...registry.gameConfig.deckList];
        window.renderDeckEditor();
        window.switchScreen("deck-editor");
    }

    function openSkillEditor() {
        registry.tempSkillList = [...registry.gameConfig.activeSkills];
        window.renderSkillEditor();
        window.switchScreen("skill-editor");
    }

    function openEnemyEditor() {
        registry.tempEnemyHps = [...registry.gameConfig.enemyMaxHps];
        window.renderEnemyEditor();
        window.switchScreen("enemy-editor");
    }

    function saveDeckAndReturn() {
        if (registry.tempDeckList.length < 5) {
            window.alert("至少需要保留 5 张卡牌。");
            return;
        }
        registry.gameConfig.deckList = [...registry.tempDeckList];
        window.returnToMenu();
    }

    function saveSkillsAndReturn() {
        if (registry.tempSkillList.length !== 4) {
            window.alert("必须装备恰好 4 个技能。");
            return;
        }
        registry.gameConfig.activeSkills = [...registry.tempSkillList];
        window.returnToMenu();
    }

    function saveEnemiesAndReturn() {
        registry.gameConfig.enemyMaxHps = registry.gameConfig.enemyMaxHps.map((_, index) => {
            const value = Number.parseInt(document.getElementById(`hp-${index}`).value, 10);
            return Number.isFinite(value) && value > 0 ? value : 30;
        });
        window.returnToMenu();
    }

    function startGame() {
        try {
            initGame();
            window.switchScreen("battle-scene-wrapper");
        } catch (error) {
            window.alert(`游戏初始化失败：${error.message}`);
            console.error(error);
        }
    }

    function initGame() {
        registry.state.player = {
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
        };
        registry.state.nextTurnEnergyBonus = 0;
        registry.state.enemies = [];
        registry.animationQueue = [];

        for (let index = 0; index < window.GameData.enemyArchetypes.length; index += 1) {
            registry.state.enemies.push(window.createEnemyState(index));
        }

        window.renderBattleSkillBar();
        registry.state.deck = createDeckFromConfig();
        registry.state.hand = [];
        registry.state.discard = [];
        registry.state.turn = 1;
        registry.state.isPlayerTurn = true;
        registry.state.selectedCardIndex = -1;
        registry.state.lastPlayedCardTemplate = null;
        registry.state.sequenceState = { active: false, step: 0, targets: [], skillIds: [] };

        shuffle(registry.state.deck);
        planAllEnemiesMoves();
        document.getElementById("game-over").style.display = "none";
        window.log("战斗开始！");
        startPlayerTurn();
    }

    function startPlayerTurn() {
        const state = registry.state;
        state.isPlayerTurn = true;

        let energyMod = state.nextTurnEnergyBonus;
        state.player.buffs.forEach((buff) => {
            if (buff.energyMod) {
                energyMod += buff.energyMod;
            }
        });

        state.player.energy = Math.max(0, state.player.maxEnergy + energyMod);
        if (energyMod !== 0) {
            window.log(`回合能量修正：${energyMod > 0 ? "+" : ""}${energyMod}`);
        }

        state.nextTurnEnergyBonus = 0;
        state.player.block = 0;
        state.player.damageBuff = 0;
        state.selectedCardIndex = -1;
        state.sequenceState.active = false;

        drawCards(5);
        window.render();
        document.getElementById("end-turn-btn").disabled = false;
        window.updateInstruction("请选择一张卡牌并指定目标。");
    }

    function drawCards(count, autoPlay) {
        const drawn = [];
        const state = registry.state;

        for (let index = 0; index < count; index += 1) {
            if (state.deck.length === 0) {
                if (state.discard.length === 0) {
                    break;
                }
                state.deck = [...state.discard];
                state.discard = [];
                shuffle(state.deck);
            }

            const card = state.deck.pop();
            if (card) {
                drawn.push(card);
            }
        }

        if (autoPlay) {
            drawn.forEach((card) => {
                window.log(`自动释放：${card.name}`);
                executeCardEffect(card, null, true);
                state.discard.push(card);
            });
            window.setTimeout(() => window.checkVictoryOrRender(), 500);
            return;
        }

        state.hand.push(...drawn);
    }

    function handleCardClick(index) {
        const state = registry.state;
        if (!state.isPlayerTurn || state.sequenceState.active) {
            return;
        }

        if (state.selectedCardIndex === index) {
            state.selectedCardIndex = -1;
            window.render();
            window.updateInstruction("请选择一张卡牌并指定目标。");
            return;
        }

        const card = state.hand[index];
        if (state.player.energy < card.cost) {
            window.visualShake(document.querySelector(".energy-display"));
            window.log("能量不足。");
            return;
        }

        state.selectedCardIndex = index;
        if (card.type === "combo") {
            window.updateInstruction("元素连击：请选择第一个敌人目标。");
        } else if (card.type === "mimic") {
            if (!state.lastPlayedCardTemplate) {
                window.updateInstruction("镜像暂时无法复制，没有上一张已打出的牌。");
            } else {
                const mimicked = state.lastPlayedCardTemplate;
                const config = getCardConfig(mimicked);
                window.updateInstruction(`镜像 ${mimicked.name}：${getTargetInstruction(config)}`);
            }
        } else {
            window.updateInstruction(getTargetInstruction(getCardConfig(card)));
        }
        window.render();
    }

    function getTargetInstruction(config) {
        if (!config) {
            return "";
        }
        if (config.targetType === "enemy") {
            return config.isAoe ? "请选择任意敌人作为范围释放锚点。" : "请选择一个敌人目标。";
        }
        if (config.targetType === "self") {
            return "请选择自身角色。";
        }
        if (config.targetType === "sequence") {
            return "请选择敌人，开始连击。";
        }
        return "";
    }

    function handleEnemyClick(index) {
        handleTargetSelection("enemy", index);
    }

    function handlePlayerClick() {
        handleTargetSelection("self", null);
    }

    function handleTargetSelection(clickedType, targetIndex) {
        const state = registry.state;
        if (!state.isPlayerTurn) {
            return;
        }

        if (state.sequenceState.active) {
            processSequenceStep(clickedType, targetIndex);
            return;
        }

        if (state.selectedCardIndex === -1) {
            return;
        }

        const card = state.hand[state.selectedCardIndex];
        if (card.type === "combo") {
            if (state.hand.length > 1) {
                const otherIndices = state.hand.map((_, index) => index).filter((index) => index !== state.selectedCardIndex);
                const discardIndex = otherIndices[Math.floor(Math.random() * otherIndices.length)];
                const discardedCard = state.hand[discardIndex];
                window.log(`元素连击弃掉了 ${discardedCard.name}`);
                state.hand.splice(discardIndex, 1);
                if (discardIndex < state.selectedCardIndex) {
                    state.selectedCardIndex -= 1;
                }
            } else {
                window.log("手牌不足，元素连击未额外弃牌。");
            }

            state.sequenceState = { active: true, step: 0, targets: [], skillIds: [1, 2, 3] };
            state.player.energy -= card.cost;
            processSequenceStep(clickedType, targetIndex);
            return;
        }

        let effectiveConfig = getCardConfig(card);
        if (card.type === "mimic") {
            if (!state.lastPlayedCardTemplate) {
                return;
            }
            effectiveConfig = getCardConfig(state.lastPlayedCardTemplate);
        }

        if (effectiveConfig.targetType !== clickedType) {
            window.log("目标类型错误。");
            const cardEl = document.querySelectorAll("#hand .card")[state.selectedCardIndex];
            if (cardEl) {
                window.visualShake(cardEl);
            }
            return;
        }

        playCard(state.selectedCardIndex, targetIndex);
    }

    function processSequenceStep(clickedType, targetIndex) {
        const state = registry.state;
        const step = state.sequenceState.step;
        const skillId = state.sequenceState.skillIds[step];
        const skill = window.getSkillById(skillId);

        if (skill.targetType === "self" && clickedType === "enemy") {
            targetIndex = null;
        } else if (skill.targetType === "enemy" && clickedType === "self") {
            window.log("连击中断：当前技能需要选择敌人。");
            return;
        }

        state.sequenceState.targets.push(targetIndex);
        state.sequenceState.step += 1;

        if (state.sequenceState.step >= 3) {
            window.log("元素连击释放！");
            executeSequence();
            state.hand.splice(state.selectedCardIndex, 1);
            state.discard.push({ ...window.getCardTemplate("combo"), uuid: Math.random() });
            state.sequenceState.active = false;
            state.selectedCardIndex = -1;
            window.checkVictoryOrRender();
            window.updateInstruction("请选择一张卡牌并指定目标。");
            return;
        }

        const nextSkillId = state.sequenceState.skillIds[state.sequenceState.step];
        const nextSkill = window.getSkillById(nextSkillId);
        const targetName = nextSkill.targetType === "enemy" ? "敌人" : "自身";
        window.updateInstruction(`连击中（${state.sequenceState.step}/3）：请选择${targetName}释放技能 ${nextSkillId}`);
        window.render();
    }

    function executeSequence() {
        const state = registry.state;
        state.sequenceState.skillIds.forEach((skillId, index) => {
            executeSkillLogic(window.getSkillById(skillId), state.sequenceState.targets[index], false, skillId);
        });
    }

    function playCard(handIndex, targetIndex) {
        const state = registry.state;
        const card = state.hand[handIndex];

        if (card.type !== "mimic") {
            state.lastPlayedCardTemplate = { ...window.getCardTemplate(card.templateId) };
        }

        state.player.energy -= card.cost;
        window.log(`使用：${card.name}`);
        executeCardEffect(card, targetIndex, false);

        state.hand.splice(handIndex, 1);
        state.discard.push(card);
        state.selectedCardIndex = -1;
        window.updateInstruction("请选择一张卡牌并指定目标。");
        window.checkVictoryOrRender();
    }

    function executeCardEffect(card, targetIndex, isAutoPlay) {
        if (card.type === "mimic") {
            if (registry.state.lastPlayedCardTemplate) {
                window.log(`镜像触发：${registry.state.lastPlayedCardTemplate.name}`);
                executeCardEffect(registry.state.lastPlayedCardTemplate, targetIndex, isAutoPlay);
            }
            return;
        }

        if (card.skillId) {
            const config = getCardConfig(card);
            executeSkillLogic(config, targetIndex, isAutoPlay, card.skillId);
        } else {
            executeDirectCardLogic(card, targetIndex);
        }
    }

    function calculatePlayerDamage(baseValue) {
        let buffDamage = 0;
        registry.state.player.buffs.forEach((buff) => {
            if (buff.damageMod) {
                buffDamage += buff.damageMod;
            }
        });
        return baseValue + registry.state.player.damageBuff + registry.state.player.permanentDamage + buffDamage;
    }

    function executeSkillLogic(skill, targetIndex, isAutoPlay, slotId) {
        let finalDamage = calculatePlayerDamage(skill.value);
        if (skill.id === 4) {
            finalDamage = skill.value;
        }

        if (skill.targetType === "enemy") {
            if (skill.isAoe) {
                if (skill.id === 2) {
                    const deadCount = registry.state.enemies.filter((enemy) => enemy.isDead).length;
                    if (deadCount > 0) {
                        finalDamage += deadCount;
                        window.log(`尸体加成 +${deadCount}`);
                    }
                }

                if (skill.id === 8) {
                    const enemyCount = registry.state.enemies.filter((enemy) => !enemy.isDead).length;
                    finalDamage += enemyCount;
                    window.log(`敌人数加成 +${enemyCount}`);
                }

                if (skill.id === 9) {
                    const living = registry.state.enemies.filter((enemy) => !enemy.isDead);
                    if (living.length > 2) {
                        finalDamage += 1;
                        window.log("敌众加成 +1");
                    }
                    const targets = living.length <= 2
                        ? living
                        : [...living].sort(() => 0.5 - Math.random()).slice(0, 2);
                    targets.forEach((enemy) => dealDamage(enemy, finalDamage));
                    return;
                }

                registry.state.enemies.forEach((enemy) => {
                    if (!enemy.isDead) {
                        dealDamage(enemy, finalDamage);
                    }
                });
                return;
            }

            const target = isAutoPlay ? getRandomEnemy() : registry.state.enemies[targetIndex];
            if (!target) {
                return;
            }

            if (skill.id === 1 && slotId === 1) {
                finalDamage += 2;
                window.log("1槽加成 +2 伤害");
            }
            if (skill.id === 7 && slotId === 2) {
                finalDamage += 3;
                window.log("2槽加成 +3 伤害");
            }

            if (skill.id === 10) {
                if (target.isDead) {
                    window.log("吞噬尸体：获得 2 回合伤害 +2");
                    registry.state.player.buffs.push({ name: "收割", turns: 2, damageMod: 2 });
                    pushAnim("player-sprite", "heal-effect");
                    pushAnim(`enemy-sprite-${target.id}`, "damage-effect");
                } else {
                    dealDamage(target, finalDamage);
                }
                return;
            }

            if (skill.id === 5) {
                dealDamage(target, finalDamage);
                window.log("反噬伤害 5");
                registry.state.player.hp -= 5;
                pushAnim("player-sprite", "damage-effect");
                if (registry.state.player.hp <= 0) {
                    registry.state.player.hp = 10;
                    window.log("触发濒死复活！");
                    pushAnim("player-sprite", "heal-effect");
                }
                return;
            }

            dealDamage(target, finalDamage);
            return;
        }

        if (skill.targetType === "self") {
            if (skill.id === 3) {
                registry.state.player.damageBuff += skill.value;
                pushAnim("player-sprite", "shake");
                window.log(`伤害提升 +${skill.value}`);
                if (slotId === 3) {
                    registry.state.player.energy += 1;
                    window.log("3槽加成：回复 1 能量");
                }
            } else if (skill.id === 4) {
                window.log("连环计启动");
                drawCards(finalDamage, true);
            } else if (skill.id === 6) {
                let block = skill.value;
                if (slotId === 2) {
                    block += 2;
                    window.log("2槽加成：格挡 +2");
                }
                registry.state.player.block += block;
                pushAnim("player-sprite", "block-effect");
                window.log(`获得 ${block} 格挡`);
            }
        }
    }

    function executeDirectCardLogic(card, targetIndex) {
        if (card.type === "necro") {
            let revived = 0;
            registry.state.enemies.forEach((enemy, index) => {
                if (enemy.isDead) {
                    enemy.isDead = false;
                    enemy.hp = enemy.maxHp;
                    enemy.block = 0;
                    enemy.nextMove = { type: "attack", value: 5 };
                    revived += 1;
                    pushAnim(`enemy-sprite-${index}`, "heal-effect");
                }
            });
            if (revived > 0) {
                registry.state.player.permanentDamage += revived;
                window.log(`复活 ${revived} 个敌人，永久伤害 +${revived}`);
                pushAnim("player-sprite", "heal-effect");
            } else {
                window.log("无尸体可复活");
            }
            return;
        }

        if (card.type === "invest") {
            registry.state.nextTurnEnergyBonus -= 1;
            registry.state.player.buffs.push({ name: "透支", turns: 2, damageMod: 2 });
            window.log("获得 2 回合伤害 +2，下回合费 -1");
            pushAnim("player-sprite", "heal-effect");
            return;
        }

        if (card.type === "barrage") {
            registry.state.nextTurnEnergyBonus -= 1;
            const target = registry.state.enemies[targetIndex];
            if (target && !target.isDead) {
                window.log("奥术飞弹（5 连击）！");
                for (let hit = 0; hit < 5; hit += 1) {
                    window.setTimeout(() => {
                        dealDamage(target, calculatePlayerDamage(5));
                        if (hit === 4) {
                            window.checkVictoryOrRender();
                        } else {
                            window.render();
                        }
                    }, hit * 150);
                }
            }
            return;
        }

        if (card.templateId === "shield") {
            registry.state.player.block += card.value;
            pushAnim("player-sprite", "block-effect");
            window.log(`获得 ${card.value} 护盾`);
        } else if (card.templateId === "heal") {
            registry.state.player.hp = Math.min(registry.state.player.maxHp, registry.state.player.hp + card.value);
            pushAnim("player-sprite", "heal-effect");
            window.log(`恢复 ${card.value} 生命`);
        } else if (card.templateId === "charge") {
            registry.state.nextTurnEnergyBonus += card.value;
            pushAnim("player-sprite", "heal-effect");
            window.log(`下回合能量 +${card.value}`);
        }
    }

    function dealDamage(enemy, damage) {
        if (enemy.isDead) {
            return;
        }

        pushAnim(`enemy-sprite-${enemy.id}`, "shake");
        pushAnim(`enemy-sprite-${enemy.id}`, "damage-effect");

        let actualDamage = damage;
        if (enemy.block > 0) {
            if (enemy.block >= actualDamage) {
                enemy.block -= actualDamage;
                actualDamage = 0;
            } else {
                actualDamage -= enemy.block;
                enemy.block = 0;
            }
        }

        enemy.hp -= actualDamage;
        if (enemy.hp <= 0) {
            enemy.hp = 0;
            enemy.isDead = true;
            enemy.nextMove = null;
            window.log(`${enemy.name} 倒下了！`);
        }
    }

    function pushAnim(id, type) {
        registry.animationQueue.push({ id, type });
    }

    function getRandomEnemy() {
        const alive = registry.state.enemies.filter((enemy) => !enemy.isDead);
        if (alive.length === 0) {
            return null;
        }
        return alive[Math.floor(Math.random() * alive.length)];
    }

    function createDeckFromConfig() {
        return registry.gameConfig.deckList.map((templateId) => ({
            uuid: Math.random(),
            ...window.getCardTemplate(templateId),
        }));
    }

    function getCardConfig(card) {
        if (card.skillId) {
            const actualSkillId = registry.gameConfig.activeSkills[card.skillId - 1];
            return window.getSkillById(actualSkillId);
        }
        return card;
    }

    async function enemyTurnLoop() {
        window.render();
        for (let index = 0; index < registry.state.enemies.length; index += 1) {
            const enemy = registry.state.enemies[index];
            if (!enemy.isDead && enemy.nextMove) {
                await executeEnemyMove(enemy, index);
                if (registry.state.player.hp <= 0) {
                    window.gameOver(false);
                    return;
                }
                window.render();
            }
        }

        registry.state.player.buffs.forEach((buff) => {
            buff.turns -= 1;
        });
        registry.state.player.buffs = registry.state.player.buffs.filter((buff) => buff.turns > 0);
        planAllEnemiesMoves();
        registry.state.turn += 1;
        window.setTimeout(startPlayerTurn, 1000);
    }

    function executeEnemyMove(enemy, index) {
        return new Promise((resolve) => {
            window.setTimeout(() => {
                const move = enemy.nextMove;
                const enemyPortrait = document.getElementById(`enemy-sprite-${index}`);
                if (move.type === "attack") {
                    window.triggerAnim(enemyPortrait, "shake");
                    const playerPortrait = document.getElementById("player-sprite");
                    window.triggerAnim(playerPortrait, "damage-effect");
                    window.triggerAnim(playerPortrait, "shake");
                    const damage = move.value;
                    if (registry.state.player.block >= damage) {
                        registry.state.player.block -= damage;
                    } else {
                        registry.state.player.hp -= damage - registry.state.player.block;
                        registry.state.player.block = 0;
                    }
                    if (registry.state.player.hp < 0) {
                        registry.state.player.hp = 0;
                    }
                    window.log(`${enemy.name} 攻击造成 ${damage} 伤害`);
                } else if (move.type === "defend") {
                    enemy.block += move.value;
                    window.triggerAnim(enemyPortrait, "block-effect");
                    window.log(`${enemy.name} 获得 ${move.value} 格挡`);
                } else if (move.type === "heal") {
                    enemy.hp = Math.min(enemy.maxHp, enemy.hp + 5);
                    window.triggerAnim(enemyPortrait, "heal-effect");
                    window.log(`${enemy.name} 恢复生命`);
                }
                resolve();
            }, 600);
        });
    }

    function planAllEnemiesMoves() {
        registry.state.enemies.forEach((enemy) => {
            if (enemy.isDead) {
                return;
            }
            const roll = Math.random();
            if (roll < 0.4) {
                enemy.nextMove = { type: "attack", value: 4 + Math.floor(Math.random() * 4) };
            } else if (roll < 0.7) {
                enemy.nextMove = { type: "defend", value: 5 };
            } else {
                enemy.nextMove = { type: "heal", value: 5 };
            }
        });
    }

    function endTurn() {
        if (!registry.state.isPlayerTurn) {
            return;
        }
        registry.state.isPlayerTurn = false;
        registry.state.selectedCardIndex = -1;
        registry.state.sequenceState.active = false;
        document.getElementById("end-turn-btn").disabled = true;
        while (registry.state.hand.length > 0) {
            registry.state.discard.push(registry.state.hand.pop());
        }
        window.render();
        window.setTimeout(enemyTurnLoop, 800);
    }

    function shuffle(array) {
        for (let index = array.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [array[index], array[randomIndex]] = [array[randomIndex], array[index]];
        }
    }

    function boot() {
        bindUi();
        registry.tempDeckList = [...registry.gameConfig.deckList];
        registry.tempSkillList = [...registry.gameConfig.activeSkills];
        registry.tempEnemyHps = [...registry.gameConfig.enemyMaxHps];
    }

    window.openDeckEditor = openDeckEditor;
    window.openSkillEditor = openSkillEditor;
    window.openEnemyEditor = openEnemyEditor;
    window.saveDeckAndReturn = saveDeckAndReturn;
    window.saveSkillsAndReturn = saveSkillsAndReturn;
    window.saveEnemiesAndReturn = saveEnemiesAndReturn;
    window.startGame = startGame;
    window.handleCardClick = handleCardClick;
    window.handleEnemyClick = handleEnemyClick;
    window.handlePlayerClick = handlePlayerClick;
    window.endTurn = endTurn;
    window.getCardConfig = getCardConfig;
    window.pushAnim = pushAnim;

    window.addEventListener("DOMContentLoaded", boot);
})();
