
// CONSTANTS
const CONSTANTS = {
    CANVAS_WIDTH: 1200,
    CANVAS_HEIGHT: 600,
    GROUND_Y: 500,

    BASE_HEALTH: 1000,
    INITIAL_MONEY: 50, // Reduced from 100 for harder start
    MONEY_PER_TICK: 0.6, // Reduced from 1 for slower passive income
    TICK_RATE: 60,

    BASE_MONEY_CAP: 200,
    MONEY_CAP_INC: 100,
    MONEY_RATE_INC: 0.2, // Reduced upgrade effectiveness slightly
    UPGRADE_COST_BASE: 100,
    UPGRADE_COST_MULT: 1.5,

    TEAM_PLAYER: 'player',
    TEAM_ENEMY: 'enemy',

    UNITS: {
        SOLDIER: {
            name: 'Soldier',
            cost: 50,
            health: 100,
            damage: 10,
            armor: 0, // Weak vs everything
            range: 50,
            speed: 2,
            attackSpeed: 60,
            width: 30,
            height: 50,
            color: '#00f3ff',
            icon: '⚔️'
        },
        TANK: {
            name: 'Tank',
            cost: 150,
            health: 400, // Buffed HP
            damage: 20,
            armor: 8, // Reduces Soldier (10 dmg) to 2 dmg! 
            range: 60,
            speed: 1,
            attackSpeed: 90,
            width: 50,
            height: 60,
            color: '#0088ff',
            icon: '🛡️'
        },
        SNIPER: {
            name: 'Sniper',
            cost: 120, // Increased cost slightly
            health: 60,
            damage: 50, // High Alpha to pierce Armor
            armor: 1,
            range: 300,
            speed: 1.5,
            attackSpeed: 120,
            width: 30,
            height: 50,
            color: '#00ff99',
            icon: '🎯'
        }
    },

    ENEMY_SPAWN_RATES: [
        { time: 0, unit: 'SOLDIER', interval: 300 },
        { time: 3000, unit: 'TANK', interval: 600 },
    ],

    LEVELS: [
        {
            name: "LEVEL 1",
            enemyBaseHealth: 500,
            spawnRates: [
                { time: 60, unit: 'SOLDIER', interval: 400 } // Slower start
            ]
        },
        {
            name: "LEVEL 2",
            enemyBaseHealth: 1500,
            spawnRates: [
                { time: 100, unit: 'SOLDIER', interval: 300 },
                { time: 600, unit: 'TANK', interval: 900 } // Early Tank check
            ]
        },
        {
            name: "LEVEL 3",
            enemyBaseHealth: 3000,
            spawnRates: [
                { time: 0, unit: 'SOLDIER', interval: 200 }, // Zerg rush
                { time: 400, unit: 'SNIPER', interval: 600 },
                { time: 1000, unit: 'TANK', interval: 500 } // Tank wall
            ]
        }
    ]
};

