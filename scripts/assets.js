(function () {
    const catalog = {
        backgrounds: {
            menu: "assets/backgrounds/menu-spire.png",
            battle: "assets/backgrounds/battle-necropolis.png",
        },
        characters: {
            player: "assets/characters/ashen-wayfarer.png",
        },
        enemies: {
            "bone-lantern-monk": "assets/enemies/bone-lantern-monk.png",
            "ember-beetle": "assets/enemies/ember-beetle.png",
            "ashen-duelist": "assets/enemies/ashen-duelist.png",
            "bog-seer": "assets/enemies/bog-seer.png",
            "iron-throat-husk": "assets/enemies/iron-throat-husk.png",
        },
        cards: {
            skill_1: "assets/cards/skill-1.png",
            skill_2: "assets/cards/skill-2.png",
            skill_3: "assets/cards/skill-3.png",
            skill_4: "assets/cards/skill-4.png",
            shield: "assets/cards/shield.png",
            heal: "assets/cards/heal.png",
            charge: "assets/cards/charge.png",
            combo: "assets/cards/combo.png",
            mimic: "assets/cards/mimic.png",
            necro: "assets/cards/necro.png",
            invest: "assets/cards/invest.png",
            barrage: "assets/cards/barrage.png",
        },
        skillIcons: {
            "single-stab": "assets/icons/skills/single-stab.svg",
            "sweeping-ash": "assets/icons/skills/sweeping-ash.svg",
            "battle-surge": "assets/icons/skills/battle-surge.svg",
            "chain-plan": "assets/icons/skills/chain-plan.svg",
            "desperate-strike": "assets/icons/skills/desperate-strike.svg",
            "holy-guard": "assets/icons/skills/holy-guard.svg",
            "weakness-sight": "assets/icons/skills/weakness-sight.svg",
            "blade-tempest": "assets/icons/skills/blade-tempest.svg",
            "double-shot": "assets/icons/skills/double-shot.svg",
            "soul-reap": "assets/icons/skills/soul-reap.svg",
        },
        uiIcons: {
            attack: "assets/icons/ui/attack.svg",
            block: "assets/icons/ui/block.svg",
            heal: "assets/icons/ui/heal.svg",
            draw: "assets/icons/ui/draw.svg",
            discard: "assets/icons/ui/discard.svg",
            energy: "assets/icons/ui/energy.svg",
        },
    };

    function getAsset(group, key) {
        const bucket = catalog[group];
        if (!bucket || !bucket[key]) {
            return "";
        }
        return bucket[key];
    }

    function stripHtml(value) {
        const parser = document.createElement("div");
        parser.innerHTML = value || "";
        return parser.textContent || parser.innerText || "";
    }

    window.AssetCatalog = catalog;
    window.getAsset = getAsset;
    window.stripHtml = stripHtml;
})();

