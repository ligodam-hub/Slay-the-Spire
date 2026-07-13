(function () {
    const registry = window.GameRegistry;

    function attachImageFallback(image, container) {
        const markMissing = () => container.classList.add("is-fallback");
        const clearMissing = () => container.classList.remove("is-fallback");
        image.addEventListener("error", markMissing, { once: true });
        image.addEventListener("load", clearMissing);
        window.setTimeout(() => {
            if (image.complete && image.naturalWidth === 0) {
                markMissing();
            }
        }, 0);
    }

    function switchScreen(id) {
        document.querySelectorAll(".screen").forEach((screen) => screen.classList.remove("active"));
        document.getElementById(id).classList.add("active");
        document.body.dataset.screen = id;
    }

    function returnToMenu(confirmExit) {
        if (confirmExit && !window.confirm("退出当前战斗？")) {
            return;
        }
        switchScreen("start-menu");
        updateInstruction("");
    }

    function createSkillIcon(skill, className) {
        const shell = document.createElement("div");
        shell.className = className || "skill-icon-shell";

        const img = document.createElement("img");
        img.alt = `${skill.name} 图标`;
        img.src = window.getAsset("skillIcons", skill.iconKey);
        img.addEventListener("error", () => shell.classList.add("is-fallback"), { once: true });

        const fallback = document.createElement("div");
        fallback.className = "skill-icon-fallback";
        fallback.textContent = skill.name.slice(0, 2);

        shell.append(img, fallback);
        return shell;
    }

    function createPortraitFrame(src, alt, className, fallbackText) {
        const frame = document.createElement("div");
        frame.className = className;

        const img = document.createElement("img");
        img.alt = alt;
        attachImageFallback(img, frame);
        img.src = src;

        const fallback = document.createElement("div");
        fallback.className = "portrait-fallback";
        fallback.textContent = fallbackText;

        frame.append(img, fallback);
        return frame;
    }

    function createCardThumb(card, options) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "card-thumb";

        const artSrc = window.getAsset("cards", card.artKey);
        const img = document.createElement("img");
        img.alt = `${card.name} 卡面`;
        attachImageFallback(img, button);
        img.src = artSrc;

        const fallback = document.createElement("div");
        fallback.className = "card-fallback";
        fallback.innerHTML = `<strong>${card.name}</strong><p>${card.desc}</p><p>费用 ${card.cost}</p>`;

        const badge = document.createElement("div");
        badge.className = `card-thumb-badge${options.remove ? " card-thumb-remove" : ""}`;
        badge.textContent = options.remove ? "×" : "+";

        const copy = document.createElement("div");
        copy.className = "card-thumb-copy";
        copy.innerHTML = `<strong>${card.name}</strong><span>${card.desc}</span>`;

        button.append(img, fallback, badge, copy);
        button.addEventListener("click", options.onClick);
        return button;
    }

    function renderDeckEditor() {
        const library = document.getElementById("library-list");
        const currentDeck = document.getElementById("current-deck-list");
        library.innerHTML = "";
        currentDeck.innerHTML = "";

        document.getElementById("deck-count-msg").textContent = `数量：${registry.tempDeckList.length}`;

        window.GameData.cards.forEach((card) => {
            library.appendChild(createCardThumb(card, {
                remove: false,
                onClick: () => {
                    registry.tempDeckList.push(card.templateId);
                    renderDeckEditor();
                },
            }));
        });

        registry.tempDeckList.forEach((templateId, index) => {
            const card = window.getCardTemplate(templateId);
            currentDeck.appendChild(createCardThumb(card, {
                remove: true,
                onClick: () => {
                    registry.tempDeckList.splice(index, 1);
                    renderDeckEditor();
                },
            }));
        });
    }

    function renderSkillEditor() {
        const library = document.getElementById("skill-library-list");
        const equipped = document.getElementById("equipped-skill-list");
        library.innerHTML = "";
        equipped.innerHTML = "";

        document.getElementById("skill-count-msg").textContent = `数量：${registry.tempSkillList.length} / 4`;

        window.GameData.skills.forEach((skill) => {
            const selected = registry.tempSkillList.includes(skill.id);
            const item = document.createElement("button");
            item.type = "button";
            item.className = `skill-item${selected ? " is-selected" : ""}`;
            item.appendChild(createSkillIcon(skill, "skill-icon-shell"));

            const copy = document.createElement("div");
            copy.className = "skill-copy";
            copy.innerHTML = `<h4>${skill.name}</h4><p>${window.stripHtml(skill.desc)}</p>`;

            const cta = document.createElement("div");
            cta.className = "skill-cta";
            cta.textContent = selected ? "已装备" : "加入";

            item.append(copy, cta);
            if (!selected) {
                item.addEventListener("click", () => {
                    if (registry.tempSkillList.length >= 4) {
                        window.alert("技能槽已满，请先移除已有技能。");
                        return;
                    }
                    registry.tempSkillList.push(skill.id);
                    renderSkillEditor();
                });
            }
            library.appendChild(item);
        });

        registry.tempSkillList.forEach((skillId, index) => {
            const skill = window.getSkillById(skillId);
            const item = document.createElement("div");
            item.className = "equipped-skill-item";
            item.appendChild(createSkillIcon(skill, "skill-icon-shell"));

            const copy = document.createElement("div");
            copy.className = "skill-copy";
            copy.innerHTML = `<h4>${skill.name}</h4><p>${window.stripHtml(skill.desc)}</p>`;

            const actions = document.createElement("div");
            actions.style.display = "grid";
            actions.style.gap = "10px";

            const slot = document.createElement("div");
            slot.className = "equipped-slot-chip";
            slot.textContent = `槽位 ${index + 1}`;

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "equipped-skill-remove";
            remove.textContent = "移除";
            remove.addEventListener("click", () => {
                registry.tempSkillList.splice(index, 1);
                renderSkillEditor();
            });

            actions.append(slot, remove);
            item.append(copy, actions);
            equipped.appendChild(item);
        });
    }

    function renderEnemyEditor() {
        const container = document.getElementById("enemy-hp-inputs");
        container.innerHTML = "";

        window.GameData.enemyArchetypes.forEach((enemy, index) => {
            const row = document.createElement("div");
            row.className = "enemy-row";
            row.appendChild(createPortraitFrame(
                window.getAsset("enemies", enemy.artKey),
                `${enemy.name} 头像`,
                "portrait-frame enemy-editor-portrait",
                enemy.name
            ));

            const copy = document.createElement("div");
            copy.className = "enemy-copy";
            copy.innerHTML = `<h4>${enemy.name}</h4><p>独立敌方原型，将复用当前简化 AI 行为与行动意图规则。</p><small>主题：${enemy.themeKey}</small>`;

            const inputWrap = document.createElement("label");
            inputWrap.innerHTML = `最大生命<input id="hp-${index}" type="number" min="1" value="${registry.tempEnemyHps[index]}">`;

            row.append(copy, inputWrap);
            container.appendChild(row);
        });
    }

    function renderBattleSkillBar() {
        const container = document.getElementById("skill-bar-container");
        container.innerHTML = "";

        registry.gameConfig.activeSkills.forEach((skillId, index) => {
            const skill = window.getSkillById(skillId);
            const slot = document.createElement("div");
            slot.className = "skill-slot";
            slot.id = `skill-ui-${index + 1}`;
            slot.appendChild(createSkillIcon(skill, "skill-icon-shell"));

            const copy = document.createElement("div");
            copy.className = "skill-slot-copy";
            copy.innerHTML = `
                <div class="skill-id">Skill ${index + 1}</div>
                <div class="skill-name">${skill.name}</div>
                <div class="skill-desc">${window.stripHtml(skill.desc)}</div>
            `;

            slot.appendChild(copy);
            container.appendChild(slot);
        });
    }

    function markTargetingState() {
        const gameArea = document.getElementById("game-area");
        gameArea.classList.remove("targeting-enemy", "targeting-self");

        let config = null;
        const state = registry.state;
        if (state.sequenceState.active) {
            config = window.getSkillById(state.sequenceState.skillIds[state.sequenceState.step]);
        } else if (state.selectedCardIndex !== -1) {
            const card = state.hand[state.selectedCardIndex];
            config = window.getCardConfig(card);
            if (card.type === "mimic" && state.lastPlayedCardTemplate) {
                config = window.getCardConfig(state.lastPlayedCardTemplate);
            }
        }

        if (!config) {
            return;
        }

        if (config.targetType === "enemy") {
            gameArea.classList.add("targeting-enemy");
        } else if (config.targetType === "self") {
            gameArea.classList.add("targeting-self");
        }
    }

    function renderPlayer() {
        const state = registry.state;
        document.getElementById("player-name").textContent = state.player.name;
        document.getElementById("player-hp").textContent = state.player.hp;
        document.getElementById("player-hp-bar").style.width = `${(state.player.hp / state.player.maxHp) * 100}%`;
        document.getElementById("player-block").textContent = state.player.block;

        let totalDamageBuff = state.player.damageBuff + state.player.permanentDamage;
        state.player.buffs.forEach((buff) => {
            totalDamageBuff += buff.damageMod || 0;
        });
        document.getElementById("player-buff").textContent = totalDamageBuff;

        const portraitFrame = document.getElementById("player-sprite");
        const portraitImage = document.getElementById("player-portrait");
        portraitFrame.classList.remove("is-fallback");
        portraitImage.onload = () => portraitFrame.classList.remove("is-fallback");
        portraitImage.onerror = () => portraitFrame.classList.add("is-fallback");
        portraitImage.src = window.getAsset("characters", state.player.artKey);
        window.setTimeout(() => {
            if (portraitImage.complete && portraitImage.naturalWidth === 0) {
                portraitFrame.classList.add("is-fallback");
            }
        }, 0);

        const statusDiv = document.getElementById("player-status-icons");
        statusDiv.innerHTML = "";
        if (state.player.permanentDamage > 0) {
            const permanent = document.createElement("div");
            permanent.className = "status-icon";
            permanent.innerHTML = `<span class="ui-icon ui-icon-attack"></span>永久伤害 +${state.player.permanentDamage}`;
            statusDiv.appendChild(permanent);
        }
        state.player.buffs.forEach((buff) => {
            const token = document.createElement("div");
            token.className = "status-icon";
            token.textContent = `${buff.name} (${buff.turns})`;
            statusDiv.appendChild(token);
        });

        document.getElementById("energy").textContent = state.player.energy;
        document.getElementById("max-energy").textContent = state.player.maxEnergy;
        document.getElementById("draw-pile-count").textContent = state.deck.length;
        document.getElementById("discard-pile-count").textContent = state.discard.length;

        const energyBonusIndicator = document.getElementById("energy-bonus-indicator");
        if (state.nextTurnEnergyBonus !== 0) {
            energyBonusIndicator.hidden = false;
            energyBonusIndicator.textContent = `下回合能量 ${state.nextTurnEnergyBonus > 0 ? "+" : ""}${state.nextTurnEnergyBonus}`;
        } else {
            energyBonusIndicator.hidden = true;
        }
    }

    function renderHand() {
        const hand = document.getElementById("hand");
        hand.innerHTML = "";
        const state = registry.state;

        state.hand.forEach((card, index) => {
            const cardEl = document.createElement("button");
            cardEl.type = "button";
            cardEl.className = "card";
            if (index === state.selectedCardIndex) {
                cardEl.classList.add("selected");
            }
            if (card.cost > state.player.energy) {
                cardEl.classList.add("is-unplayable");
            }

            const img = document.createElement("img");
            img.alt = `${card.name} 卡牌`;
            attachImageFallback(img, cardEl);
            img.src = window.getAsset("cards", card.artKey);

            const typeBadge = document.createElement("div");
            typeBadge.className = "card-type-badge";
            typeBadge.textContent = card.skillId ? "指令牌" : "法术";

            const overlay = document.createElement("div");
            overlay.className = "card-overlay";
            overlay.innerHTML = `
                <div class="card-label">
                    <strong>${card.name}</strong>
                    <span>${card.skillId ? "技能槽触发" : card.desc}</span>
                </div>
                <div class="card-cost">${card.cost}</div>
            `;

            const fallback = document.createElement("div");
            fallback.className = "card-fallback";
            fallback.innerHTML = `<strong>${card.name}</strong><p>${card.desc || "指令牌"}</p><p>费用 ${card.cost}</p>`;

            cardEl.append(img, typeBadge, overlay, fallback);
            cardEl.addEventListener("click", (event) => {
                event.stopPropagation();
                window.handleCardClick(index);
            });
            cardEl.addEventListener("mouseenter", () => {
                if (card.skillId) {
                    document.getElementById(`skill-ui-${card.skillId}`)?.classList.add("highlighted");
                }
                if (card.type === "combo") {
                    [1, 2, 3].forEach((skillId) => {
                        const slotIndex = registry.gameConfig.activeSkills.indexOf(skillId);
                        if (slotIndex !== -1) {
                            document.getElementById(`skill-ui-${slotIndex + 1}`)?.classList.add("highlighted");
                        }
                    });
                }
            });
            cardEl.addEventListener("mouseleave", () => {
                document.querySelectorAll(".skill-slot").forEach((slot) => slot.classList.remove("highlighted"));
            });

            hand.appendChild(cardEl);
        });
    }

    function createEnemyIntent(move) {
        const iconClass = move.type === "attack"
            ? "ui-icon-attack"
            : move.type === "heal"
                ? "ui-icon-heal"
                : "ui-icon-block";
        const intent = document.createElement("div");
        intent.className = "enemy-intent";
        intent.innerHTML = `<span class="ui-icon ${iconClass}"></span><span>${move.value}</span>`;
        return intent;
    }

    function renderEnemies() {
        const container = document.getElementById("enemies-container");
        container.innerHTML = "";
        const state = registry.state;

        let targetingSkill = null;
        if (state.sequenceState.active) {
            targetingSkill = window.getSkillById(state.sequenceState.skillIds[state.sequenceState.step]);
        } else if (state.selectedCardIndex !== -1) {
            const selectedCard = state.hand[state.selectedCardIndex];
            targetingSkill = window.getCardConfig(selectedCard);
            if (selectedCard.type === "mimic" && state.lastPlayedCardTemplate) {
                targetingSkill = window.getCardConfig(state.lastPlayedCardTemplate);
            }
        }

        state.enemies.forEach((enemy, index) => {
            const enemyCard = document.createElement("div");
            enemyCard.className = `entity enemy${enemy.isDead ? " dead" : ""}`;
            enemyCard.id = `enemy-card-${index}`;
            if (!enemy.isDead && targetingSkill?.targetType === "enemy") {
                enemyCard.classList.add("targetable");
                if (targetingSkill.isAoe) {
                    enemyCard.classList.add("aoe-highlight");
                }
            }

            if (!enemy.isDead && enemy.nextMove) {
                enemyCard.appendChild(createEnemyIntent(enemy.nextMove));
            }

            const portrait = createPortraitFrame(
                window.getAsset("enemies", enemy.artKey),
                `${enemy.name} 头像`,
                "portrait-frame",
                enemy.name
            );
            portrait.id = `enemy-sprite-${index}`;
            enemyCard.appendChild(portrait);

            const name = document.createElement("div");
            name.className = "entity-name";
            name.textContent = enemy.name;

            const panel = document.createElement("div");
            panel.className = "resource-panel";
            panel.innerHTML = `
                <div class="hp-row"><span>生命</span><span>${enemy.hp} / ${enemy.maxHp}</span></div>
                <div class="hp-bar"><div class="hp-fill" style="width:${(enemy.hp / enemy.maxHp) * 100}%"></div></div>
            `;

            if (enemy.block > 0) {
                const block = document.createElement("div");
                block.className = "stat-pill";
                block.innerHTML = `<span class="ui-icon ui-icon-block"></span><span>格挡 <strong>${enemy.block}</strong></span>`;
                panel.appendChild(block);
            }

            enemyCard.append(name, panel);
            enemyCard.addEventListener("click", () => window.handleEnemyClick(index));
            container.appendChild(enemyCard);
        });
    }

    function render() {
        renderPlayer();
        renderHand();
        renderEnemies();

        document.querySelectorAll(".skill-slot").forEach((slot) => slot.classList.remove("pending"));
        const state = registry.state;
        if (state.sequenceState.active) {
            const skillId = state.sequenceState.skillIds[state.sequenceState.step];
            const slotIndex = registry.gameConfig.activeSkills.indexOf(skillId);
            if (slotIndex !== -1) {
                document.getElementById(`skill-ui-${slotIndex + 1}`)?.classList.add("pending");
            }
        } else {
            const selected = state.selectedCardIndex !== -1 ? state.hand[state.selectedCardIndex] : null;
            if (selected && selected.skillId) {
                document.getElementById(`skill-ui-${selected.skillId}`)?.classList.add("pending");
            }
        }

        markTargetingState();
        registry.animationQueue.forEach((animation) => {
            const element = document.getElementById(animation.id);
            if (element) {
                triggerAnim(element, animation.type);
            }
        });
        registry.animationQueue = [];
    }

    function checkVictoryOrRender() {
        if (registry.state.enemies.every((enemy) => enemy.isDead)) {
            render();
            gameOver(true);
        } else {
            render();
        }
    }

    function triggerAnim(element, className) {
        if (!element) {
            return;
        }
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    function gameOver(win) {
        const overlay = document.getElementById("game-over");
        const message = document.getElementById("game-over-msg");
        overlay.style.display = "grid";
        message.textContent = win ? "战斗胜利" : "败北";
        message.style.color = win ? "var(--gold)" : "#d98b75";
    }

    function log(message) {
        const box = document.getElementById("log");
        const line = document.createElement("div");
        line.textContent = `> ${message}`;
        box.prepend(line);
        if (box.children.length > 8) {
            box.lastChild.remove();
        }
    }

    function visualShake(element) {
        triggerAnim(element, "shake");
    }

    function updateInstruction(text) {
        document.getElementById("instruction-text").textContent = text || "";
    }

    window.switchScreen = switchScreen;
    window.returnToMenu = returnToMenu;
    window.renderDeckEditor = renderDeckEditor;
    window.renderSkillEditor = renderSkillEditor;
    window.renderEnemyEditor = renderEnemyEditor;
    window.renderBattleSkillBar = renderBattleSkillBar;
    window.render = render;
    window.checkVictoryOrRender = checkVictoryOrRender;
    window.triggerAnim = triggerAnim;
    window.gameOver = gameOver;
    window.log = log;
    window.visualShake = visualShake;
    window.updateInstruction = updateInstruction;
})();