// RENDERER
class Renderer {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
    }

    clear() {
        this.ctx.fillStyle = '#050510';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    drawGround(y) {
        this.ctx.beginPath();
        this.ctx.moveTo(0, y);
        this.ctx.lineTo(this.width, y);
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(0, y);
        this.ctx.lineTo(this.width, y);
        this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.2)';
        this.ctx.lineWidth = 4;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#00f3ff';
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }

    drawBase(base) {
        const isPlayer = base.team === CONSTANTS.TEAM_PLAYER;
        const color = isPlayer ? '#00f3ff' : '#ff0055';

        this.ctx.save();
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color;

        const x = base.x - base.width / 2;
        const y = base.y - base.height;

        this.ctx.fillRect(x, y, base.width, base.height);
        this.ctx.restore();

        this.ctx.fillRect(x, y, base.width, base.height);
        this.ctx.restore();

        // Draw Health Bar (Like Unit but bigger)
        const w = 80; // Slightly wider than units
        const h = 6;
        const barX = base.x - w / 2;
        const barY = base.y - base.height - 15;

        const pct = Math.max(0, base.health / base.maxHealth);

        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(barX, barY, w, h);

        this.ctx.fillStyle = pct > 0.5 ? '#0f0' : '#f00';
        this.ctx.fillRect(barX, barY, w * pct, h);
    }

    drawUnit(unit) {
        const color = unit.color;

        this.ctx.save();
        this.ctx.translate(unit.x, unit.y);

        if (unit.team === 'enemy') {
            this.ctx.scale(-1, 1);
        }

        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color;
        this.ctx.strokeStyle = color;

        const w = unit.width;
        const h = unit.height;

        this.ctx.strokeRect(-w / 2, -h, w, h);

        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = 0.3;
        this.ctx.fillRect(-w / 2, -h, w, h);
        this.ctx.globalAlpha = 1.0;

        if (unit.state === 'ATTACK') {
            this.ctx.beginPath();
            this.ctx.moveTo(w / 2, -h / 2);
            this.ctx.lineTo(w / 2 + 20, -h / 2);
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }

        this.ctx.restore();
        this.drawHealthBar(unit);
    }

    drawHealthBar(unit) {
        const w = 40;
        const h = 4;
        const x = unit.x - w / 2;
        const y = unit.y - unit.height - 10;

        const pct = Math.max(0, unit.health / unit.maxHealth);

        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x, y, w, h);

        this.ctx.fillStyle = pct > 0.5 ? '#0f0' : '#f00';
        this.ctx.fillRect(x, y, w * pct, h);
    }
}

// ENTITIES
class Entity {
    constructor(x, y, width, height, team) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.team = team;
        this.dead = false;
    }

    update(dt) { }
    draw(renderer) { }
}

class Base extends Entity {
    constructor(team) {
        const isPlayer = team === CONSTANTS.TEAM_PLAYER;
        const x = isPlayer ? 100 : CONSTANTS.CANVAS_WIDTH - 100;
        const w = 80;
        const h = 120;

        super(x, CONSTANTS.GROUND_Y, w, h, team);
        this.health = CONSTANTS.BASE_HEALTH;
        this.maxHealth = CONSTANTS.BASE_HEALTH;
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.dead = true;
        }
    }
}

class Unit extends Entity {
    constructor(typeData, team) {
        const isPlayer = team === CONSTANTS.TEAM_PLAYER;
        const startX = isPlayer ? 100 + 40 : CONSTANTS.CANVAS_WIDTH - 100 - 40;

        super(startX, CONSTANTS.GROUND_Y, typeData.width, typeData.height, team);

        this.name = typeData.name;
        this.health = typeData.health;
        this.maxHealth = typeData.health;
        this.damage = typeData.damage;
        this.armor = typeData.armor || 0; // Default 0
        this.range = typeData.range;
        this.speed = typeData.speed;
        this.attackSpeed = typeData.attackSpeed;
        this.color = typeData.color;
        this.icon = typeData.icon;

        this.state = 'MOVE';
        this.attackCooldown = 0;
        this.target = null;
    }

    update(dt, enemies, base) {
        if (this.dead) return;

        if (this.health <= 0) {
            this.state = 'DIE';
            this.dead = true;
            return;
        }

        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }

        let target = null;
        let minDist = Infinity;

        const distToBase = Math.abs(this.x - base.x) - (this.width / 2 + base.width / 2);
        if (distToBase <= this.range) {
            target = base;
            minDist = distToBase;
        } else {
            for (const enemy of enemies) {
                if (enemy.dead) continue;
                const dist = Math.abs(this.x - enemy.x) - (this.width / 2 + enemy.width / 2);
                if (dist <= this.range && dist < minDist) {
                    target = enemy;
                    minDist = dist;
                }
            }
        }

        this.target = target;

        if (this.target) {
            this.state = 'ATTACK';
            if (this.attackCooldown <= 0) {
                this.attack(this.target);
                this.attackCooldown = this.attackSpeed;
            }
        } else {
            this.state = 'MOVE';
            this.move();
        }
    }

    move() {
        const dir = this.team === CONSTANTS.TEAM_PLAYER ? 1 : -1;
        this.x += this.speed * dir;
    }

    attack(target) {
        target.takeDamage(this.damage);
    }

    takeDamage(amount) {
        // Armor reduction: damage = amount - armor (min 1)
        const dmg = Math.max(1, amount - (this.armor || 0));
        this.health -= dmg;
    }
}

// SAVE MANAGER
class SaveManager {
    constructor() {
        this.data = {
            credits: 0,
            inventory: ['SOLDIER'], // Initial unit
            deck: ['SOLDIER'],      // Initial deck
            maxStage: 0,            // Highest unlocked stage index (0 = Level 1)
            unitLevels: {
                SOLDIER: 1,
                TANK: 1,
                SNIPER: 1
            }
        };
        this.load();
    }

    load() {
        const saved = localStorage.getItem('neon_wars_save');
        if (saved) {
            const parsed = JSON.parse(saved);
            this.data = { ...this.data, ...parsed };
        }
    }

    save() {
        localStorage.setItem('neon_wars_save', JSON.stringify(this.data));
    }

    addCredits(amount) {
        this.data.credits += amount;
        this.save();
    }

    unlockNextStage() {
        this.data.maxStage++;
        this.save();
    }

    unlockUnit(key) {
        if (!this.data.inventory.includes(key)) {
            this.data.inventory.push(key);
            // Auto add to deck if space
            if (this.data.deck.length < 3) {
                this.data.deck.push(key);
            }
            this.save();
        }
    }

    isUnlocked(key) {
        return this.data.inventory.includes(key);
    }

    getLevel(key) {
        return this.data.unitLevels[key] || 1;
    }

    upgradeUnit(key) {
        this.data.unitLevels[key] = (this.data.unitLevels[key] || 1) + 1;
        this.save();
    }

    isInDeck(key) {
        return this.data.deck.includes(key);
    }

    toggleDeck(key) {
        if (this.isInDeck(key)) {
            // Remove (Min 1 unit)
            if (this.data.deck.length > 1) {
                this.data.deck = this.data.deck.filter(k => k !== key);
            }
        } else {
            // Add (Max 3 units)
            if (this.data.deck.length < 3) {
                this.data.deck.push(key);
            }
        }
        this.save();
    }
}

// GAME
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        this.canvas.width = CONSTANTS.CANVAS_WIDTH;
        this.canvas.height = CONSTANTS.CANVAS_HEIGHT;

        this.renderer = new Renderer(this.ctx, this.canvas.width, this.canvas.height);
        this.saveManager = new SaveManager();

        this.currentLevelIndex = 0;

        // UI Elements
        this.energyFill = document.getElementById('energy-bar-fill');
        this.energyText = document.getElementById('energy-text');
        this.msgOverlay = document.getElementById('message-overlay');
        this.gameMsg = document.getElementById('game-message');
        this.endGameButtons = document.getElementById('end-game-buttons');
        // Restart Btn removed, using endGameButtons container

        this.mainMenu = document.getElementById('main-menu');
        this.helpModal = document.getElementById('help-modal');
        this.shopScreen = document.getElementById('shop-screen');
        this.partyScreen = document.getElementById('party-screen');
        this.stageSelectScreen = document.getElementById('stage-select-screen');

        // Pause Elements
        this.pauseBtn = document.getElementById('pause-btn');
        this.pauseOverlay = document.getElementById('pause-overlay');
        this.speedBtn = document.getElementById('speed-btn');

        this.gameSpeed = 1;

        this.running = false;
        this.paused = false;

        this.resetState();
    }

    resetState() {
        this.playerBase = new Base(CONSTANTS.TEAM_PLAYER);
        this.enemyBase = new Base(CONSTANTS.TEAM_ENEMY);
        this.playerUnits = [];
        this.enemyUnits = [];

        this.money = CONSTANTS.INITIAL_MONEY;
        this.moneyCap = CONSTANTS.BASE_MONEY_CAP;
        this.moneyTicker = 0;
        this.frame = 0;
        this.gameOver = false;
        this.enemySpawnSchedule = [];
    }

    init() {
        this.setupInputs();
        this.updateMainMenu();
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    updateMainMenu() {
        // Safe check in case element is missing
        const el = document.getElementById('menu-credits');
        if (el) el.textContent = this.saveManager.data.credits;
    }

    startLevel(index) {
        if (index >= CONSTANTS.LEVELS.length) {
            alert("Congratulations! All levels cleared.");
            this.openStageSelect();
            return;
        }

        this.currentLevelIndex = index;
        const levelData = CONSTANTS.LEVELS[index];

        this.resetState();
        this.enemyBase.maxHealth = levelData.enemyBaseHealth;
        this.enemyBase.health = levelData.enemyBaseHealth;
        this.enemySpawnSchedule = JSON.parse(JSON.stringify(levelData.spawnRates));

        this.running = true;
        this.paused = false;
        this.mainMenu.classList.add('hidden');
        this.stageSelectScreen.classList.add('hidden');
        this.msgOverlay.classList.add('hidden');
        this.pauseOverlay.classList.add('hidden');

        this.setupInGameUI();

        console.log(`Starting ${levelData.name}`);
    }

    openStageSelect() {
        this.stageSelectScreen.classList.remove('hidden');
        this.mainMenu.classList.add('hidden');
        this.msgOverlay.classList.add('hidden');

        const container = document.getElementById('stage-grid');
        container.innerHTML = '';

        CONSTANTS.LEVELS.forEach((level, index) => {
            const btn = document.createElement('button');
            const isLocked = index > this.saveManager.data.maxStage;

            btn.className = `stage-btn ${isLocked ? 'locked' : ''}`;
            btn.innerHTML = `
                <h3>STAGE ${index + 1}</h3>
                <div>${isLocked ? 'LOCKED' : level.name}</div>
            `;

            if (!isLocked) {
                btn.onclick = () => this.startLevel(index);
            }
            container.appendChild(btn);
        });
    }

    startGame() {
        this.openStageSelect();
    }

    nextLevel() {
        this.startLevel(this.currentLevelIndex + 1);
    }

    togglePause() {
        if (!this.running || this.gameOver) return;
        this.paused = !this.paused;
        if (this.paused) this.pauseOverlay.classList.remove('hidden');
        else this.pauseOverlay.classList.add('hidden');
    }

    exitToTitle() {
        location.reload();
    }

    toggleHelp(show) {
        if (show) this.helpModal.classList.remove('hidden');
        else this.helpModal.classList.add('hidden');
    }

    toggleSpeed() {
        this.gameSpeed = (this.gameSpeed % 3) + 1;
        if (this.speedBtn) this.speedBtn.textContent = 'x' + this.gameSpeed;
    }

    setupInputs() {
        // Main Menu Inputs
        const battleBtn = document.getElementById('battle-btn');
        if (battleBtn) battleBtn.onclick = () => this.startGame();

        const partyBtn = document.getElementById('party-btn');
        if (partyBtn) partyBtn.onclick = () => this.openParty();

        const shopBtn = document.getElementById('shop-btn');
        if (shopBtn) shopBtn.onclick = () => this.openShop();

        const helpBtn = document.getElementById('help-btn');
        if (helpBtn) helpBtn.onclick = () => this.toggleHelp(true);

        // Modal Inputs
        document.getElementById('close-help-btn').onclick = () => this.toggleHelp(false);
        document.getElementById('close-shop-btn').onclick = () => this.shopScreen.classList.add('hidden');
        document.getElementById('close-party-btn').onclick = () => this.partyScreen.classList.add('hidden');

        // In-game
        const upgBtn = document.getElementById('upgrade-energy-btn');
        if (upgBtn) upgBtn.onclick = () => this.upgradeWallet();

        // Restart Btn removed
        document.getElementById('close-stage-btn').onclick = () => {
            this.stageSelectScreen.classList.add('hidden');
            this.mainMenu.classList.remove('hidden');
        };

        if (this.pauseBtn) this.pauseBtn.onclick = () => this.togglePause();
        if (this.speedBtn) this.speedBtn.onclick = () => this.toggleSpeed();
        document.getElementById('resume-btn').onclick = () => this.togglePause();
        document.getElementById('exit-btn').onclick = () => this.exitToTitle();
    }

    setupInGameUI() {
        const unitContainer = document.getElementById('unit-selection');
        if (!unitContainer) return;

        unitContainer.innerHTML = ''; // Clear existing

        // Spawn Buttons for DECK only
        this.saveManager.data.deck.forEach(key => {
            const u = CONSTANTS.UNITS[key];
            const btn = document.createElement('button');
            btn.className = 'unit-btn';
            btn.innerHTML = `<span class="icon">${u.icon}</span><span class="cost">${u.cost}</span>`;
            btn.onclick = () => this.spawnPlayerUnit(key);
            btn.id = `btn-unit-${key}`;
            unitContainer.appendChild(btn);
        });
    }

    // SHOP LOGIC
    openShop() {
        this.shopScreen.classList.remove('hidden');
        this.renderShop();
    }

    renderShop() {
        document.getElementById('shop-credits').textContent = this.saveManager.data.credits;
        const container = document.getElementById('shop-container');
        container.innerHTML = '';

        Object.keys(CONSTANTS.UNITS).forEach(key => {
            const u = CONSTANTS.UNITS[key];
            const isUnlocked = this.saveManager.isUnlocked(key);
            const level = this.saveManager.getLevel(key);

            // CARD Element
            const card = document.createElement('div');
            card.className = `unit-card ${isUnlocked ? '' : 'locked'}`;

            // Content
            let btnHtml = '';
            if (!isUnlocked) {
                // UNLOCK
                const cost = 1000; // Unlock Cost hardcoded for now
                btnHtml = `<button class="neon-btn" onclick="window.game.tryUnlock('${key}', ${cost})">UNLOCK (1000)</button>`;
            } else {
                // UPGRADE
                const upgradeCost = level * 200;
                btnHtml = `<button class="neon-btn" onclick="window.game.tryUpgrade('${key}', ${upgradeCost})">LV UP (${upgradeCost})</button>`;
            }
            if (key === 'SOLDIER' && !isUnlocked) btnHtml = ''; // Soldier always unlocked logic fallback (though constructor handles it)

            card.innerHTML = `
                <div class="preview-box" style="color:${u.color}; border-color:${u.color}">${u.icon}</div>
                <h3>${u.name} (Lv.${level})</h3>
                <div class="upl-stats">
                    HP: ${(u.health * (1 + (level - 1) * 0.2)).toFixed(0)} <br>
                    DMG: ${(u.damage * (1 + (level - 1) * 0.2)).toFixed(0)}
                </div>
                ${btnHtml}
            `;
            container.appendChild(card);
        });
    }

    tryUnlock(key, cost) {
        if (this.saveManager.data.credits >= cost) {
            this.saveManager.addCredits(-cost);
            this.saveManager.unlockUnit(key);
            this.renderShop();
            this.updateMainMenu();
        } else {
            alert("Not enough credits!");
        }
    }

    tryUpgrade(key, cost) {
        if (this.saveManager.data.credits >= cost) {
            this.saveManager.addCredits(-cost);
            this.saveManager.upgradeUnit(key);
            this.renderShop();
            this.updateMainMenu();
        } else {
            alert("Not enough credits!");
        }
    }

    // PARTY LOGIC
    openParty() {
        this.partyScreen.classList.remove('hidden');
        this.renderParty();
    }

    renderParty() {
        const activeContainer = document.getElementById('active-deck');
        const collectionContainer = document.getElementById('collection-grid');

        activeContainer.innerHTML = '';
        collectionContainer.innerHTML = '';

        // Render Active
        // Fill slots
        for (let i = 0; i < 3; i++) {
            const key = this.saveManager.data.deck[i];
            if (key) {
                activeContainer.appendChild(this.createPartyCard(key, true));
            } else {
                const slot = document.createElement('div');
                slot.className = 'slot-placeholder';
                slot.textContent = 'EMPTY';
                activeContainer.appendChild(slot);
            }
        }

        // Render Collection (Unlocked only)
        this.saveManager.data.inventory.forEach(key => {
            if (!this.saveManager.isInDeck(key)) {
                collectionContainer.appendChild(this.createPartyCard(key, false));
            }
        });
    }

    createPartyCard(key, isActive) {
        const u = CONSTANTS.UNITS[key];
        const card = document.createElement('div');
        card.className = 'unit-card';
        card.innerHTML = `
             <div class="preview-box" style="color:${u.color}; border-color:${u.color}">${u.icon}</div>
             <h3>${u.name}</h3>
             <button class="neon-btn small">${isActive ? 'REMOVE' : 'ADD'}</button>
        `;
        card.onclick = (e) => {
            // Check if button clicked to avoid double trigger if needed, but here whole card click is fine or specific button
            if (e.target.tagName === 'BUTTON') {
                this.saveManager.toggleDeck(key);
                this.renderParty();
            }
        };
        return card;
    }

    upgradeWallet() {
        const cost = this.getUpgradeCost();
        if (this.money >= cost) {
            this.money -= cost;
            this.moneyCap += CONSTANTS.BASE_MONEY_CAP / 2;
            this.updateUpgradeUI();
        }
    }

    getUpgradeCost() {
        return Math.floor(this.moneyCap / 2);
    }

    updateUpgradeUI() {
        const cost = this.getUpgradeCost();
        document.getElementById('upgrade-cost').textContent = cost;
    }

    spawnPlayerUnit(key) {
        if (this.gameOver || !this.running || this.paused) return;
        const type = CONSTANTS.UNITS[key];
        if (this.money >= type.cost) {
            this.money -= type.cost;
            // Apply Upgrades
            const level = this.saveManager.getLevel(key);
            const multiplier = 1 + (level - 1) * 0.2; // 20% per level

            const unit = new Unit(type, CONSTANTS.TEAM_PLAYER);
            // BOOST STATS
            unit.maxHealth *= multiplier;
            unit.health = unit.maxHealth;
            unit.damage *= multiplier;

            this.playerUnits.push(unit);
        }
    }

    spawnEnemyUnit(key) {
        const type = CONSTANTS.UNITS[key];
        const unit = new Unit(type, CONSTANTS.TEAM_ENEMY);
        this.enemyUnits.push(unit);
    }

    loop() {
        requestAnimationFrame(this.loop);
        if (!this.running || this.gameOver) return;

        if (!this.paused) {
            for (let i = 0; i < this.gameSpeed; i++) {
                this.update();
                this.frame++;
            }
        }
        this.draw();
    }

    update() {
        // Money
        if (this.money < this.moneyCap) {
            this.money += 0.5;
            if (this.money > this.moneyCap) this.money = this.moneyCap;
        }

        // Enemy Spawning
        this.enemySpawnSchedule.forEach(sch => {
            if (this.frame >= sch.time) {
                if ((this.frame - sch.time) % sch.interval === 0) {
                    this.spawnEnemyUnit(sch.unit);
                }
            }
        });

        this.playerUnits.forEach(u => u.update(1, this.enemyUnits, this.enemyBase));
        this.enemyUnits.forEach(u => u.update(1, this.playerUnits, this.playerBase));

        this.playerUnits = this.playerUnits.filter(u => !u.dead);
        // Bounty Logic? (Simplified: Just level clear rewards for now)
        this.enemyUnits = this.enemyUnits.filter(u => !u.dead);

        if (this.playerBase.dead) {
            this.endGame(false);
        } else if (this.enemyBase.dead) {
            this.endGame(true);
        }

        this.updateUI();
    }

    updateUI() {
        this.energyFill.style.width = `${(this.money / this.moneyCap) * 100}%`;
        this.energyText.textContent = `${Math.floor(this.money)} / ${this.moneyCap}`;

        // Unit Button disable logic
        this.saveManager.data.deck.forEach(key => {
            const btn = document.getElementById(`btn-unit-${key}`);
            const cost = CONSTANTS.UNITS[key].cost;
            if (btn) btn.disabled = this.money < cost;
        });

        const upgCost = this.getUpgradeCost();
        document.getElementById('upgrade-energy-btn').disabled = this.money < upgCost;
        document.getElementById('upgrade-cost').textContent = upgCost;
    }

    draw() {
        this.renderer.clear();
        this.renderer.drawGround(CONSTANTS.GROUND_Y);
        this.renderer.drawBase(this.playerBase);
        this.renderer.drawBase(this.enemyBase);
        this.playerUnits.forEach(u => this.renderer.drawUnit(u));
        this.enemyUnits.forEach(u => this.renderer.drawUnit(u));

        // Draw Level Text
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`LEVEL ${this.currentLevelIndex + 1}`, CONSTANTS.CANVAS_WIDTH / 2 - 40, 30);
    }

    showVictoryScreen(allClear) {
        this.gameOver = true;
        this.msgOverlay.classList.remove('hidden');
        if (allClear) {
            this.gameMsg.textContent = "GAME CLEAR!";
            this.gameMsg.style.color = "#ffe600";

            this.endGameButtons.innerHTML = '';
            const titleBtn = document.createElement('button');
            titleBtn.className = 'neon-btn';
            titleBtn.textContent = 'タイトルへ戻る';
            titleBtn.onclick = () => location.reload();
            this.endGameButtons.appendChild(titleBtn);
        }
    }

    endGame(win) {
        this.gameOver = true;
        this.msgOverlay.classList.remove('hidden');
        this.endGameButtons.innerHTML = '';

        if (win) {
            this.gameMsg.textContent = "VICTORY";
            this.gameMsg.style.color = "#00f3ff";

            const reward = 300 * (this.currentLevelIndex + 1);
            this.saveManager.addCredits(reward);

            // Unlock Next
            if (this.currentLevelIndex >= this.saveManager.data.maxStage) {
                if (this.currentLevelIndex < CONSTANTS.LEVELS.length - 1) {
                    this.saveManager.unlockNextStage();
                }
            }

            // 1. Next Stage Button
            if (this.currentLevelIndex < CONSTANTS.LEVELS.length - 1) {
                const nextBtn = document.createElement('button');
                nextBtn.className = 'neon-btn';
                nextBtn.textContent = '次のステージへ';
                nextBtn.onclick = () => this.nextLevel();
                this.endGameButtons.appendChild(nextBtn);
            }

        } else {
            this.gameMsg.textContent = "DEFEAT";
            this.gameMsg.style.color = "#ff0055";
            this.saveManager.addCredits(50);
        }

        // 2. Retry Button
        const retryBtn = document.createElement('button');
        retryBtn.className = 'neon-btn';
        retryBtn.textContent = 'もう一度挑戦';
        retryBtn.onclick = () => this.startLevel(this.currentLevelIndex);
        this.endGameButtons.appendChild(retryBtn);

        // 3. Stage Select Button
        const stageBtn = document.createElement('button');
        stageBtn.className = 'neon-btn';
        stageBtn.textContent = 'ステージ選択へ戻る';
        stageBtn.onclick = () => this.openStageSelect();
        this.endGameButtons.appendChild(stageBtn);

        // 4. Title Button
        const titleBtn = document.createElement('button');
        titleBtn.className = 'neon-btn';
        titleBtn.textContent = 'タイトルへ戻る';
        titleBtn.onclick = () => this.exitToTitle();
        this.endGameButtons.appendChild(titleBtn);
    }
}
// GLOBAL ACCESS for HTML onlick
let gameInstance = null;
window.addEventListener('load', () => {
    window.game = new Game();
    window.game.init();
});
