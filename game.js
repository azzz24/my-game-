'use strict';

(() => {
  const canvas = document.querySelector('#game-canvas');
  const ctx = canvas.getContext('2d');
  const $ = (selector) => document.querySelector(selector);
  const ui = {
    coins: $('#coins'), lives: $('#lives'), wave: $('#wave'), shop: $('#tower-shop'),
    selection: $('#selection-panel'), towerCount: $('#tower-count'), start: $('#start-wave'),
    pause: $('#pause-button'), restart: $('#restart-button'), overlay: $('#game-overlay'),
    overlayTitle: $('#overlay-title'), overlayMessage: $('#overlay-message'),
    overlayEyebrow: $('#overlay-eyebrow'), gameOverAction: $('#game-over-action'),
    speed: $('#speed-button'), toast: $('#game-toast'),
    placementHint: $('#placement-hint'), battleStatus: $('#battle-status'),
    waveBadge: $('#wave-badge'), waveTitle: $('#wave-title'), waveSubtitle: $('#wave-subtitle'),
    nextWaveNumber: $('#next-wave-number'), nextWaveThreat: $('#next-wave-threat'),
    nextWaveNote: $('#next-wave-note'), threatBars: document.querySelectorAll('.threat-meter i')
  };

  const towersData = {
    fire: {
      name: 'Ember Spire', element: 'Fire', icon: '♨', cost: 55, damage: 17, range: 142, cooldown: .78,
      color: '#f08b54', description: 'Burn passive · Damage over time',
      passive: 'Burning hits deal 4 damage per second for 2 seconds.',
      upgrades: [
        { name: 'Kindled Core', damageScale: 1.14, description: 'Attack damage +14%.' },
        { name: 'Blazing Reach', rangeAdd: 12, description: 'Attack range +12.' },
        { name: 'Solar Flare', special: 'flare', rangeAdd: 12, description: 'Unlock a fiery splash attack with a 58px blast radius.' },
        { name: 'Hotter Cinders', burnScale: 1.5, description: 'Burn damage +50%.' },
        { name: 'Inferno Focus', damageScale: 1.24, description: 'Attack damage +24%.' }
      ],
      special: { name: 'Solar Flare', cooldown: 5.5, multiplier: 1.65, radius: 58, color: '#ff8b38' }
    },
    water: {
      name: 'Tide Shrine', element: 'Water', icon: '◉', cost: 60, damage: 12, range: 136, cooldown: .7,
      color: '#63c9e6', description: 'Slow passive · Control the lane',
      passive: 'Water hits slow enemies by 28% for 1.3 seconds.',
      upgrades: [
        { name: 'Current Flow', cooldownScale: .9, description: 'Attack speed +11%.' },
        { name: 'Deep Pool', damageScale: 1.16, description: 'Attack damage +16%.' },
        { name: 'Tidal Pulse', special: 'pulse', rangeAdd: 12, description: 'Unlock a broad water wave with a 72px splash radius.' },
        { name: 'Undertow', slowAdd: .16, slowDurationAdd: .7, description: 'Slow becomes stronger and lasts longer.' },
        { name: 'Crashing Wave', damageScale: 1.25, description: 'Attack damage +25%.' }
      ],
      special: { name: 'Tidal Pulse', cooldown: 5.8, multiplier: 1.4, radius: 72, color: '#8de8f4' }
    },
    earth: {
      name: 'Stoneheart', element: 'Earth', icon: '⬡', cost: 65, damage: 25, range: 122, cooldown: 1.25,
      color: '#c9a16a', description: 'Rock passive · Grows stronger each wave',
      passive: 'Gain 4% damage per wave since placement, up to 20%.',
      upgrades: [
        { name: 'Granite Edge', damageScale: 1.18, description: 'Attack damage +18%.' },
        { name: 'Fault Finder', rangeAdd: 14, description: 'Attack range +14.' },
        { name: 'Seismic Break', special: 'quake', rangeAdd: 12, description: 'Unlock a ground-shaking blast with an 82px radius.' },
        { name: 'Heavy Strata', cooldownScale: .9, description: 'Attack speed +11%.' },
        { name: 'Deep Bedrock', damageScale: 1.3, description: 'Attack damage +30%.' }
      ],
      special: { name: 'Seismic Break', cooldown: 6.2, multiplier: 1.85, radius: 82, color: '#e0b36f' }
    },
    wind: {
      name: 'Gale Monolith', element: 'Wind', icon: '〰', cost: 60, damage: 14, range: 150, cooldown: .58,
      color: '#9dde9a', description: 'Poison passive · Lingering damage',
      passive: 'Wind hits poison enemies for 3 damage per second for 2.5 seconds.',
      upgrades: [
        { name: 'Swift Draft', cooldownScale: .88, description: 'Attack speed +14%.' },
        { name: 'Crosswind', rangeAdd: 12, description: 'Attack range +12.' },
        { name: 'Cyclone Ring', special: 'cyclone', rangeAdd: 12, description: 'Unlock a swirling poison storm with a 68px radius.' },
        { name: 'Virulent Air', poisonScale: 1.5, description: 'Poison damage +50%.' },
        { name: 'Sky Rend', damageScale: 1.28, description: 'Attack damage +28%.' }
      ],
      special: { name: 'Cyclone Ring', cooldown: 5.4, multiplier: 1.5, radius: 68, color: '#a8edaa' }
    },
    farm: {
      name: 'Sunseed Farm', element: 'Farm', icon: '♧', cost: 20, color: '#d8bd72',
      description: 'Earns gold after every cleared wave · Max 3',
      income: [8, 16, 28, 44, 65],
      upgrades: [
        { name: 'Seedling Beds', description: 'Expands the farm with lively crop beds and raises income to 16 gold per wave.' },
        { name: 'Granary Silo', description: 'Builds a working grain silo and raises income to 28 gold per wave.' },
        { name: 'Windmill', description: 'Adds a spinning windmill and raises income to 44 gold per wave.' },
        { name: 'Golden Harvest', description: 'Turns the cottage and fields golden, raising income to 65 gold per wave.' }
      ]
    }
  };
  const towerUpgradeCosts = [35, 50, 70, 95, 125];
  const farmUpgradeCosts = [25, 40, 60, 85];
  const maxFarms = 3;
  const path = [
    { x: -28, y: 120 }, { x: 180, y: 120 }, { x: 180, y: 300 },
    { x: 390, y: 300 }, { x: 390, y: 140 }, { x: 630, y: 140 },
    { x: 630, y: 430 }, { x: 820, y: 430 }, { x: 820, y: 250 },
    { x: 1030, y: 250 }
  ];
  const state = {
    coins: 150, lives: 20, wave: 0, towers: [], enemies: [], projectiles: [], effects: [], particles: [], combatText: [],
    selectedBuild: null, selectedTower: null, mouse: { x: -100, y: -100 },
    active: false, paused: false, gameOver: false,
    spawnQueue: [], spawnTimer: 0, breakTimer: 0,
    lastTime: 0, nextEnemyId: 0, hoverTower: null, hoverEnemy: null, uiTimer: 0,
    visualTime: 0, speed: 1, toastTimer: 0, shake: 0
  };

  function showToast(message, kind = 'warning') {
    ui.toast.textContent = message;
    ui.toast.className = `game-toast ${kind}`;
    state.toastTimer = 1.8;
  }

  function drawHeatHaze() {
    const shimmer = Math.sin(state.visualTime * 2.2);
    const hazeSources = [[83, 309, 48], [293, 492, 52], [520, 522, 43], [928, 356, 49], [921, 548, 62]];
    for (const [x, y, radius] of hazeSources) {
      if (isNearPath(x, y, 65)) continue;
      ctx.globalAlpha = .06 + (Math.sin(state.visualTime * 1.7 + x) + 1) * .025;
      const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius * 1.8);
      gradient.addColorStop(0, '#ff7042');
      gradient.addColorStop(1, '#ff704200');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x + shimmer * 2, y, radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function hideToast() {
    ui.toast.classList.add('hidden');
    state.toastTimer = 0;
  }

  function addParticles(x, y, color, count = 7, strength = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (35 + Math.random() * 110) * strength;
      state.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 16,
        gravity: 42, life: .24 + Math.random() * .28, maxLife: .52,
        size: 2 + Math.random() * 3, color, square: true
      });
    }
    if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
  }

  function addCombatText(x, y, text, color, strong = false) {
    state.combatText.push({
      x, y, text, color, life: .72, maxLife: .72, vy: strong ? -34 : -24,
      strong
    });
    if (state.combatText.length > 44) state.combatText.shift();
  }

  function getUnitData(unit) {
    return towersData[unit.type];
  }

  function getTowerDamage(tower) {
    if (tower.type === 'farm') return 0;
    const waveBonus = tower.type === 'earth'
      ? Math.min(.2, Math.max(0, state.wave - tower.placedWave) * .04)
      : 0;
    return tower.damage * (1 + waveBonus);
  }

  function renderShop() {
    ui.shop.innerHTML = '';
    Object.entries(towersData).forEach(([type, tower]) => {
      const farmCount = state.towers.filter((item) => item.type === 'farm').length;
      const farmLimitReached = type === 'farm' && farmCount >= maxFarms;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `tower-card${state.selectedBuild === type ? ' selected' : ''}${state.coins < tower.cost || farmLimitReached ? ' unaffordable' : ''}`;
      button.setAttribute('aria-label', type === 'farm'
        ? `Select farm, costs ${tower.cost} gold, ${farmCount} of ${maxFarms} placed`
        : `Select ${tower.element} tower, costs ${tower.cost} coins`);
      button.innerHTML = `<span class="tower-art ${type}">${tower.icon}</span><span class="tower-card-copy"><strong>${tower.element} · ${tower.name}</strong><small>${tower.description}</small></span><span class="tower-price">${farmLimitReached ? 'MAX 3' : `◈ ${tower.cost}`}</span>`;
      button.addEventListener('click', () => {
        if (state.gameOver) return;
        if (farmLimitReached) {
          showToast(`You can place up to ${maxFarms} farms.`);
          return;
        }
        if (state.coins < tower.cost) {
          showToast(`Need ${tower.cost - state.coins} more gold for ${tower.element}.`);
          return;
        }
        state.selectedBuild = state.selectedBuild === type ? null : type;
        state.selectedTower = null;
        renderShop();
        renderSelection();
        ui.placementHint.classList.toggle('hidden', !state.selectedBuild);
        canvas.style.cursor = state.selectedBuild ? 'crosshair' : 'default';
        if (state.selectedBuild) showToast(`${tower.element} selected · click open ground · Esc to cancel`, 'success');
        else hideToast();
      });
      ui.shop.append(button);
    });
  }

  function renderSelection() {
    const tower = state.towers.find((item) => item.id === state.selectedTower);
    if (!tower) {
      ui.selection.innerHTML = '<div class="selection-empty"><span class="empty-target">⌖</span><strong>No tower selected</strong><span>Build a tower or select one on the map to see its details.</span></div>';
      return;
    }
    const data = getUnitData(tower);
    const maxed = tower.upgradeCount >= data.upgrades.length;
    const nextUpgrade = data.upgrades[tower.upgradeCount];
    const isFarm = tower.type === 'farm';
    const upgradeCost = isFarm ? farmUpgradeCosts[tower.upgradeCount] : towerUpgradeCosts[tower.upgradeCount];
    if (isFarm) {
      const income = data.income[tower.upgradeCount];
      ui.selection.innerHTML = `<div class="selected-tower-head"><span class="tower-art farm">${data.icon}</span><span><strong>${data.element} · ${data.name}</strong><small>UPGRADE ${tower.upgradeCount}/4 · ${income} GOLD PER WAVE</small></span></div>
        <div class="element-detail passive-detail"><strong>HARVEST INCOME</strong><span>Earns ${income} gold when each wave is cleared. ${state.towers.filter((item) => item.type === 'farm').length}/${maxFarms} farms placed.</span></div>
        <div class="element-detail next-upgrade"><strong>${maxed ? 'GOLDEN HARVEST COMPLETE' : `NEXT: ${nextUpgrade.name}`}</strong><span>${maxed ? 'This farm has reached its full income and appearance.' : nextUpgrade.description}</span></div>
        <button class="upgrade-button" type="button" ${maxed || state.coins < upgradeCost ? 'disabled' : ''}><span>${maxed ? 'ALL UPGRADES COMPLETE' : `⬆ UPGRADE ${tower.upgradeCount + 1}/4`}</span><span>${maxed ? '★' : `◈ ${upgradeCost}`}</span></button>
        <button class="sell-button" type="button">Sell farm · +${Math.floor(data.cost * .6)} ◈</button>`;
      ui.selection.querySelector('.upgrade-button').addEventListener('click', upgradeSelected);
      ui.selection.querySelector('.sell-button').addEventListener('click', sellSelected);
      return;
    }
    const specialInfo = tower.specialUnlocked
      ? `<div class="element-detail special-detail"><strong>✦ ${data.special.name} · AOE ${data.special.radius}px</strong><span>${tower.specialTimer > 0 ? `Next burst in ${tower.specialTimer.toFixed(1)}s` : 'Special attack charged and ready.'}</span></div>`
      : `<div class="element-detail next-upgrade"><strong>UPGRADE ${tower.upgradeCount + 1}${tower.upgradeCount === 1 ? ' · NEW ATTACK' : ''}: ${nextUpgrade.name}</strong><span>${nextUpgrade.description}</span></div>`;
    const passiveValue = tower.type === 'earth'
      ? `${Math.round(tower.waveBonus * 100)}% wave bonus · max 20%`
      : data.passive;
    ui.selection.innerHTML = `<div class="selected-tower-head"><span class="tower-art ${tower.type}">${data.icon}</span><span><strong>${data.element} · ${data.name}</strong><small>UPGRADE ${tower.upgradeCount}/5${tower.type === 'earth' ? ` · PLACED WAVE ${tower.placedWave + 1}` : ''}</small></span></div>
      <div class="element-detail passive-detail"><strong>${data.element} PASSIVE</strong><span>${passiveValue}</span></div>
      <div class="tower-stats"><span>Damage<strong>${Math.round(getTowerDamage(tower))}</strong></span><span>Range<strong>${Math.round(tower.range)}</strong></span><span>${tower.specialUnlocked ? 'AoE' : 'Fire rate'}<strong>${tower.specialUnlocked ? `${data.special.radius}px` : `${(1 / tower.cooldown).toFixed(1)}/s`}</strong></span></div>
      ${specialInfo}
      <button class="upgrade-button" type="button" ${maxed || state.coins < upgradeCost ? 'disabled' : ''}><span>${maxed ? 'ALL UPGRADES COMPLETE' : `⬆ UPGRADE ${tower.upgradeCount + 1}/5`}</span><span>${maxed ? '★' : `◈ ${upgradeCost}`}</span></button>
      <button class="sell-button" type="button">Sell tower · +${Math.floor(data.cost * .6)} ◈</button>`;
    ui.selection.querySelector('.upgrade-button').addEventListener('click', upgradeSelected);
    ui.selection.querySelector('.sell-button').addEventListener('click', sellSelected);
  }

  function refreshUI() {
    ui.coins.textContent = state.coins;
    ui.lives.textContent = state.lives;
    ui.wave.textContent = state.wave;
    const farmCount = state.towers.filter((tower) => tower.type === 'farm').length;
    ui.towerCount.textContent = `${state.towers.length} BUILT · ${farmCount}/${maxFarms} FARMS`;
    renderShop();
    renderSelection();
    ui.start.disabled = state.active || state.gameOver || state.paused;
    ui.start.innerHTML = state.wave === 0 ? 'START WAVE <span>→</span>' : 'START NEXT WAVE <span>→</span>';
    ui.pause.textContent = state.paused ? '▶' : 'Ⅱ';
    ui.pause.setAttribute('aria-label', state.paused ? 'Resume game' : 'Pause game');
    ui.speed.textContent = `${state.speed}×`;
    ui.speed.setAttribute('aria-label', `Game speed ${state.speed}x`);
    ui.speed.classList.toggle('active', state.speed > 1);
    ui.battleStatus.textContent = state.paused ? 'BATTLE PAUSED' : state.active ? `WAVE ${state.wave} IN PROGRESS` : state.gameOver ? 'THE KEEP HAS FALLEN' : 'YOUR REALM IS QUIET';
    updateWaveIntel();
  }

  function updateWaveIntel() {
    const next = state.wave + 1;
    const threat = Math.min(5, Math.ceil(next / 2));
    ui.nextWaveNumber.textContent = `WAVE ${next}`;
    ui.nextWaveThreat.textContent = next % 5 === 0 ? 'BOSS INCOMING' : ['LOW THREAT', 'GUARDED', 'MODERATE', 'HIGH THREAT', 'SEVERE'][threat - 1];
    ui.nextWaveNote.textContent = next % 5 === 0 ? 'A warlord leads this wave. Prepare your strongest defences.' : `A raiding party of ${5 + next * 2} enemies is approaching.`;
    ui.threatBars.forEach((bar, index) => bar.classList.toggle('active', index < threat));
    ui.waveBadge.textContent = state.wave ? `W${state.wave}` : '—';
    ui.waveTitle.textContent = state.active ? `Wave ${state.wave} is underway` : state.wave ? `Wave ${state.wave} cleared` : 'Ready for the first wave';
    ui.waveSubtitle.textContent = state.active
      ? `${state.spawnQueue.length + state.enemies.length} enemies remain on the field.`
      : state.breakTimer > 0 ? `Next wave begins in ${Math.ceil(state.breakTimer)}s · you can start early.`
        : state.wave ? 'Your defences held. Take a moment to prepare.' : 'The trail is clear. Prepare your defences.';
  }

  function startWave() {
    if (state.active || state.gameOver || state.paused) return;
    state.wave += 1;
    state.active = true;
    state.breakTimer = 0;
    state.shake = Math.max(state.shake, .16);
    const count = 5 + state.wave * 2;
    const waveScale = 1 + (state.wave - 1) * .16;
    state.spawnQueue = [];
    for (let i = 0; i < count; i += 1) {
      let type = 'normal';
      if (state.wave % 5 === 0 && i === count - 1) type = 'boss';
      else if (state.wave >= 3 && i % 7 === 5) type = 'armoured';
      else if (state.wave >= 2 && i % 4 === 3) type = 'fast';
      state.spawnQueue.push({ type, scale: waveScale });
    }
    state.spawnTimer = .2;
    refreshUI();
    showToast(state.wave % 5 === 0 ? `WAVE ${state.wave} · BOSS INCOMING` : `WAVE ${state.wave} · HOLD THE CALDERA`, 'warning');
  }

  const enemyData = {
    normal: { health: 48, speed: 49, reward: 8, radius: 11, color: '#d58a66', armor: 0 },
    fast: { health: 29, speed: 88, reward: 9, radius: 9, color: '#e2c36d', armor: 0 },
    armoured: { health: 112, speed: 34, reward: 16, radius: 13, color: '#8a9b91', armor: .12 },
    boss: { health: 690, speed: 25, reward: 80, radius: 20, color: '#b86660', armor: .18 }
  };

  function spawnEnemy(item) {
    const base = enemyData[item.type];
    const scale = item.scale;
    const health = base.health * scale;
    state.enemies.push({
      id: state.nextEnemyId++, type: item.type, x: path[0].x, y: path[0].y,
      segment: 0, progress: 0, health, maxHealth: health, speed: base.speed * (1 + (scale - 1) * .18),
      reward: base.reward + Math.floor((state.wave - 1) * .45), radius: base.radius, armor: base.armor,
      slow: 0, slowTimer: 0, hitFlash: 0
    });
  }

  function upgradeSelected() {
    const tower = state.towers.find((item) => item.id === state.selectedTower);
    if (!tower) return;
    const data = towersData[tower.type];
    if (tower.upgradeCount >= data.upgrades.length) return;
    const upgrade = data.upgrades[tower.upgradeCount];
    const cost = tower.type === 'farm' ? farmUpgradeCosts[tower.upgradeCount] : towerUpgradeCosts[tower.upgradeCount];
    if (state.coins < cost) {
      showToast(`Need ${cost - state.coins} more gold to upgrade this unit.`);
      return;
    }
    state.coins -= cost;
    tower.upgradeCount += 1;
    if (tower.type !== 'farm') {
      if (upgrade.damageScale) tower.damage *= upgrade.damageScale;
      if (upgrade.rangeAdd) tower.range += upgrade.rangeAdd;
      if (upgrade.cooldownScale) tower.cooldown *= upgrade.cooldownScale;
      if (upgrade.burnScale) tower.burnDamage *= upgrade.burnScale;
      if (upgrade.slowAdd) tower.slow = Math.min(.78, tower.slow + upgrade.slowAdd);
      if (upgrade.slowDurationAdd) tower.slowDuration += upgrade.slowDurationAdd;
      if (upgrade.poisonScale) tower.poisonDamage *= upgrade.poisonScale;
      if (upgrade.special) {
        tower.specialUnlocked = true;
        tower.specialTimer = .7;
      }
    }
    refreshUI();
    showToast(`${data.element} upgrade ${tower.upgradeCount}/${data.upgrades.length} · ${upgrade.name}`, 'success');
  }

  function sellSelected() {
    const index = state.towers.findIndex((tower) => tower.id === state.selectedTower);
    if (index < 0) return;
    const refund = Math.floor(towersData[state.towers[index].type].cost * .6);
    state.coins += refund;
    state.towers.splice(index, 1);
    state.selectedTower = null;
    refreshUI();
    showToast(`Tower sold · +${refund} gold`, 'success');
  }

  function worldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  }

  function distanceToSegment(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq)) : 0;
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function canPlace(x, y) {
    if (x < 27 || x > canvas.width - 27 || y < 27 || y > canvas.height - 27) return false;
    for (let i = 0; i < path.length - 1; i += 1) {
      if (distanceToSegment({ x, y }, path[i], path[i + 1]) < 39) return false;
    }
    return !state.towers.some((tower) => Math.hypot(tower.x - x, tower.y - y) < 43);
  }

  function onCanvasClick(event) {
    const point = worldPoint(event);
    if (state.selectedBuild && !state.gameOver) {
      const selectedType = state.selectedBuild;
      const data = towersData[selectedType];
      if (selectedType === 'farm' && state.towers.filter((tower) => tower.type === 'farm').length >= maxFarms) {
        showToast(`You can place up to ${maxFarms} farms.`);
        state.selectedBuild = null;
        renderShop();
        return;
      }
      if (state.coins < data.cost) {
        showToast(`Need ${data.cost - state.coins} more gold for ${data.element}.`);
        return;
      }
      if (!canPlace(point.x, point.y)) {
        showToast('That spot is blocked. Try open ground away from the trail.');
        return;
      }
      if (state.coins >= data.cost) {
        state.coins -= data.cost;
        const tower = {
          id: `${Date.now()}-${Math.random()}`, type: selectedType, x: point.x, y: point.y,
            damage: data.damage, range: data.range, cooldown: data.cooldown, timer: .2,
            upgradeCount: 0, placedWave: state.wave, waveBonus: 0,
            burnDamage: data.element === 'Fire' ? 4 : 0, burnDuration: data.element === 'Fire' ? 2 : 0,
            slow: data.element === 'Water' ? .28 : 0, slowDuration: data.element === 'Water' ? 1.3 : 0,
            poisonDamage: data.element === 'Wind' ? 3 : 0, poisonDuration: data.element === 'Wind' ? 2.5 : 0,
            specialUnlocked: false, specialTimer: 0, attackTimer: 0,
            attackKind: null, aimX: 1, aimY: 0
        };
        state.towers.push(tower);
        state.selectedTower = tower.id;
        state.selectedBuild = null;
        state.hoverTower = tower.id;
        ui.placementHint.classList.add('hidden');
        canvas.style.cursor = 'default';
        refreshUI();
        showToast(selectedType === 'farm'
          ? 'Sunseed Farm placed · earns gold after cleared waves'
          : `${data.element} tower placed · press U to upgrade`, 'success');
      }
      return;
    }
    const clickedTower = [...state.towers].reverse().find((tower) => Math.hypot(tower.x - point.x, tower.y - point.y) < 36);
    state.selectedTower = clickedTower ? clickedTower.id : null;
    refreshUI();
  }

  function moveEnemy(enemy, distance) {
    let remaining = distance;
    while (remaining > 0 && enemy.segment < path.length - 1) {
      const start = path[enemy.segment];
      const end = path[enemy.segment + 1];
      const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
      const available = segmentLength * (1 - enemy.progress);
      const moved = Math.min(remaining, available);
      enemy.progress += moved / segmentLength;
      remaining -= moved;
      enemy.x = start.x + (end.x - start.x) * enemy.progress;
      enemy.y = start.y + (end.y - start.y) * enemy.progress;
      if (enemy.progress >= 1) {
        enemy.segment += 1;
        enemy.progress = 0;
      }
    }
    return enemy.segment >= path.length - 1;
  }

  function damageEnemy(enemy, damage, slow = 0, options = {}) {
    const actualDamage = damage * (1 - enemy.armor);
    enemy.health -= actualDamage;
    if (!options.silent) enemy.hitFlash = .09;
    if (!options.silent && actualDamage >= 5) {
      addParticles(enemy.x, enemy.y, options.burnDamage ? '#ff9a4c' : '#f2d9ae', 3, .45);
      addCombatText(enemy.x, enemy.y - enemy.radius, `-${Math.round(actualDamage)}`, options.burnDamage ? '#ffb56e' : '#fff0d4');
    }
    if (slow) {
      enemy.slow = Math.max(enemy.slow, slow);
      enemy.slowTimer = Math.max(enemy.slowTimer, options.slowDuration || 1.15);
    }
    if (options.poisonDamage) {
      enemy.poisonDamage = Math.max(enemy.poisonDamage || 0, options.poisonDamage);
      enemy.poisonTimer = Math.max(enemy.poisonTimer || 0, options.poisonDuration || 2.5);
    }
    if (options.burnDamage) {
      enemy.burnDamage = Math.max(enemy.burnDamage || 0, options.burnDamage);
      enemy.burnTimer = Math.max(enemy.burnTimer || 0, options.burnDuration || 2);
    }
    if (options.stun) {
      enemy.stunTimer = Math.max(enemy.stunTimer || 0, options.stun);
    }
    if (enemy.health <= 0) {
      state.coins += enemy.reward;
      addParticles(enemy.x, enemy.y, enemy.type === 'boss' ? '#f5bc63' : '#e5c28a', enemy.type === 'boss' ? 28 : 12, enemy.type === 'boss' ? 1.8 : 1);
      addCombatText(enemy.x, enemy.y - enemy.radius * 1.7, `+${enemy.reward}g`, '#f4d17c', true);
      if (enemy.type === 'boss') state.shake = Math.max(state.shake, .32);
      state.effects.push({ x: enemy.x, y: enemy.y, radius: enemy.radius, life: .34, maxLife: .34, color: '#d9e59c' });
      return true;
    }
    return false;
  }

  function updateTowers(dt) {
    for (const tower of state.towers) {
      if (tower.type === 'farm') continue;
      const data = getUnitData(tower);
      tower.timer -= dt;
      if (tower.specialUnlocked) tower.specialTimer -= dt;
      tower.attackTimer = Math.max(0, (tower.attackTimer || 0) - dt);
      tower.waveBonus = tower.type === 'earth'
        ? Math.min(.2, Math.max(0, state.wave - tower.placedWave) * .04)
        : 0;
      const target = state.enemies.filter((enemy) => Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.range)
        .sort((a, b) => b.segment - a.segment || b.progress - a.progress)[0];
      if (!target) continue;
      const aimLength = Math.hypot(target.x - tower.x, target.y - tower.y) || 1;
      tower.aimX = (target.x - tower.x) / aimLength;
      tower.aimY = (target.y - tower.y) / aimLength;
      if (tower.specialUnlocked && tower.specialTimer <= 0) {
        tower.attackTimer = tower.type === 'fire' ? .92 : .52;
        tower.attackKind = 'special';
        fireElementalSpecial(tower, target);
        tower.specialTimer = data.special.cooldown;
        continue;
      }
      if (tower.timer > 0) continue;
      tower.timer = tower.cooldown;
      tower.attackTimer = .28;
      tower.attackKind = 'attack';
      state.projectiles.push({
        x: tower.x, y: tower.y, previousX: tower.x, previousY: tower.y, targetId: target.id, damage: getTowerDamage(tower), speed: 440,
        angle: Math.atan2(target.y - tower.y, target.x - tower.x),
        color: data.color, element: tower.type, slow: tower.slow,
        slowDuration: tower.slowDuration, poisonDamage: tower.poisonDamage,
        poisonDuration: tower.poisonDuration, burnDamage: tower.burnDamage,
        burnDuration: tower.burnDuration, radius: 4
      });
    }
  }

  function fireElementalSpecial(tower, target) {
    const data = towersData[tower.type];
    const special = data.special;
    const center = { x: target.x, y: target.y };
    for (const enemy of [...state.enemies]) {
      if (Math.hypot(enemy.x - center.x, enemy.y - center.y) > special.radius) continue;
      const options = {
        slowDuration: tower.slowDuration * 1.5,
        poisonDamage: tower.type === 'wind' ? tower.poisonDamage * 2 : 0,
        poisonDuration: tower.poisonDuration * 1.5,
        burnDamage: tower.type === 'fire' ? tower.burnDamage * 2 : 0,
        burnDuration: tower.burnDuration * 1.5
      };
      const slow = tower.type === 'water' ? Math.min(.8, tower.slow + .2) : 0;
      if (damageEnemy(enemy, getTowerDamage(tower) * special.multiplier, slow, options)) {
        state.enemies = state.enemies.filter((item) => item.id !== enemy.id);
      }
    }
    const fireSpecial = tower.type === 'fire';
    state.effects.push({
      x: center.x, y: center.y, radius: special.radius,
      life: fireSpecial ? .92 : .48, maxLife: fireSpecial ? .92 : .48,
      color: special.color, label: special.name, kind: fireSpecial ? 'fireSpecial' : tower.type
    });
    if (fireSpecial) {
      for (let i = 0; i < 22; i += 1) {
        const angle = (i / 22) * Math.PI * 2;
        const distance = special.radius * (.45 + (i % 4) * .1);
        state.particles.push({
          x: center.x + Math.cos(angle) * distance,
          y: center.y + Math.sin(angle) * distance * .62,
          vx: Math.cos(angle) * (22 + i % 5 * 9),
          vy: -32 - (i % 4) * 13,
          gravity: -8, life: .38 + (i % 4) * .08, maxLife: .62,
          size: 2 + i % 3, color: i % 3 ? '#ffb34e' : '#fff0a5', square: true
        });
      }
      if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
    } else {
      addParticles(center.x, center.y, special.color, 34, 1.8);
    }
    addCombatText(center.x, center.y - 20, data.special.name.toUpperCase(), special.color, true);
    state.shake = Math.max(state.shake, tower.type === 'earth' ? .28 : .18);
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const projectile = state.projectiles[i];
      if (projectile.beam) {
        projectile.life -= dt;
        if (projectile.life <= 0) state.projectiles.splice(i, 1);
        continue;
      }
      const target = state.enemies.find((enemy) => enemy.id === projectile.targetId);
      if (!target) {
        state.projectiles.splice(i, 1);
        continue;
      }
      const dx = target.x - projectile.x;
      const dy = target.y - projectile.y;
      const distance = Math.hypot(dx, dy);
      const step = projectile.speed * dt;
      if (distance <= step + target.radius) {
        addParticles(target.x, target.y, projectile.color, 6, .7);
        if (projectile.element === 'fire') {
          state.effects.push({
            x: target.x, y: target.y, radius: 17, life: .24, maxLife: .24,
            color: '#ffb54e', kind: 'fireImpact'
          });
        }
        if (projectile.splash) {
          for (const enemy of [...state.enemies]) {
            if (Math.hypot(enemy.x - target.x, enemy.y - target.y) <= projectile.splash && damageEnemy(enemy, projectile.damage)) {
              state.enemies = state.enemies.filter((item) => item.id !== enemy.id);
            }
          }
          state.effects.push({ x: target.x, y: target.y, radius: projectile.splash, life: .25, maxLife: .25, color: '#e7aa68' });
        } else if (damageEnemy(target, projectile.damage, projectile.slow, {
          slowDuration: projectile.slowDuration,
          poisonDamage: projectile.poisonDamage,
          poisonDuration: projectile.poisonDuration,
          burnDamage: projectile.burnDamage,
          burnDuration: projectile.burnDuration
        })) {
          state.enemies = state.enemies.filter((enemy) => enemy.id !== target.id);
        }
        state.projectiles.splice(i, 1);
      } else {
        projectile.previousX = projectile.x;
        projectile.previousY = projectile.y;
        projectile.angle = Math.atan2(dy, dx);
        projectile.x += dx / distance * step;
        projectile.y += dy / distance * step;
      }
    }
  }

  function update(dt) {
    if (state.paused || state.gameOver) return;
    const previousCoins = state.coins;
    const previousLives = state.lives;
    if (state.active) {
      state.spawnTimer -= dt;
      if (state.spawnQueue.length && state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = Math.max(.36, .86 - state.wave * .018);
      }
      for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
        const enemy = state.enemies[i];
        enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
        enemy.slowTimer -= dt;
        if (enemy.slowTimer <= 0) enemy.slow = 0;
        enemy.stunTimer = Math.max(0, (enemy.stunTimer || 0) - dt);
        if (enemy.poisonTimer > 0) {
          enemy.poisonTimer -= dt;
          if (damageEnemy(enemy, enemy.poisonDamage * dt, 0, { silent: true })) {
            state.enemies.splice(i, 1);
            continue;
          }
        }
        if (enemy.burnTimer > 0) {
          enemy.burnTimer -= dt;
          if (damageEnemy(enemy, enemy.burnDamage * dt, 0, { silent: true })) {
            state.enemies.splice(i, 1);
            continue;
          }
        }
        if (enemy.stunTimer <= 0 && moveEnemy(enemy, enemy.speed * (1 - enemy.slow) * dt)) {
          state.enemies.splice(i, 1);
          state.lives -= 1;
          if (state.lives <= 0) endGame();
        }
      }
      if (state.gameOver) return;
      updateTowers(dt);
      updateProjectiles(dt);
      if (state.active && !state.spawnQueue.length && !state.enemies.length) {
        state.active = false;
        const farmIncome = state.towers
          .filter((tower) => tower.type === 'farm')
          .reduce((total, farm) => total + towersData.farm.income[farm.upgradeCount], 0);
        const waveReward = 15 + state.wave * 2;
        state.coins += waveReward + farmIncome;
        state.breakTimer = 5;
        refreshUI();
        showToast(`WAVE ${state.wave} CLEARED · +${waveReward + farmIncome} GOLD${farmIncome ? ` · FARMS +${farmIncome}` : ''}`, 'success');
      }
    } else if (state.wave && state.breakTimer > 0) {
      state.breakTimer = Math.max(0, state.breakTimer - dt);
      if (state.breakTimer === 0) startWave();
    }
    state.visualTime += dt;
    state.shake = Math.max(0, state.shake - dt);
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) hideToast();
    }
    for (let i = state.effects.length - 1; i >= 0; i -= 1) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
      particle.vx *= Math.max(0, 1 - dt * 1.8);
      if (particle.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.combatText.length - 1; i >= 0; i -= 1) {
      const text = state.combatText[i];
      text.life -= dt;
      text.y += text.vy * dt;
      if (text.life <= 0) state.combatText.splice(i, 1);
    }
    if (state.coins !== previousCoins || state.lives !== previousLives) refreshUI();
    state.uiTimer += dt;
    if (state.uiTimer >= .5) {
      state.uiTimer = 0;
      updateWaveIntel();
    }
  }

  function endGame() {
    state.gameOver = true;
    state.active = false;
    ui.overlay.classList.remove('hidden');
    ui.overlayEyebrow.textContent = 'THE PASS HAS FALLEN';
    ui.overlayTitle.textContent = 'Your realm needs you.';
    ui.overlayMessage.textContent = `You reached wave ${state.wave}. Rally your defences and try again.`;
    refreshUI();
  }

  function drawBackground() {
    const ground = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    ground.addColorStop(0, '#393334');
    ground.addColorStop(.5, '#302d30');
    ground.addColorStop(1, '#28292d');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawBasaltTiles();
    drawVolcanicHorizon();
    drawMagmaPools();
    drawGroundDetails();
    drawPath();
    drawHeatHaze();
    drawVolcanicEmbers();
  }

  function isNearPath(x, y, padding = 50) {
    for (let i = 0; i < path.length - 1; i += 1) {
      if (distanceToSegment({ x, y }, path[i], path[i + 1]) < padding) return true;
    }
    return false;
  }

  function drawBasaltTiles() {
    const tones = ['#ffffff08', '#08090b12', '#b5a09208', '#16171912'];
    for (let y = 0; y < canvas.height; y += 32) {
      for (let x = 0; x < canvas.width; x += 32) {
        const seed = (Math.floor(x / 32) * 17 + Math.floor(y / 32) * 29) % tones.length;
        ctx.fillStyle = tones[seed];
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.fillStyle = '#10111344';
        ctx.fillRect(x + 1, y + 1, 30, 1);
        ctx.fillRect(x + 1, y + 1, 1, 30);
        if ((Math.floor(x / 32) * 3 + Math.floor(y / 32) * 7) % 5 === 0) {
          ctx.fillStyle = '#d6a0851b';
          ctx.fillRect(x + 6 + seed * 3, y + 8 + seed * 2, 3, 2);
          ctx.fillRect(x + 20, y + 21 - seed, 2, 2);
        }
      }
    }
  }

  function drawVolcanicHorizon() {
    ctx.fillStyle = '#222326';
    ctx.beginPath();
    ctx.moveTo(0, 124);
    ctx.lineTo(0, 65);
    ctx.lineTo(48, 77);
    ctx.lineTo(93, 34);
    ctx.lineTo(131, 76);
    ctx.lineTo(174, 53);
    ctx.lineTo(226, 95);
    ctx.lineTo(283, 62);
    ctx.lineTo(322, 92);
    ctx.lineTo(370, 77);
    ctx.lineTo(414, 103);
    ctx.lineTo(460, 82);
    ctx.lineTo(500, 101);
    ctx.lineTo(548, 69);
    ctx.lineTo(602, 105);
    ctx.lineTo(662, 67);
    ctx.lineTo(710, 95);
    ctx.lineTo(766, 52);
    ctx.lineTo(817, 94);
    ctx.lineTo(864, 70);
    ctx.lineTo(910, 96);
    ctx.lineTo(957, 48);
    ctx.lineTo(1000, 79);
    ctx.lineTo(1000, 124);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#29272a';
    ctx.beginPath();
    ctx.moveTo(397, 108);
    ctx.lineTo(434, 76);
    ctx.lineTo(464, 86);
    ctx.lineTo(486, 44);
    ctx.lineTo(506, 60);
    ctx.lineTo(531, 12);
    ctx.lineTo(550, 57);
    ctx.lineTo(568, 43);
    ctx.lineTo(585, 82);
    ctx.lineTo(620, 104);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4b302e';
    ctx.beginPath();
    ctx.moveTo(522, 32);
    ctx.lineTo(531, 12);
    ctx.lineTo(542, 36);
    ctx.lineTo(537, 52);
    ctx.lineTo(528, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d95b39';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(529, 44);
    ctx.lineTo(516, 68);
    ctx.lineTo(500, 79);
    ctx.moveTo(540, 46);
    ctx.lineTo(554, 72);
    ctx.lineTo(577, 88);
    ctx.stroke();
    ctx.fillStyle = '#e77743';
    ctx.globalAlpha = .65 + Math.sin(state.visualTime * 1.4) * .12;
    ctx.beginPath();
    ctx.ellipse(532, 30, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d6a88a';
    ctx.font = 'bold 8px "DM Sans", sans-serif';
    ctx.fillText('ASHEN CROWN', 480, 116);
  }

  function drawMagmaPools() {
    const pools = [
      [83, 309, 39, 20], [287, 174, 29, 15], [293, 492, 46, 22],
      [520, 522, 38, 19], [743, 194, 34, 18], [928, 356, 44, 23], [921, 548, 57, 25]
    ];
    for (const [x, y, rx, ry] of pools) {
      if (isNearPath(x, y, 76)) continue;
      const pulse = Math.sin(state.visualTime * 2 + x * .03) * 2;
      ctx.fillStyle = '#160f12';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, rx + 11, ry + 8, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b3027';
      ctx.beginPath();
      ctx.ellipse(x, y, rx + 5, ry + 4, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e14e2e';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry + pulse * .3, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffae4d';
      ctx.beginPath();
      ctx.ellipse(x - 3, y - 2, rx * .67, ry * .57 + pulse * .25, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0bd';
      ctx.globalAlpha = .45 + (Math.sin(state.visualTime * 2.8 + y) + 1) * .2;
      ctx.beginPath();
      ctx.ellipse(x + rx * .08, y - 3, rx * .28, ry * .2, -.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffe09a';
      ctx.fillRect(x - 8 + pulse, y - 3, 12, 4);
      ctx.fillRect(x + rx * .3, y + 3 - pulse, 7, 3);
      ctx.fillStyle = '#3a3030';
      for (let i = 0; i < 7; i += 1) {
        const angle = i * Math.PI * 2 / 7;
        const px = x + Math.cos(angle) * (rx + 7);
        const py = y + Math.sin(angle) * (ry + 5);
        ctx.fillRect(px - 4, py - 3, 9, 7);
      }
    }
  }

  function drawGroundDetails() {
    const fissures = [
      [40, 267, 93, 247], [215, 380, 263, 350], [278, 412, 340, 445],
      [434, 378, 481, 402], [505, 240, 570, 216], [693, 483, 740, 466],
      [861, 474, 898, 505], [903, 165, 951, 193], [132, 505, 170, 478]
    ];
    for (const [x1, y1, x2, y2] of fissures) {
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      if (isNearPath(midX, midY, 48)) continue;
      ctx.strokeStyle = '#120e10';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(midX - 7, midY + 3);
      ctx.lineTo(midX + 5, midY - 5);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = '#d94f30';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(midX - 7, midY + 3);
      ctx.lineTo(midX + 5, midY - 5);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#ffb34e';
      ctx.fillRect(midX - 2, midY - 2, 4, 3);
    }

    const rocks = [
      [39, 185, 13], [114, 455, 10], [237, 258, 12], [350, 492, 15],
      [452, 79, 10], [578, 493, 13], [681, 93, 12], [784, 517, 15],
      [886, 299, 11], [970, 437, 13], [173, 563, 11], [423, 548, 9]
    ];
    for (const [x, y, size] of rocks) {
      if (isNearPath(x, y, 47)) continue;
      ctx.fillStyle = '#171719';
      ctx.fillRect(x - size, y + size * .5, size * 2.2, 5);
      ctx.fillStyle = '#4b4442';
      ctx.beginPath();
      ctx.moveTo(x - size, y + size * .4);
      ctx.lineTo(x - size * .65, y - size * .55);
      ctx.lineTo(x - size * .08, y - size);
      ctx.lineTo(x + size * .38, y - size * .55);
      ctx.lineTo(x + size, y - size * .3);
      ctx.lineTo(x + size * .72, y + size * .48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#75645a';
      ctx.fillRect(x - size * .45, y - size * .45, size * .65, 3);
      ctx.fillStyle = '#282629';
      ctx.fillRect(x + size * .18, y - size * .25, 3, size * .65);
    }

    const vents = [[151, 357], [348, 375], [573, 355], [867, 128], [842, 554]];
    for (const [x, y] of vents) {
      if (isNearPath(x, y, 48)) continue;
      ctx.fillStyle = '#181618';
      ctx.beginPath();
      ctx.ellipse(x, y + 5, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7b392c';
      ctx.beginPath();
      ctx.ellipse(x, y, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a45';
      ctx.fillRect(x - 5, y - 2, 10, 3);
      ctx.globalAlpha = .3 + (Math.sin(state.visualTime * 2.3 + x) + 1) * .15;
      ctx.fillStyle = '#f28c55';
      ctx.beginPath();
      ctx.arc(x, y - 13 - Math.sin(state.visualTime + y) * 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawPath() {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    path.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = '#ff6432';
    ctx.shadowColor = '#f04f2f';
    ctx.shadowBlur = 20;
    ctx.lineWidth = 84;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8d3c2b';
    ctx.lineWidth = 78;
    ctx.stroke();
    ctx.strokeStyle = '#252528';
    ctx.lineWidth = 70;
    ctx.stroke();
    ctx.strokeStyle = '#443a38';
    ctx.lineWidth = 62;
    ctx.stroke();
    ctx.strokeStyle = '#61504a';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 24]);
    ctx.stroke();
    ctx.strokeStyle = '#d88550';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 19]);
    ctx.stroke();
    ctx.strokeStyle = '#c2b38b';
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 26]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawVolcanicEmbers() {
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 173 + 61) % canvas.width;
      const baseY = (i * 97 + 203) % canvas.height;
      if (isNearPath(x, baseY, 45)) continue;
      const drift = state.visualTime * (8 + i % 4 * 3);
      const y = (baseY - drift + canvas.height) % canvas.height;
      const pulse = .35 + (Math.sin(state.visualTime * 2 + i * 4) + 1) * .25;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = i % 3 === 0 ? '#ffd17c' : '#f47742';
      ctx.fillRect(Math.round(x + Math.sin(state.visualTime + i) * 3), Math.round(y), i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 4 : 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f3a05b';
    ctx.beginPath();
    ctx.arc(path[0].x + 24, path[0].y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd99b';
    ctx.beginPath();
    ctx.arc(path[0].x + 24, path[0].y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c08a';
    ctx.font = 'bold 9px "DM Sans", sans-serif';
    ctx.fillText('INCOMING', 17, 100);
    ctx.fillStyle = '#1c1c20';
    ctx.fillRect(938, 226, 17, 49);
    ctx.fillRect(965, 226, 17, 49);
    ctx.fillStyle = '#6e4638';
    ctx.fillRect(934, 217, 51, 11);
    ctx.fillRect(934, 273, 51, 11);
    ctx.fillStyle = '#d88b53';
    ctx.fillRect(943, 230, 34, 41);
    ctx.fillStyle = '#31292a';
    ctx.fillRect(949, 234, 22, 34);
    ctx.fillStyle = '#f8bd70';
    ctx.fillRect(956, 239, 8, 24);
  }

  function drawTower(tower) {
    const data = getUnitData(tower);
    const selected = tower.id === state.selectedTower;
    const hovered = state.hoverTower === tower.id;
    if (tower.type === 'farm') {
      if (selected || hovered) {
        ctx.strokeStyle = '#e8d18cbb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tower.x, tower.y, 39, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawFarm(tower);
      if (tower.upgradeCount > 0) {
        ctx.save();
        ctx.fillStyle = '#f2d578';
        ctx.font = 'bold 9px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#28271f';
        ctx.strokeText(`★${tower.upgradeCount}`, tower.x + 29, tower.y + 20);
        ctx.fillText(`★${tower.upgradeCount}`, tower.x + 29, tower.y + 20);
        ctx.restore();
      }
      return;
    }
    if (selected || hovered) {
      ctx.beginPath();
      ctx.arc(tower.x, tower.y, tower.range, 0, Math.PI * 2);
      ctx.fillStyle = `${data.color}1b`;
      ctx.fill();
      ctx.strokeStyle = `${data.color}aa`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (tower.type !== 'fire' && tower.specialUnlocked && tower.specialTimer <= 0) {
      ctx.strokeStyle = `${data.color}bb`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tower.x, tower.y - 15, 25 + Math.sin(state.visualTime * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawElementalTower(tower, selected);
    drawTowerAttack(tower);
    if (tower.upgradeCount > 0) {
      ctx.fillStyle = '#f2d578';
      ctx.font = 'bold 9px "DM Sans", sans-serif';
      ctx.fillText(`★${tower.upgradeCount}`, tower.x + 13, tower.y - 13);
    }
  }

  function drawTowerAttack(tower) {
    if (!tower.attackTimer) return;
    const data = getUnitData(tower);
    const duration = tower.type === 'fire' && tower.attackKind === 'special' ? .92
      : tower.attackKind === 'special' ? .52 : .28;
    const progress = 1 - tower.attackTimer / duration;
    const strength = Math.sin(progress * Math.PI);
    const direction = Math.atan2(tower.aimY || 0, tower.aimX || 1);
    const reach = tower.type === 'fire' ? (tower.attackKind === 'special' ? 53 : 39)
      : tower.attackKind === 'special' ? 43 : 27;
    ctx.save();
    ctx.translate(tower.x + (tower.aimX || 1) * 13, tower.y - 17 + Math.sin(state.visualTime * 4.1 + tower.x * .07));
    ctx.rotate(direction);
    ctx.globalAlpha = strength * (tower.attackKind === 'special' ? .95 : .8);
    ctx.lineCap = 'round';

    if (tower.type === 'fire') {
      if (tower.attackKind === 'special') {
        const charge = 1 - progress;
        ctx.globalAlpha = strength * .7;
        ctx.strokeStyle = '#ffad45';
        ctx.lineWidth = 2 + charge * 3;
        ctx.beginPath();
        ctx.arc(8, 0, 10 + progress * 13, Math.PI * .15, Math.PI * 1.85);
        ctx.stroke();
        ctx.fillStyle = '#ffe8a0';
        ctx.beginPath();
        ctx.moveTo(4, -5);
        ctx.lineTo(15, -12 - charge * 9);
        ctx.lineTo(23, -3);
        ctx.lineTo(30, -10 - charge * 6);
        ctx.lineTo(29, 4);
        ctx.lineTo(20, 2);
        ctx.lineTo(12, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f46132';
        ctx.fillRect(15, -16 - charge * 7, 3, 5);
        ctx.fillRect(28, -14 - charge * 5, 3, 5);
      } else {
        ctx.strokeStyle = '#e94c2b';
        ctx.lineWidth = 7 * strength;
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.quadraticCurveTo(reach * .3, -9 * strength, reach * .64, 2 * strength);
        ctx.quadraticCurveTo(reach * .88, 8 * strength, reach, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ff9c3e';
        ctx.lineWidth = 4 * strength;
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.quadraticCurveTo(reach * .32, -5 * strength, reach * .68, 0);
        ctx.quadraticCurveTo(reach * .86, 4 * strength, reach, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fff1b0';
        ctx.lineWidth = 1.5 * strength;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(reach * .62, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffd36e';
        for (let i = 0; i < 3; i += 1) {
          const sparkX = reach * (.32 + i * .2) + progress * 7;
          ctx.fillRect(sparkX, Math.sin(state.visualTime * 24 + i * 2) * 5, 3, 3);
        }
      }
    } else if (tower.type === 'water') {
      ctx.strokeStyle = '#a8f4ed';
      ctx.lineWidth = tower.attackKind === 'special' ? 4 : 2;
      for (let i = 0; i < 3; i += 1) {
        const distance = 9 + i * 10 + progress * 12;
        ctx.beginPath();
        ctx.arc(distance, (i - 1) * 5, Math.max(2, (1 - progress) * (tower.attackKind === 'special' ? 10 : 6)), -.8, .8);
        ctx.stroke();
      }
      ctx.fillStyle = '#e5fff2';
      ctx.fillRect(reach * (1 - progress * .3), -2, 4, 4);
    } else if (tower.type === 'earth') {
      ctx.strokeStyle = '#e6c58e';
      ctx.lineWidth = tower.attackKind === 'special' ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(1, 4);
      ctx.lineTo(reach * .38, -2);
      ctx.lineTo(reach * .65, 3);
      ctx.lineTo(reach, -3);
      ctx.stroke();
      ctx.fillStyle = '#b88e5d';
      for (let i = 0; i < 3; i += 1) {
        const distance = 8 + i * 11 + progress * 8;
        ctx.fillRect(distance, (i % 2 ? -1 : 2) * (i + 1), 4, 3);
      }
    } else {
      ctx.strokeStyle = '#d7f4aa';
      ctx.lineWidth = tower.attackKind === 'special' ? 4 : 2;
      for (let i = 0; i < 2; i += 1) {
        const offset = (i ? 1 : -1) * (5 + progress * 4);
        ctx.beginPath();
        ctx.moveTo(0, offset);
        ctx.quadraticCurveTo(reach * .42, offset * -1.7, reach, offset * .42);
        ctx.stroke();
      }
      ctx.fillStyle = '#f0f8ca';
      ctx.fillRect(reach * (1 - progress * .25), -2, 4, 4);
    }

    if (tower.attackKind === 'special') {
      ctx.strokeStyle = data.special.color;
      ctx.globalAlpha *= .7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(reach * .55, 0, 7 + progress * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarm(farm) {
    const x = farm.x;
    const y = farm.y;
    const level = farm.upgradeCount;
    const time = state.visualTime;
    const gold = level >= 4;
    ctx.save();

    ctx.fillStyle = '#171d1877';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 39, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const soil = ctx.createLinearGradient(x, y - 1, x, y + 17);
    soil.addColorStop(0, '#876442');
    soil.addColorStop(1, '#493a2d');
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.ellipse(x, y + 7, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b28a55';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 33, 10, 0, Math.PI * .08, Math.PI * .91);
    ctx.stroke();

    // The windmill sits behind the buildings so its spinning sails stay readable.
    if (level >= 3) {
      ctx.fillStyle = '#574733';
      ctx.beginPath();
      ctx.moveTo(x - 31, y - 7);
      ctx.lineTo(x - 27, y - 34);
      ctx.lineTo(x - 22, y - 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bd9a60';
      ctx.fillRect(x - 29, y - 24, 5, 2);
      ctx.save();
      ctx.translate(x - 27, y - 34);
      ctx.rotate(time * 1.8);
      for (let blade = 0; blade < 4; blade += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = blade % 2 ? '#f1dfaa' : '#d6bd82';
        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.lineTo(-4, -15);
        ctx.lineTo(0, -18);
        ctx.lineTo(4, -15);
        ctx.lineTo(2, -2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#9d8053';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.fillStyle = '#765633';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe5a0';
      ctx.beginPath();
      ctx.arc(-1, -1, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tier two adds a full, banded grain silo with a moving level in its window.
    if (level >= 2) {
      const siloX = x + 24;
      ctx.fillStyle = '#423a31';
      ctx.fillRect(siloX - 8, y - 1, 16, 13);
      ctx.fillStyle = '#a87b4a';
      ctx.fillRect(siloX - 7, y - 14, 14, 15);
      ctx.fillStyle = '#d0a76a';
      ctx.beginPath();
      ctx.ellipse(siloX, y - 14, 7, 4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78573a';
      ctx.fillRect(siloX - 8, y - 16, 16, 3);
      ctx.fillStyle = '#e1c184';
      ctx.fillRect(siloX - 6, y - 13, 2, 12);
      ctx.fillRect(siloX + 4, y - 13, 2, 12);
      ctx.fillStyle = '#694a34';
      ctx.fillRect(siloX - 3, y - 8, 6, 6);
      ctx.fillStyle = '#e8c66c';
      ctx.fillRect(siloX - 2, y - 2 + Math.sin(time * 2.4) * 1.2, 4, 3);
      ctx.fillStyle = '#f6df9d';
      ctx.fillRect(siloX - 1, y - 12, 2, 2);
    }

    // Raised beds expand at the first upgrade; each row sways independently.
    const bedCount = level >= 1 ? 3 : 2;
    for (let bed = 0; bed < bedCount; bed += 1) {
      const side = bed % 2 ? 1 : -1;
      const row = Math.floor(bed / 2);
      const bedX = x + side * (level >= 1 ? 23 : 17);
      const bedY = y + 2 + row * 8;
      ctx.fillStyle = '#423328';
      ctx.fillRect(bedX - 8, bedY, 16, 7);
      ctx.fillStyle = '#a8794e';
      ctx.fillRect(bedX - 8, bedY, 16, 2);
      ctx.fillStyle = gold ? '#bd873d' : '#60472f';
      ctx.fillRect(bedX - 6, bedY + 2, 12, 4);
      for (let plant = 0; plant < 3; plant += 1) {
        const plantX = bedX - 4 + plant * 4;
        const sway = Math.sin(time * 2.8 + bed * 1.7 + plant * .9 + x * .02) * 1.5;
        const cropColor = gold ? (plant === 1 ? '#f2d66f' : '#d5a94e') : (plant === 1 ? '#9bc765' : '#668f4d');
        ctx.strokeStyle = cropColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(plantX, bedY + 3);
        ctx.quadraticCurveTo(plantX + sway, bedY - 1, plantX + sway, bedY - 4);
        ctx.stroke();
        ctx.fillStyle = cropColor;
        ctx.beginPath();
        ctx.ellipse(plantX + sway - 1, bedY - 2, 2.5, 1.2, -.45, 0, Math.PI * 2);
        ctx.ellipse(plantX + sway + 1, bedY - 4, 2.4, 1.2, .5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // A small flagstone path leads to the cottage door.
    ctx.fillStyle = '#c0a475';
    for (let stone = 0; stone < 3; stone += 1) {
      ctx.beginPath();
      ctx.ellipse(x + (stone - 1) * 5, y + 8 + stone * 2, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cottage foundation, timber walls, gabled roof, and warm windows.
    ctx.fillStyle = '#45372d';
    ctx.fillRect(x - 13, y - 8, 28, 17);
    ctx.fillStyle = '#d0b37b';
    ctx.fillRect(x - 12, y - 13, 24, 20);
    ctx.fillStyle = '#ead6a1';
    ctx.fillRect(x - 9, y - 10, 18, 15);
    ctx.fillStyle = '#78543a';
    ctx.fillRect(x - 12, y + 4, 24, 3);
    ctx.fillStyle = '#9b7049';
    ctx.fillRect(x - 10, y - 7, 2, 12);
    ctx.fillRect(x + 8, y - 7, 2, 12);
    ctx.fillStyle = '#553c2e';
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 12);
    ctx.lineTo(x - 2, y - 26);
    ctx.lineTo(x + 17, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = gold ? '#e6bd52' : '#9b6440';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 13);
    ctx.lineTo(x - 2, y - 24);
    ctx.lineTo(x + 14, y - 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = gold ? '#fff0a0' : '#d69d58';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 14);
    ctx.lineTo(x - 2, y - 23);
    ctx.lineTo(x + 12, y - 14);
    ctx.stroke();
    ctx.fillStyle = '#594232';
    ctx.fillRect(x - 3, y - 3, 7, 10);
    ctx.fillStyle = '#d8a85b';
    ctx.beginPath();
    ctx.arc(x + 2, y + 1, 1, 0, Math.PI * 2);
    ctx.fill();
    const windowGlow = .7 + Math.sin(time * 2.5 + x) * .15;
    ctx.globalAlpha *= windowGlow;
    ctx.fillStyle = gold ? '#fff1a0' : '#f6d57c';
    ctx.fillRect(x - 9, y - 7, 5, 5);
    ctx.fillRect(x + 5, y - 7, 5, 5);
    ctx.globalAlpha /= windowGlow;
    ctx.strokeStyle = '#765039';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 6.5, y - 7);
    ctx.lineTo(x - 6.5, y - 2);
    ctx.moveTo(x + 7.5, y - 7);
    ctx.lineTo(x + 7.5, y - 2);
    ctx.stroke();

    // A smoking chimney gives even the unupgraded farm a little life.
    ctx.fillStyle = '#79543a';
    ctx.fillRect(x + 7, y - 23, 5, 9);
    ctx.fillStyle = gold ? '#f5df9a' : '#cda66e';
    ctx.fillRect(x + 6, y - 24, 7, 2);
    ctx.globalAlpha *= .36;
    ctx.fillStyle = '#d7c6a2';
    const smokeRise = (time * 9 + x) % 12;
    ctx.beginPath();
    ctx.arc(x + 10 + Math.sin(time * 1.4 + x) * 2, y - 27 - smokeRise, 2 + smokeRise * .12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= .36;

    // The final tier turns the whole harvest golden, with occasional glints.
    if (gold) {
      ctx.strokeStyle = '#f6dc83';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y + 5, 36, 12, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      for (let spark = 0; spark < 3; spark += 1) {
        const phase = (time * .45 + spark / 3 + x * .001) % 1;
        const sparkleX = x - 27 + phase * 54;
        const sparkleY = y - 6 - Math.sin(phase * Math.PI) * 13 + Math.sin(time * 4 + spark) * 2;
        const twinkle = .35 + (Math.sin(time * 7 + spark * 2.1) + 1) * .3;
        ctx.globalAlpha *= twinkle;
        ctx.fillStyle = '#fff0a1';
        ctx.beginPath();
        ctx.arc(sparkleX, sparkleY, spark === 1 ? 2 : 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha /= twinkle;
      }
    }
    ctx.restore();
  }

  function drawFireCreature(tower, x, y, evolved, attackStrength, idlePhase) {
    const bob = Math.sin(idlePhase) * 1.8;
    const tailWave = Math.sin(idlePhase * 1.25) * 5;
    const recoil = attackStrength * 3.2;
    const px = (color, dx, dy, width = 1, height = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + dx), Math.round(y + dy + bob), width, height);
    };

    ctx.save();
    ctx.translate(-(tower.aimX ?? 1) * recoil, -(tower.aimY ?? 0) * recoil);

    const aura = ctx.createRadialGradient(x, y - 18 + bob, 4, x, y - 18 + bob, evolved ? 47 : 39);
    aura.addColorStop(0, evolved ? '#ff8b3c4a' : '#ff713024');
    aura.addColorStop(1, '#ff713000');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(x, y - 17 + bob, evolved ? 43 : 36, evolved ? 39 : 33, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#171a1acc';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 21, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // At evolution the single plume splits into three individually animated tails.
    const drawTail = (index, endX, endY, sway) => {
      const startX = x - 10;
      const startY = y - 13 + bob + index * 2;
      const attackSweep = tower.attackKind === 'special' ? attackStrength * 10 : 0;
      const wave = tailWave * sway - attackSweep * (index - 1) * .28;
      const tipX = x + endX + wave;
      const tipY = y + endY + Math.sin(idlePhase * 1.8 + index * 1.9) * 2 + bob;
      const spread = index - 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#542522';
      ctx.lineWidth = evolved ? 8 : 10;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(x - 26, startY - spread * 4, x - 30 + wave, tipY + 10, tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = '#d7462d';
      ctx.lineWidth = evolved ? 5 : 6;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(x - 24, startY - spread * 3, x - 27 + wave, tipY + 9, tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = '#ff9a3e';
      ctx.lineWidth = evolved ? 2.5 : 3;
      ctx.beginPath();
      ctx.moveTo(startX + 1, startY - 1);
      ctx.bezierCurveTo(x - 22, startY - spread * 2, x - 25 + wave, tipY + 8, tipX - 1, tipY);
      ctx.stroke();

      const flick = Math.sin(idlePhase * 3.2 + index * 2.1);
      const flameSize = tower.attackKind === 'special'
        ? 1.3 + attackStrength * 2.4
        : evolved ? 1.5 : 1.2;
      ctx.fillStyle = '#69231f';
      ctx.beginPath();
      ctx.moveTo(tipX - 5, tipY + 4);
      ctx.quadraticCurveTo(tipX - 9, tipY - 1, tipX - 5, tipY - 7 - flick * flameSize);
      ctx.quadraticCurveTo(tipX - 1, tipY - 4, tipX, tipY - 13 - flick * flameSize);
      ctx.quadraticCurveTo(tipX + 3, tipY - 6, tipX + 7, tipY - 8 + flick * flameSize);
      ctx.quadraticCurveTo(tipX + 9, tipY - 1, tipX + 5, tipY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4512c';
      ctx.beginPath();
      ctx.moveTo(tipX - 4, tipY + 3);
      ctx.quadraticCurveTo(tipX - 7, tipY - 2, tipX - 3, tipY - 7 - flick * flameSize);
      ctx.lineTo(tipX, tipY - 10 - flick * flameSize);
      ctx.lineTo(tipX + 2, tipY - 4);
      ctx.lineTo(tipX + 6, tipY - 6 + flick * flameSize);
      ctx.quadraticCurveTo(tipX + 7, tipY, tipX + 4, tipY + 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffbd4f';
      ctx.beginPath();
      ctx.moveTo(tipX - 2, tipY + 2);
      ctx.quadraticCurveTo(tipX - 4, tipY - 2, tipX, tipY - 7 - flick * flameSize);
      ctx.quadraticCurveTo(tipX + 1, tipY - 2, tipX + 3, tipY - 4 + flick * flameSize);
      ctx.quadraticCurveTo(tipX + 4, tipY, tipX + 2, tipY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0a0';
      ctx.fillRect(Math.round(tipX - 1), Math.round(tipY - 3 - flick), 3, 3);
      ctx.fillStyle = '#fff6cb';
      ctx.fillRect(Math.round(tipX), Math.round(tipY - 2 - flick), 1, 2);
    };

    if (evolved) {
      drawTail(0, -42, -31, .75);
      drawTail(1, -48, -13, 1);
      drawTail(2, -38, -48, .9);
    } else {
      drawTail(1, -28, -34, 1);
    }

    // Heavy pixel outline, separate ears, and broad fox-shouldered silhouette.
    ctx.fillStyle = '#482523';
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 26 + bob);
    ctx.lineTo(x - 20, y - 52 + bob);
    ctx.lineTo(x - 7, y - 43 + bob);
    ctx.lineTo(x + 2, y - 45 + bob);
    ctx.lineTo(x + 14, y - 54 + bob);
    ctx.lineTo(x + 19, y - 29 + bob);
    ctx.lineTo(x + 24, y - 17 + bob);
    ctx.lineTo(x + 19, y - 5 + bob);
    ctx.lineTo(x + 12, y + 1 + bob);
    ctx.lineTo(x + 8, y + 5 + bob);
    ctx.lineTo(x - 12, y + 5 + bob);
    ctx.lineTo(x - 20, y - 5 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#c9472f';
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 31 + bob);
    ctx.lineTo(x - 18, y - 47 + bob);
    ctx.lineTo(x - 8, y - 40 + bob);
    ctx.lineTo(x - 5, y - 29 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 29 + bob);
    ctx.lineTo(x + 14, y - 49 + bob);
    ctx.lineTo(x + 17, y - 30 + bob);
    ctx.lineTo(x + 13, y - 23 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27b';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 37 + bob);
    ctx.lineTo(x - 16, y - 43 + bob);
    ctx.lineTo(x - 10, y - 39 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb34e';
    ctx.beginPath();
    ctx.moveTo(x + 11, y - 34 + bob);
    ctx.lineTo(x + 14, y - 45 + bob);
    ctx.lineTo(x + 15, y - 31 + bob);
    ctx.closePath();
    ctx.fill();

    const body = ctx.createLinearGradient(x - 17, y - 33, x + 17, y + 3);
    body.addColorStop(0, '#ff9a45');
    body.addColorStop(.48, '#ed6635');
    body.addColorStop(1, '#b63c2b');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 29 + bob);
    ctx.lineTo(x - 8, y - 35 + bob);
    ctx.lineTo(x + 9, y - 34 + bob);
    ctx.lineTo(x + 17, y - 26 + bob);
    ctx.lineTo(x + 21, y - 18 + bob);
    ctx.lineTo(x + 17, y - 10 + bob);
    ctx.lineTo(x + 10, y - 7 + bob);
    ctx.lineTo(x + 9, y + 2 + bob);
    ctx.lineTo(x - 11, y + 2 + bob);
    ctx.lineTo(x - 16, y - 7 + bob);
    ctx.lineTo(x - 20, y - 9 + bob);
    ctx.lineTo(x - 19, y - 17 + bob);
    ctx.closePath();
    ctx.fill();

    if (evolved) {
      // The evolved mantle echoes the three tails and frames the brighter chest.
      ctx.fillStyle = '#9b382a';
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 24 + bob);
      ctx.lineTo(x - 25, y - 29 + bob);
      ctx.lineTo(x - 22, y - 19 + bob);
      ctx.lineTo(x - 27, y - 15 + bob);
      ctx.lineTo(x - 18, y - 13 + bob);
      ctx.lineTo(x - 14, y - 7 + bob);
      ctx.lineTo(x - 9, y - 15 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f26632';
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 24 + bob);
      ctx.lineTo(x - 23, y - 26 + bob);
      ctx.lineTo(x - 19, y - 17 + bob);
      ctx.lineTo(x - 24, y - 15 + bob);
      ctx.lineTo(x - 16, y - 14 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(x + 2, y - 34 + bob);
      ctx.lineTo(x + 6, y - 29 + bob);
      ctx.lineTo(x + 11, y - 33 + bob);
      ctx.lineTo(x + 13, y - 27 + bob);
      ctx.lineTo(x + 19, y - 26 + bob);
      ctx.lineTo(x + 14, y - 21 + bob);
      ctx.lineTo(x + 6, y - 24 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bc3e2b';
      ctx.fillRect(x - 4, y - 35 + bob, 9, 3);
      ctx.fillStyle = '#fff0a0';
      ctx.fillRect(x + 2, y - 31 + bob, 3, 5);
      ctx.fillStyle = '#ffae49';
      ctx.fillRect(x - 13, y - 29 + bob, 3, 3);
      ctx.fillRect(x - 17, y - 25 + bob, 2, 2);
    }

    // Light chest blaze and shoulder markings give the fox a layered coat.
    ctx.fillStyle = '#ffbd62';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 22 + bob);
    ctx.lineTo(x + 8, y - 25 + bob);
    ctx.lineTo(x + 15, y - 19 + bob);
    ctx.lineTo(x + 11, y - 10 + bob);
    ctx.lineTo(x + 4, y - 5 + bob);
    ctx.lineTo(x - 2, y - 11 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe3a0';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 19 + bob);
    ctx.lineTo(x + 12, y - 20 + bob);
    ctx.lineTo(x + 15, y - 16 + bob);
    ctx.lineTo(x + 10, y - 11 + bob);
    ctx.lineTo(x + 5, y - 8 + bob);
    ctx.lineTo(x + 2, y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    px('#ffca70', -13, -23, 5, 3);
    px('#ffca70', -16, -18, 4, 3);
    px('#cc452f', -8, -8, 5, 3);
    px('#d84b30', 5, -4, 6, 3);

    // Tailored muzzle, bright eyes, freckles, and cheek tufts.
    ctx.fillStyle = '#ffe0a0';
    ctx.beginPath();
    ctx.moveTo(x + 7, y - 27 + bob);
    ctx.lineTo(x + 18, y - 25 + bob);
    ctx.lineTo(x + 23, y - 19 + bob);
    ctx.lineTo(x + 18, y - 14 + bob);
    ctx.lineTo(x + 8, y - 16 + bob);
    ctx.lineTo(x + 4, y - 21 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0c1';
    ctx.fillRect(x + 12, y - 24 + bob, 9, 4);
    ctx.fillRect(x + 16, y - 19 + bob, 7, 4);
    ctx.fillStyle = '#512722';
    ctx.fillRect(x + 7, y - 27 + bob, 3, 6);
    ctx.fillRect(x + 15, y - 28 + bob, 3, 6);
    ctx.fillStyle = '#fff4d0';
    ctx.fillRect(x + 8, y - 27 + bob, 2, 2);
    ctx.fillRect(x + 16, y - 28 + bob, 2, 2);
    ctx.fillStyle = '#fff8df';
    ctx.fillRect(x + 10, y - 27 + bob, 2, 2);
    ctx.fillRect(x + 18, y - 28 + bob, 2, 2);
    ctx.fillStyle = '#662b25';
    ctx.fillRect(x + 20, y - 19 + bob, 3, 3);
    px('#d54c34', 8, -14, 2, 1);
    px('#d54c34', 12, -14, 2, 1);

    // Paws and hot-gold claws bob with the idle cycle.
    const pawLift = Math.sin(idlePhase * 1.5) * 1.5;
    ctx.fillStyle = '#7b3028';
    ctx.fillRect(x - 12, y - 1 + bob, 9, 7 + pawLift);
    ctx.fillRect(x + 7, y - 1 + bob, 9, 7 - pawLift);
    ctx.fillStyle = '#ffba57';
    ctx.fillRect(x - 11, y + 4 + bob + pawLift, 7, 2);
    ctx.fillRect(x + 8, y + 4 + bob - pawLift, 7, 2);
    ctx.fillStyle = '#fff0a5';
    ctx.fillRect(x - 10, y + 5 + bob + pawLift, 2, 2);
    ctx.fillRect(x + 9, y + 5 + bob - pawLift, 2, 2);

    // Animated ember sparks float around the creature; evolution adds a crown flame.
    for (let i = 0; i < 5; i += 1) {
      const phase = idlePhase * (1.3 + i * .12) + i * 2.4;
      const sx = x + Math.sin(phase) * (22 + i % 2 * 5);
      const sy = y - 18 - ((state.visualTime * (14 + i * 2) + i * 13) % 31);
      ctx.globalAlpha = .45 + (Math.sin(phase) + 1) * .22;
      ctx.fillStyle = i % 2 ? '#ffb84f' : '#fff0a0';
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 4 : 2);
    }
    ctx.globalAlpha = 1;
    if (evolved) {
      const crown = Math.sin(idlePhase * 2) * 2;
      ctx.fillStyle = '#ff792f';
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 43 + bob);
      ctx.lineTo(x - 5, y - 55 - crown + bob);
      ctx.lineTo(x, y - 47 + bob);
      ctx.lineTo(x + 5, y - 58 + crown + bob);
      ctx.lineTo(x + 9, y - 43 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff2a1';
      ctx.fillRect(x - 1, y - 51 - crown + bob, 3, 5);
      ctx.fillRect(x + 5, y - 53 + crown + bob, 3, 5);
      ctx.strokeStyle = '#ffce67aa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 19 + bob, 31 + Math.sin(idlePhase * 2.4) * 2, -.85, .85);
      ctx.stroke();
    }

    if (attackStrength > .15) {
      ctx.globalAlpha = attackStrength * .8;
      ctx.strokeStyle = tower.attackKind === 'special' ? '#fff1ad' : '#ffb04e';
      ctx.lineWidth = tower.attackKind === 'special' ? 3 : 2;
      ctx.beginPath();
      ctx.arc(x + 14, y - 21 + bob, 11 + attackStrength * 5, -.8, .8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawWaterCreature(tower, x, y, evolved, attackStrength, idlePhase) {
    const bob = Math.sin(idlePhase * .85) * 1.4;
    const finWave = Math.sin(idlePhase * 1.7) * 3;
    const recoil = attackStrength * 2.5;
    ctx.save();
    ctx.translate(-(tower.aimX ?? 1) * recoil, -(tower.aimY ?? 0) * recoil);

    const glow = ctx.createRadialGradient(x, y - 17 + bob, 3, x, y - 17 + bob, 42);
    glow.addColorStop(0, evolved ? '#80edee48' : '#63c9e626');
    glow.addColorStop(1, '#63c9e600');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(x, y - 16 + bob, 40, 35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141d2199';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawFin = (side, scale = 1) => {
      ctx.save();
      ctx.translate(x + side * 15, y - 25 + bob);
      ctx.scale(side, 1);
      ctx.fillStyle = '#285a70';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(8, -9 - finWave * scale, 4, -19 - finWave * scale);
      ctx.quadraticCurveTo(14, -15, 17, -8);
      ctx.quadraticCurveTo(14, -2, 8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = evolved ? '#67d6dc' : '#4aafc9';
      ctx.beginPath();
      ctx.moveTo(2, 2);
      ctx.quadraticCurveTo(8, -8 - finWave * scale, 5, -15 - finWave * scale);
      ctx.quadraticCurveTo(13, -11, 14, -7);
      ctx.quadraticCurveTo(10, -1, 5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c9fff1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, 1);
      ctx.lineTo(9, -7 - finWave * scale);
      ctx.lineTo(13, -9);
      ctx.moveTo(7, -3);
      ctx.lineTo(6, -12);
      ctx.stroke();
      ctx.restore();
    };
    drawFin(-1, 1);
    drawFin(1, 1);
    if (evolved) {
      drawFin(-1, 1.55);
      drawFin(1, 1.55);
    }

    // Axolotl body with a broad face, soft belly and curled swimming tail.
    ctx.fillStyle = '#1e4c60';
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 28 + bob);
    ctx.quadraticCurveTo(x + 2, y - 41 + bob, x + 17, y - 27 + bob);
    ctx.quadraticCurveTo(x + 24, y - 16 + bob, x + 14, y - 7 + bob);
    ctx.lineTo(x + 12, y + 2 + bob);
    ctx.quadraticCurveTo(x, y + 9 + bob, x - 13, y + 2 + bob);
    ctx.lineTo(x - 15, y - 8 + bob);
    ctx.quadraticCurveTo(x - 23, y - 17 + bob, x - 13, y - 28 + bob);
    ctx.closePath();
    ctx.fill();
    const skin = ctx.createLinearGradient(x - 15, y - 35, x + 15, y + 3);
    skin.addColorStop(0, evolved ? '#a5f2e5' : '#8be1e3');
    skin.addColorStop(.55, '#55bdcf');
    skin.addColorStop(1, '#318aa8');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(x, y - 17 + bob, 17, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7fff0';
    ctx.beginPath();
    ctx.ellipse(x + 2, y - 9 + bob, 10, 7, -.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4baac0';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 6 + bob);
    ctx.quadraticCurveTo(x - 14, y + 4 + bob, x - 26 + finWave, y + 1 + bob);
    ctx.quadraticCurveTo(x - 36 + finWave, y - 7 + bob, x - 31 + finWave, y - 13 + bob);
    ctx.quadraticCurveTo(x - 27, y - 5 + bob, x - 17, y - 11 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8ce5e4';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 5 + bob);
    ctx.quadraticCurveTo(x - 22 + finWave, y + 1 + bob, x - 31 + finWave, y - 4 + bob);
    ctx.lineTo(x - 23, y - 7 + bob);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 5; i += 1) {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      ctx.fillStyle = i % 2 ? '#c1f3df' : '#378eaa';
      ctx.beginPath();
      ctx.arc(x + side * (8 + row * 2), y - 25 + row * 7 + bob, 1.6 + (i % 3) * .35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#173b50';
    ctx.beginPath();
    ctx.ellipse(x - 6, y - 21 + bob, 2.7, 4, -.1, 0, Math.PI * 2);
    ctx.ellipse(x + 7, y - 21 + bob, 2.7, 4, .1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2fff0';
    ctx.fillRect(x - 7, y - 23 + bob, 1.5, 2);
    ctx.fillRect(x + 6, y - 23 + bob, 1.5, 2);
    ctx.strokeStyle = '#276b82';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12 + bob);
    ctx.quadraticCurveTo(x, y - 9 + bob, x + 4, y - 12 + bob);
    ctx.stroke();
    ctx.fillStyle = '#f2a6a0';
    ctx.fillRect(x - 12, y - 16 + bob, 3, 2);
    ctx.fillRect(x + 10, y - 16 + bob, 3, 2);
    ctx.fillStyle = '#317d94';
    ctx.fillRect(x - 11, y + bob, 7, 5);
    ctx.fillRect(x + 5, y + bob, 7, 5);

    if (evolved) {
      // Evolved crown gills, cheek fins and luminous dorsal ridge.
      for (let side of [-1, 1]) {
        ctx.fillStyle = '#48b8cb';
        ctx.beginPath();
        ctx.moveTo(x + side * 9, y - 22 + bob);
        ctx.lineTo(x + side * 16, y - 39 - finWave * .5 + bob);
        ctx.lineTo(x + side * 20, y - 34 + bob);
        ctx.lineTo(x + side * 18, y - 25 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#c4fff0';
        ctx.beginPath();
        ctx.moveTo(x + side * 12, y - 25 + bob);
        ctx.lineTo(x + side * 17, y - 35 - finWave * .5 + bob);
        ctx.lineTo(x + side * 17, y - 27 + bob);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#baf5e2';
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 31 + bob);
      ctx.lineTo(x - 5, y - 39 + finWave * .3 + bob);
      ctx.lineTo(x, y - 34 + bob);
      ctx.lineTo(x + 5, y - 42 - finWave * .3 + bob);
      ctx.lineTo(x + 8, y - 29 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8ef2e9aa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 17 + bob, 30 + Math.sin(idlePhase * 2) * 2, .15, Math.PI * 1.9);
      ctx.stroke();
    }
    if (attackStrength > .1) {
      ctx.globalAlpha = attackStrength * .85;
      ctx.strokeStyle = evolved ? '#eaffee' : '#b9fff0';
      ctx.lineWidth = 2 + attackStrength;
      ctx.beginPath();
      ctx.arc(x + 13, y - 18 + bob, 15 + attackStrength * 7, -.8, .8);
      ctx.stroke();
      ctx.fillStyle = '#eafff3';
      ctx.beginPath();
      ctx.arc(x + 18, y - 18 + bob, 3 + attackStrength * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEarthCreature(tower, x, y, evolved, attackStrength, idlePhase) {
    const bob = Math.sin(idlePhase * .65) * 1.1;
    const step = Math.sin(idlePhase * 1.4) * 1.5;
    const recoil = attackStrength * 2;
    ctx.save();
    ctx.translate(-(tower.aimX ?? 1) * recoil, -(tower.aimY ?? 0) * recoil);

    const glow = ctx.createRadialGradient(x, y - 15 + bob, 4, x, y - 15 + bob, evolved ? 47 : 38);
    glow.addColorStop(0, evolved ? '#e4bd7d36' : '#c9a16a22');
    glow.addColorStop(1, '#c9a16a00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(x, y - 14 + bob, 41, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#171a1a99';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 23, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sturdy tortoise legs and neck.
    ctx.fillStyle = '#463b32';
    ctx.fillRect(x - 18, y - 5 + bob, 11, 10 + step);
    ctx.fillRect(x + 8, y - 5 + bob, 11, 10 - step);
    ctx.fillRect(x - 16, y + 2 + bob, 9, 5);
    ctx.fillRect(x + 8, y + 2 + bob, 9, 5);
    ctx.fillStyle = '#c4a06a';
    ctx.fillRect(x - 15, y - 3 + bob, 7, 7 + step);
    ctx.fillRect(x + 10, y - 3 + bob, 7, 7 - step);
    ctx.fillStyle = '#ead39a';
    ctx.fillRect(x - 14, y + 2 + bob + step, 2, 2);
    ctx.fillRect(x + 12, y + 2 + bob - step, 2, 2);

    // Layered domed shell with segmented plates and a natural ridge.
    ctx.fillStyle = '#322e2b';
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 18 + bob, 22, 16, -.08, Math.PI, Math.PI * 2);
    ctx.lineTo(x + 20, y - 14 + bob);
    ctx.quadraticCurveTo(x + 2, y + 1 + bob, x - 22, y - 11 + bob);
    ctx.closePath();
    ctx.fill();
    const shell = ctx.createLinearGradient(x - 20, y - 33, x + 18, y - 8);
    shell.addColorStop(0, evolved ? '#b88455' : '#9a7652');
    shell.addColorStop(.5, evolved ? '#806347' : '#735a42');
    shell.addColorStop(1, '#4e493d');
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 18 + bob, 19, 13, -.08, Math.PI, Math.PI * 2);
    ctx.lineTo(x + 17, y - 14 + bob);
    ctx.quadraticCurveTo(x + 1, y - 1 + bob, x - 21, y - 11 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d1ae77';
    ctx.lineWidth = 1.5;
    for (let plate = -1; plate <= 1; plate += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 2 + plate * 9, y - 30 + bob);
      ctx.lineTo(x - 2 + plate * 10, y - 17 + bob);
      ctx.lineTo(x - 5 + plate * 7, y - 9 + bob);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 19 + bob);
    ctx.quadraticCurveTo(x - 2, y - 24 + bob, x + 14, y - 18 + bob);
    ctx.stroke();
    ctx.strokeStyle = '#554333';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 12 + bob);
    ctx.quadraticCurveTo(x - 2, y - 7 + bob, x + 12, y - 12 + bob);
    ctx.stroke();

    // Head, beak-like snout, calm eye and cheek scales.
    ctx.fillStyle = '#594a39';
    ctx.beginPath();
    ctx.ellipse(x + 17, y - 17 + bob, 12, 10, -.12, 0, Math.PI * 2);
    ctx.fill();
    const skin = ctx.createLinearGradient(x + 8, y - 28, x + 29, y - 8);
    skin.addColorStop(0, evolved ? '#d3b77f' : '#bf9a69');
    skin.addColorStop(1, '#80694b');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(x + 17, y - 18 + bob, 9, 8, -.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dec58f';
    ctx.beginPath();
    ctx.ellipse(x + 23, y - 14 + bob, 5, 3, .15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2925';
    ctx.fillRect(x + 15, y - 21 + bob, 2.5, 3);
    ctx.fillStyle = '#fff1c8';
    ctx.fillRect(x + 15, y - 22 + bob, 1.5, 1.5);
    ctx.fillStyle = '#725943';
    ctx.fillRect(x + 23, y - 15 + bob, 2, 1);

    if (evolved) {
      // Crystal-backed evolution opens glowing magma seams across the shell.
      const pulse = .65 + Math.sin(idlePhase * 2.5) * .25;
      ctx.fillStyle = '#49382f';
      for (const [dx, height] of [[-13, 9], [-4, 14], [6, 11], [14, 7]]) {
        ctx.beginPath();
        ctx.moveTo(x + dx - 4, y - 23 + bob);
        ctx.lineTo(x + dx, y - 33 - height * .35 + bob);
        ctx.lineTo(x + dx + 5, y - 23 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(255, ${Math.round(96 + pulse * 80)}, 53, ${pulse})`;
        ctx.beginPath();
        ctx.moveTo(x + dx - 1, y - 23 + bob);
        ctx.lineTo(x + dx, y - 29 - height * .2 + bob);
        ctx.lineTo(x + dx + 2, y - 23 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#49382f';
      }
      ctx.strokeStyle = `rgba(255, 139, 66, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 20 + bob);
      ctx.lineTo(x - 5, y - 15 + bob);
      ctx.lineTo(x + 2, y - 21 + bob);
      ctx.lineTo(x + 9, y - 15 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#e7bf81aa';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x - 2, y - 18 + bob, 29 + Math.sin(idlePhase * 2) * 2, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    if (attackStrength > .08) {
      ctx.globalAlpha = attackStrength * .8;
      ctx.strokeStyle = evolved ? '#ffbd70' : '#dfbf8a';
      ctx.lineWidth = 2 + attackStrength;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 20 + attackStrength * 9, 4 + attackStrength * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#d6ad75';
      for (let i = 0; i < 4; i += 1) {
        ctx.fillRect(x - 20 + i * 12, y + 7 + (i % 2) * 2 + attackStrength * 5, 4, 3);
      }
    }
    ctx.restore();
  }

  function drawWindCreature(tower, x, y, evolved, attackStrength, idlePhase) {
    const bob = Math.sin(idlePhase * 1.2) * 1.8;
    const earWave = Math.sin(idlePhase * 1.4) * 4;
    const recoil = attackStrength * 2.8;
    ctx.save();
    ctx.translate(-(tower.aimX ?? 1) * recoil, -(tower.aimY ?? 0) * recoil);

    const glow = ctx.createRadialGradient(x, y - 18 + bob, 3, x, y - 18 + bob, evolved ? 47 : 39);
    glow.addColorStop(0, evolved ? '#c3efa348' : '#9dde9a25');
    glow.addColorStop(1, '#9dde9a00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(x, y - 15 + bob, 40, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#151d1999';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawWing = (side, flap) => {
      ctx.save();
      ctx.translate(x + side * 8, y - 19 + bob);
      ctx.rotate(side * (-.22 - flap * .35));
      ctx.scale(side, 1);
      ctx.fillStyle = evolved ? '#466a4b' : '#3f6245';
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(9, -15 - flap * 5, 25, -18 - flap * 4);
      ctx.quadraticCurveTo(21, -7, 15, 2);
      ctx.quadraticCurveTo(9, -3, 0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = evolved ? '#a7df9a' : '#85c987';
      ctx.beginPath();
      ctx.moveTo(3, 2);
      ctx.quadraticCurveTo(12, -11 - flap * 4, 22, -15 - flap * 3);
      ctx.quadraticCurveTo(16, -5, 12, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d7f0b2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.lineTo(20, -13 - flap * 3);
      ctx.moveTo(8, 0);
      ctx.lineTo(15, -12 - flap * 2);
      ctx.stroke();
      ctx.restore();
    };
    const flap = Math.sin(idlePhase * 2.1) * .5 + attackStrength * 1.4;
    drawWing(-1, flap);
    drawWing(1, flap);

    // Springy hare body, long ears, pale muzzle and oversized wind-soft tail.
    ctx.fillStyle = '#30483b';
    ctx.beginPath();
    ctx.ellipse(x + 1, y - 12 + bob, 16, 20, -.16, 0, Math.PI * 2);
    ctx.fill();
    const fur = ctx.createLinearGradient(x - 14, y - 33, x + 13, y + 4);
    fur.addColorStop(0, evolved ? '#d2f0ae' : '#b6e59b');
    fur.addColorStop(.55, '#82c784');
    fur.addColorStop(1, '#4f996b');
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(x, y - 15 + bob, 13, 17, -.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dbedb5';
    ctx.beginPath();
    ctx.ellipse(x + 8, y - 13 + bob, 10, 9, -.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1f3d0';
    ctx.beginPath();
    ctx.ellipse(x + 13, y - 10 + bob, 6, 4, -.1, 0, Math.PI * 2);
    ctx.fill();

    const earTip = (side, length, phase) => {
      ctx.save();
      ctx.translate(x + side * 5, y - 29 + bob);
      ctx.rotate(side * (.22 + Math.sin(idlePhase * 1.8 + phase) * .12 + attackStrength * .1));
      ctx.fillStyle = '#365940';
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.quadraticCurveTo(-9, -length * .6, -3, -length);
      ctx.quadraticCurveTo(4, -length * .82, 5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = evolved ? '#f0d7b2' : '#e8c9ae';
      ctx.beginPath();
      ctx.moveTo(-1, -3);
      ctx.quadraticCurveTo(-5, -length * .55, -2, -length * .84);
      ctx.quadraticCurveTo(2, -length * .67, 2, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e2f5c2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-2, -length * .72);
      ctx.stroke();
      ctx.restore();
    };
    earTip(-1, evolved ? 34 : 29, 0);
    earTip(1, evolved ? 38 : 32, 1.7 + earWave * .04);

    ctx.fillStyle = '#e6f4ce';
    ctx.beginPath();
    ctx.ellipse(x - 13, y - 14 + bob, 7, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2d6';
    ctx.fillRect(x + 7, y - 20 + bob, 4, 5);
    ctx.fillStyle = '#38523d';
    ctx.fillRect(x + 9, y - 19 + bob, 2, 4);
    ctx.fillStyle = '#fff9df';
    ctx.fillRect(x + 9, y - 19 + bob, 1, 1);
    ctx.fillStyle = '#df8f94';
    ctx.fillRect(x + 18, y - 12 + bob, 3, 2);
    ctx.strokeStyle = '#437c54';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 8 + bob);
    ctx.quadraticCurveTo(x + 16, y - 6 + bob, x + 18, y - 9 + bob);
    ctx.stroke();
    ctx.fillStyle = '#ecf3c7';
    ctx.beginPath();
    ctx.arc(x - 14, y - 12 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f0d8';
    ctx.beginPath();
    ctx.arc(x - 17, y - 13 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8acb84';
    ctx.fillRect(x - 10, y - 2 + bob, 9, 7 + Math.sin(idlePhase * 1.7) * 1.3);
    ctx.fillRect(x + 4, y - 1 + bob, 9, 7 - Math.sin(idlePhase * 1.7) * 1.3);
    ctx.fillStyle = '#d7efb2';
    ctx.fillRect(x - 9, y + 3 + bob, 7, 2);
    ctx.fillRect(x + 5, y + 3 + bob, 7, 2);

    if (evolved) {
      // Evolved wind hare gains a wide feather mantle and a radiant brow crest.
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#d5efad';
        for (let feather = 0; feather < 4; feather += 1) {
          ctx.beginPath();
          ctx.moveTo(x + side * 8, y - 19 + bob);
          ctx.quadraticCurveTo(
            x + side * (19 + feather * 3),
            y - 35 - flap * 4 + feather * 4 + bob,
            x + side * (34 + feather * 3),
            y - 27 + feather * 7 + bob
          );
          ctx.quadraticCurveTo(x + side * 23, y - 13 + bob, x + side * 8, y - 10 + bob);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#83c781';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + side * 10, y - 17 + bob);
          ctx.lineTo(x + side * (30 + feather * 3), y - 25 + feather * 7 + bob);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#e3f5b5';
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 30 + bob);
      ctx.lineTo(x - 13, y - 41 + bob);
      ctx.lineTo(x - 4, y - 37 + bob);
      ctx.lineTo(x, y - 47 + bob);
      ctx.lineTo(x + 4, y - 37 + bob);
      ctx.lineTo(x + 13, y - 42 + bob);
      ctx.lineTo(x + 8, y - 30 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff5ce';
      ctx.fillRect(x - 1, y - 39 + bob, 3, 4);
      ctx.strokeStyle = '#d6f4b0aa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 17 + bob, 32 + Math.sin(idlePhase * 2.5) * 2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    if (attackStrength > .1) {
      ctx.globalAlpha = attackStrength * .8;
      ctx.strokeStyle = evolved ? '#efffc4' : '#c9f3ad';
      ctx.lineWidth = 2 + attackStrength;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 18 + bob);
      ctx.quadraticCurveTo(x + 24 + attackStrength * 9, y - 30 + bob, x + 35 + attackStrength * 12, y - 16 + bob);
      ctx.quadraticCurveTo(x + 24 + attackStrength * 9, y - 5 + bob, x + 10, y - 18 + bob);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawElementalTower(tower, selected = false) {
    const data = getUnitData(tower);
    const x = Math.round(tower.x);
    const y = Math.round(tower.y);
    const evolved = tower.upgradeCount >= 3;
    const attackDuration = tower.type === 'fire' && tower.attackKind === 'special' ? .92
      : tower.attackKind === 'special' ? .52 : .28;
    const attackStrength = Math.max(0, Math.min(1, (tower.attackTimer || 0) / attackDuration));
    const idlePhase = state.visualTime * 4.1 + x * .07;
    const bob = Math.sin(idlePhase) * 1.8;
    const recoil = attackStrength * 2.4;
    const left = x - 19;
    const top = y - 40;
    const pixel = (color, column, row, width = 1, height = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(left + column * 2, top + row * 2, width * 2, height * 2);
    };

    if (tower.type === 'water') {
      drawWaterCreature(tower, x, y, evolved, attackStrength, idlePhase);
      return;
    }
    if (tower.type === 'earth') {
      drawEarthCreature(tower, x, y, evolved, attackStrength, idlePhase);
      return;
    }
    if (tower.type === 'wind') {
      drawWindCreature(tower, x, y, evolved, attackStrength, idlePhase);
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(idlePhase * .52) * .025 - (tower.aimY || 0) * attackStrength * .055);
    ctx.translate(-x, -y);
    ctx.translate(0, bob);
    ctx.translate(-(tower.aimX ?? 1) * recoil, -(tower.aimY ?? 0) * recoil);

    ctx.fillStyle = '#171a1a99';
    ctx.fillRect(x - 15, y + 3, 30, 6);
    if (selected) {
      ctx.fillStyle = `${data.color}66`;
      ctx.fillRect(x - 13, y + 3, 26, 2);
    }
    if (evolved) {
      ctx.strokeStyle = `${data.special.color}88`;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(x, y - 17, 25 + Math.sin(state.visualTime * 3 + x) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (tower.type === 'fire') {
      ctx.restore();
      drawFireCreature(tower, x, y, evolved, attackStrength, idlePhase);
      return;
    } else if (tower.type === 'water') {
      pixel('#274959', 2, 7, 4, 4); pixel('#274959', 14, 7, 4, 4); pixel('#274959', 16, 9, 3, 3);
      pixel('#274959', 5, 5, 10, 10); pixel('#274959', 6, 12, 9, 6);
      pixel('#274959', 6, 16, 4, 3);
      pixel('#274959', 11, 16, 4, 3);
      pixel('#4c9fba', 3, 7, 2, 3); pixel('#4c9fba', 15, 7, 2, 3);
      pixel('#63c9e6', 6, 6, 9, 9); pixel('#7bd9ec', 8, 7, 6, 7);
      pixel('#a5e8ef', 7, 13, 7, 3); pixel('#3785a2', 15, 10, 3, 2);
      pixel('#fff0d6', 7, 9, 2, 2); pixel('#fff0d6', 13, 9, 2, 2);
      pixel('#244454', 8, 9, 1, 2); pixel('#244454', 14, 9, 1, 2);
      pixel('#d5f5ec', 10, 13, 3, 1);
      pixel('#d5f5ec', 6, 8, 1, 3); pixel('#d5f5ec', 15, 8, 1, 3);
      pixel('#3989a5', 7, 14, 2, 2); pixel('#3989a5', 13, 14, 2, 2);
      pixel('#a5e8ef', 7, 16 + (Math.sin(idlePhase * 1.6) > 0 ? 1 : 0), 3, 1);
      pixel('#a5e8ef', 13, 16 + (Math.sin(idlePhase * 1.6) < 0 ? 1 : 0), 3, 1);
      pixel('#fff4ca', 7, 8, 1, 1); pixel('#fff4ca', 13, 8, 1, 1);
      pixel('#b8eef0', 5, 6, 2, 2); pixel('#b8eef0', 14, 6, 2, 2);
      pixel(attackStrength > .15 ? '#effff1' : '#427b8c', 10, 11, 3, 2);
      if (evolved) {
        pixel('#69d7ed', 2, 3, 2, 4); pixel('#9deaf2', 1, 2, 2, 2); pixel('#69d7ed', 0, 5, 2, 2);
        pixel('#69d7ed', 16, 3, 2, 4); pixel('#9deaf2', 17, 2, 2, 2); pixel('#69d7ed', 18, 5, 2, 2);
        pixel('#b8f5f0', 8, 2, 2, 4); pixel('#e4fff0', 9, 0, 2, 4);
        pixel('#4baec3', 4, 14, 2, 3); pixel('#8ce8ec', 3, 13, 2, 2);
        pixel('#fff4ca', 7, 8, 2, 2); pixel('#fff4ca', 13, 8, 2, 2);
        pixel('#d8fff1', 4, 6, 2, 2); pixel('#d8fff1', 15, 6, 2, 2);
        pixel('#9be4e9', 8, 4, 2, 2); pixel('#9be4e9', 12, 4, 2, 2);
      }
      const bubble = Math.sin(state.visualTime * 3.2 + x * .03) * 2;
      ctx.fillStyle = '#b7f4ed';
      ctx.fillRect(x - 25, y - 20 - bubble, 3, 3);
      ctx.fillRect(x + 23, y - 31 + bubble, 2, 2);
    } else if (tower.type === 'earth') {
      pixel('#3c362d', 3, 7, 12, 8); pixel('#3c362d', 13, 8, 5, 5);
      pixel('#3c362d', 4, 13, 4, 5); pixel('#3c362d', 11, 13, 4, 5);
      pixel('#3c362d', 5, 4, 10, 9); pixel('#3c362d', 7, 2, 6, 3);
      pixel('#856448', 5, 6, 9, 7); pixel('#bb8e5c', 7, 5, 6, 6);
      pixel('#d0a773', 9, 6, 3, 4); pixel('#9b744e', 4, 10, 10, 3);
      pixel('#c9a16a', 14, 9, 3, 3); pixel('#e2bd82', 14, 10, 2, 1);
      pixel('#523c31', 8, 10, 1, 2); pixel('#523c31', 15, 10, 1, 1);
      pixel('#f4e3bd', 15, 9, 1, 1);
      pixel('#ddba7b', 6, 7, 2, 2); pixel('#ddba7b', 12, 11, 2, 2);
      pixel('#6b513d', 7, 8, 1, 2); pixel('#6b513d', 13, 7, 1, 2);
      pixel('#dfbd83', 9, 5, 3, 1); pixel('#826047', 5, 13, 3, 1);
      pixel(attackStrength > .15 ? '#fff0bd' : '#49372f', 14, 10, 1, 1);
      pixel('#78634d', 5, 16 + (Math.sin(idlePhase * 1.4) > 0 ? 1 : 0), 3, 2);
      pixel('#78634d', 12, 16 + (Math.sin(idlePhase * 1.4) < 0 ? 1 : 0), 3, 2);
      if (evolved) {
        pixel('#b88a59', 6, 1, 3, 4); pixel('#e1bc7d', 7, 0, 2, 3);
        pixel('#b88a59', 12, 1, 3, 4); pixel('#e1bc7d', 13, 0, 2, 3);
        pixel('#d6b47a', 2, 8, 3, 4); pixel('#e8cd91', 1, 8, 2, 2);
        pixel('#d6b47a', 14, 6, 3, 3); pixel('#e8cd91', 16, 5, 2, 2);
        pixel('#e9cc8d', 8, 5, 2, 2); pixel('#e9cc8d', 11, 8, 2, 2);
        pixel('#ffe7a4', 15, 9, 1, 1);
        pixel('#f0d99c', 4, 9, 2, 3); pixel('#f0d99c', 13, 6, 2, 2);
        pixel('#a77f52', 7, 14, 2, 2); pixel('#a77f52', 12, 14, 2, 2);
      }
      const stomp = attackStrength * 3;
      ctx.fillStyle = '#b9946355';
      ctx.fillRect(x - 19 - stomp, y + 7, 4, 2);
      ctx.fillRect(x + 15 + stomp, y + 7, 4, 2);
    } else {
      pixel('#34483e', 5, 9, 9, 7); pixel('#34483e', 11, 7, 7, 7);
      pixel('#34483e', 5, 14, 4, 4); pixel('#34483e', 12, 13, 4, 5);
      pixel('#34483e', 5, 2, 4, 9); pixel('#34483e', 12, 0, 4, 11);
      pixel('#9dde9a', 6, 3, 2, 6); pixel('#b5eba7', 13, 1, 2, 8);
      pixel('#75b978', 6, 10, 7, 5); pixel('#9dde9a', 12, 8, 5, 5);
      pixel('#d0efad', 13, 9, 3, 3); pixel('#f0e9ce', 14, 9, 1, 1);
      pixel('#38523f', 15, 10, 1, 1); pixel('#38523f', 9, 11, 1, 2);
      pixel('#e6dda9', 7, 16 + (Math.sin(idlePhase * 1.9) > 0 ? 1 : 0), 3, 2);
      pixel('#e6dda9', 13, 16 + (Math.sin(idlePhase * 1.9) < 0 ? 1 : 0), 3, 2);
      pixel('#d8e6a1', 3, 11, 3, 3);
      pixel('#c8e99e', 6, 6, 2, 2); pixel('#c8e99e', 13, 5, 2, 2);
      pixel('#eaf3c2', 14, 8, 1, 1); pixel('#eaf3c2', 16, 8, 1, 1);
      pixel('#74b27a', 7, 13, 2, 2); pixel('#74b27a', 13, 13, 2, 2);
      pixel(attackStrength > .15 ? '#fff3c6' : '#395840', 15, 10, 1, 1);
      if (evolved) {
        pixel('#c1eaa8', 1, 6, 3, 5); pixel('#e5f4b0', 0, 4, 2, 4);
        pixel('#c1eaa8', 16, 5, 3, 5); pixel('#e5f4b0', 18, 3, 2, 4);
        pixel('#a5e59d', 2, 9, 2, 5); pixel('#a5e59d', 17, 8, 2, 5);
        pixel('#c8f2ab', 7, 0, 3, 3); pixel('#e9f4b7', 8, 0, 2, 2);
        pixel('#d0efad', 12, 7, 2, 2); pixel('#d0efad', 15, 9, 2, 2);
        pixel('#ecf6c1', 4, 7, 2, 2); pixel('#ecf6c1', 15, 6, 2, 2);
        pixel('#a9df98', 7, 14, 2, 2); pixel('#a9df98', 13, 14, 2, 2);
      }
      const earFlick = Math.sin(state.visualTime * 5 + x * .04) * 2;
      ctx.fillStyle = '#d9efaa';
      ctx.fillRect(x - 11, y - 36 + earFlick, 3, 5);
      ctx.fillRect(x + 11, y - 40 - earFlick, 3, 5);
    }

    if (tower.specialUnlocked && tower.specialTimer <= 0) {
      ctx.globalAlpha = .9;
      ctx.fillStyle = '#fff4d3';
      ctx.fillRect(x - 2, y - 43, 4, 4);
      ctx.fillRect(x - 22, y - 17, 3, 3);
      ctx.fillRect(x + 19, y - 12, 3, 3);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawEnemy(enemy) {
    const scale = enemy.type === 'boss' ? 1 : 1;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#3a352f77';
    ctx.beginPath();
    ctx.ellipse(1, enemy.radius * .7, enemy.radius * 1.05, enemy.radius * .52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.hitFlash ? '#fff1cb' : enemy.color;
    ctx.beginPath();
    if (enemy.type === 'armoured') {
      for (let i = 0; i < 6; i += 1) {
        const angle = Math.PI / 3 * i - Math.PI / 6;
        ctx.lineTo(Math.cos(angle) * enemy.radius, Math.sin(angle) * enemy.radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d1d7bc';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (enemy.type === 'fast') {
      ctx.moveTo(-enemy.radius, 0);
      ctx.lineTo(0, -enemy.radius);
      ctx.lineTo(enemy.radius + 3, 0);
      ctx.lineTo(0, enemy.radius);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
      ctx.fill();
      if (enemy.type === 'boss') {
        ctx.strokeStyle = '#f2c578';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#ead38a';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♛', 0, 4);
      }
    }
    ctx.fillStyle = '#24302d';
    ctx.beginPath();
    ctx.arc(3, -2, Math.max(1.7, enemy.radius * .16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const width = enemy.radius * 2.1;
    const y = enemy.y - enemy.radius - 8;
    ctx.fillStyle = '#171719';
    ctx.fillRect(enemy.x - width / 2 - 1, y - 1, width + 2, 5);
    ctx.fillStyle = '#64433a';
    ctx.fillRect(enemy.x - width / 2, y, width, 3);
    ctx.fillStyle = enemy.health / enemy.maxHealth < .28 ? '#f07857' : '#bbd986';
    ctx.fillRect(enemy.x - width / 2, y, width * Math.max(0, enemy.health / enemy.maxHealth), 3);
    if (enemy.poisonTimer > 0 || enemy.burnTimer > 0 || enemy.slow > 0) {
      ctx.fillStyle = enemy.poisonTimer > 0 ? '#a2e18d' : enemy.burnTimer > 0 ? '#ff9a4c' : '#8be1ee';
      ctx.fillRect(enemy.x - 2, y - 5, 4, 2);
    }
    if (enemy.id === state.hoverEnemy) {
      const label = `${Math.ceil(enemy.health)} / ${Math.ceil(enemy.maxHealth)} HP`;
      ctx.font = 'bold 9px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181a1d';
      ctx.strokeText(label, enemy.x, y - 8);
      ctx.fillStyle = '#fff0d4';
      ctx.fillText(label, enemy.x, y - 8);
      ctx.textAlign = 'start';
    }
  }

  function drawParticles() {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      const size = particle.size * (.45 + particle.life / particle.maxLife * .55);
      if (particle.square) {
        ctx.fillRect(Math.round(particle.x), Math.round(particle.y), size, size);
      } else {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCombatText() {
    for (const item of state.combatText) {
      ctx.globalAlpha = Math.min(1, item.life / .2);
      ctx.font = `${item.strong ? '800 10px' : '700 9px'} "Manrope", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1c1c20';
      ctx.strokeText(item.text, item.x, item.y);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y);
    }
    ctx.textAlign = 'start';
    ctx.globalAlpha = 1;
  }

  function drawFireSpecialEffect(effect, progress, fade) {
    const { x, y, radius } = effect;
    const rise = Math.min(1, progress / .48);
    const spread = Math.min(1, progress / .56);
    const vanish = Math.max(0, 1 - Math.max(0, progress - .58) / .42);
    ctx.save();

    // A cracked, expanding seal marks the ground before the phoenix rises.
    ctx.globalAlpha = fade * .88;
    ctx.strokeStyle = '#ff682f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, radius * (.15 + progress * .8), radius * (.09 + progress * .38), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffca67';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, radius * (.08 + progress * .7), radius * (.05 + progress * .31), 0, .1, Math.PI * 1.9);
    ctx.stroke();
    for (let crack = 0; crack < 8; crack += 1) {
      const angle = crack * Math.PI / 4 + .12;
      const inner = radius * .14;
      const outer = radius * (.24 + spread * .68);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * inner, y + 5 + Math.sin(angle) * inner * .48);
      ctx.lineTo(x + Math.cos(angle + .08) * outer * .62, y + 5 + Math.sin(angle + .08) * outer * .36);
      ctx.lineTo(x + Math.cos(angle - .05) * outer, y + 5 + Math.sin(angle - .05) * outer * .48);
      ctx.stroke();
    }

    // Twin swept wings form a clear phoenix silhouette instead of a fireball.
    ctx.globalAlpha = fade * vanish;
    const wingSpan = radius * (.22 + spread * .84);
    const wingLift = radius * (.18 + rise * .28);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x, y - rise * 15);
      ctx.scale(side, 1);
      ctx.fillStyle = '#9e3325';
      ctx.beginPath();
      ctx.moveTo(3, -8);
      ctx.quadraticCurveTo(wingSpan * .44, -wingLift * 1.8, wingSpan, -wingLift * 1.4);
      ctx.quadraticCurveTo(wingSpan * .8, -wingLift * .56, wingSpan * .66, 5);
      ctx.quadraticCurveTo(wingSpan * .4, -wingLift * .23, 3, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f0522d';
      ctx.beginPath();
      ctx.moveTo(5, -6);
      ctx.quadraticCurveTo(wingSpan * .38, -wingLift * 1.56, wingSpan * .88, -wingLift * 1.31);
      ctx.quadraticCurveTo(wingSpan * .68, -wingLift * .58, wingSpan * .57, 1);
      ctx.quadraticCurveTo(wingSpan * .32, -wingLift * .18, 5, 6);
      ctx.closePath();
      ctx.fill();

      for (let feather = 0; feather < 4; feather += 1) {
        const startX = wingSpan * (.26 + feather * .13);
        const startY = -wingLift * (1.03 - feather * .13);
        ctx.strokeStyle = feather % 2 ? '#ffb348' : '#ffe08a';
        ctx.lineWidth = 3 - feather * .35;
        ctx.beginPath();
        ctx.moveTo(6, -4 + feather * 3);
        ctx.quadraticCurveTo(startX * .7, startY - 5, startX, startY + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Body, swept crest, and streaming tail make the special read as a rising bird.
    ctx.fillStyle = '#b83b27';
    ctx.beginPath();
    ctx.moveTo(x, y - 33 - rise * 17);
    ctx.lineTo(x + 11, y - 16 - rise * 17);
    ctx.lineTo(x + 8, y + 10 - rise * 17);
    ctx.lineTo(x, y + 21 - rise * 17);
    ctx.lineTo(x - 8, y + 10 - rise * 17);
    ctx.lineTo(x - 11, y - 16 - rise * 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8b38';
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 5 - rise * 17);
    ctx.quadraticCurveTo(x, y + 6 - rise * 17, x + 5, y - 5 - rise * 17);
    ctx.lineTo(x + 2, y + 13 - rise * 17);
    ctx.lineTo(x, y + 19 - rise * 17);
    ctx.lineTo(x - 2, y + 13 - rise * 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0a0';
    ctx.fillRect(x - 2, y - 19 - rise * 17, 4, 4);
    ctx.fillStyle = '#ffbf52';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 27 - rise * 17);
    ctx.lineTo(x - 11, y - 43 - rise * 17);
    ctx.lineTo(x - 2, y - 34 - rise * 17);
    ctx.lineTo(x + 3, y - 47 - rise * 17);
    ctx.lineTo(x + 4, y - 31 - rise * 17);
    ctx.lineTo(x + 11, y - 39 - rise * 17);
    ctx.lineTo(x + 5, y - 23 - rise * 17);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = 2;
    ctx.globalAlpha = fade * vanish * .9;
    for (let trail = 0; trail < 3; trail += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (trail - 1) * 4, y + 13 - rise * 17);
      ctx.quadraticCurveTo(x + (trail - 1) * 8, y + 27, x + (trail - 1) * 13, y + 37 + progress * 10);
      ctx.stroke();
    }

    // Small streaks radiate from the impact, with no central orb.
    for (let spark = 0; spark < 16; spark += 1) {
      const angle = spark * Math.PI * 2 / 16 + progress * .16;
      const distance = radius * (.3 + spread * .66);
      const sx = x + Math.cos(angle) * distance;
      const sy = y + Math.sin(angle) * distance * .54;
      ctx.strokeStyle = spark % 3 ? '#ff9b3c' : '#fff0a0';
      ctx.lineWidth = spark % 4 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(angle) * 7, sy + Math.sin(angle) * 5 - 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEffects() {
    for (const effect of state.effects) {
      const progress = 1 - effect.life / effect.maxLife;
      const fade = 1 - progress;
      if (effect.kind === 'fireSpecial') {
        drawFireSpecialEffect(effect, progress, fade);
      } else if (effect.kind === 'fireImpact') {
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#ffbb54';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(effect.x, effect.y, effect.radius * (.2 + progress), effect.radius * (.1 + progress * .6), -.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff0a0';
        ctx.fillRect(effect.x - 2, effect.y - 5 - progress * 7, 3, 3);
        ctx.fillStyle = '#f45a30';
        ctx.fillRect(effect.x + 4, effect.y - 2 - progress * 4, 3, 3);
        ctx.globalAlpha = 1;
      } else if (effect.kind === 'fire') {
        ctx.globalAlpha = fade;
        for (let i = 0; i < 12; i += 1) {
          const angle = i * Math.PI / 6;
          const distance = effect.radius * (.3 + progress * .7);
          const size = 5 + (i % 3) * 2;
          ctx.fillStyle = i % 2 ? '#ffd178' : '#f06e39';
          ctx.fillRect(effect.x + Math.cos(angle) * distance - size / 2, effect.y + Math.sin(angle) * distance - size / 2, size, size);
        }
        ctx.globalAlpha = 1;
      } else if (effect.kind === 'water') {
        ctx.globalAlpha = fade;
        for (let ring = 0; ring < 4; ring += 1) {
          ctx.strokeStyle = ring % 2 ? '#c1f5f2' : effect.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(effect.x, effect.y, effect.radius * (.25 + progress * .7) + ring * 5, effect.radius * (.16 + progress * .42) + ring * 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (effect.kind === 'earth') {
        ctx.globalAlpha = fade;
        for (let i = 0; i < 9; i += 1) {
          const angle = i * Math.PI * 2 / 9;
          const distance = effect.radius * (.3 + progress * .65);
          const x = effect.x + Math.cos(angle) * distance;
          const y = effect.y + Math.sin(angle) * distance;
          ctx.fillStyle = i % 2 ? '#987447' : '#e0b36f';
          ctx.fillRect(x - 5, y - 5, 10, 10);
          ctx.fillStyle = '#edd39b';
          ctx.fillRect(x - 2, y - 8, 4, 4);
        }
        ctx.strokeStyle = '#e0b36f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(effect.x, effect.y, effect.radius * (.25 + progress * .72), 10 + progress * 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (effect.kind === 'wind') {
        ctx.globalAlpha = fade;
        for (let spiral = 0; spiral < 4; spiral += 1) {
          ctx.strokeStyle = spiral % 2 ? '#d3ffc4' : effect.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let step = 0; step <= 24; step += 1) {
            const angle = step * .42 + spiral * Math.PI / 2 + progress * 2;
            const distance = effect.radius * (.08 + step / 24 * (.35 + progress * .55));
            const x = effect.x + Math.cos(angle) * distance;
            const y = effect.y + Math.sin(angle) * distance * .72;
            if (step === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.25 + progress), 0, Math.PI * 2);
        ctx.strokeStyle = `${effect.color}${Math.round(180 * fade).toString(16).padStart(2, '0')}`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    for (const projectile of state.projectiles) {
      if (projectile.beam) {
        ctx.globalAlpha = projectile.life / projectile.maxLife;
        ctx.strokeStyle = projectile.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(projectile.fromX, projectile.fromY);
        ctx.lineTo(projectile.x, projectile.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (projectile.element === 'fire') {
        ctx.save();
        ctx.translate(projectile.x, projectile.y);
        ctx.rotate(projectile.angle || 0);
        ctx.globalAlpha = .68;
        ctx.strokeStyle = '#e64b2c';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-17, 1);
        ctx.quadraticCurveTo(-8, -5, 1, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ffae45';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.quadraticCurveTo(-7, -3, 1, 0);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.shadowColor = '#ff732f';
        ctx.shadowBlur = 12;
        const flame = ctx.createLinearGradient(-7, 0, 9, 0);
        flame.addColorStop(0, '#e34b2c');
        flame.addColorStop(.58, '#ff9a39');
        flame.addColorStop(1, '#fff0a0');
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.moveTo(-7, -4);
        ctx.quadraticCurveTo(-2, -3, 1, -8);
        ctx.lineTo(3, -3);
        ctx.lineTo(9, 0);
        ctx.lineTo(2, 4);
        ctx.quadraticCurveTo(-3, 3, -7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff8c4';
        ctx.fillRect(3, -2, 4, 4);
        const flicker = Math.sin(state.visualTime * 32 + projectile.x) * 2;
        ctx.fillStyle = '#ffd36e';
        ctx.fillRect(-10, -5 + flicker, 3, 2);
        ctx.fillStyle = '#f35b31';
        ctx.fillRect(-15, 3 - flicker, 2, 2);
        ctx.restore();
      } else {
        ctx.globalAlpha = .38;
        ctx.strokeStyle = projectile.color;
        ctx.lineWidth = projectile.element === 'earth' ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(projectile.previousX ?? projectile.x, projectile.previousY ?? projectile.y);
        ctx.lineTo(projectile.x, projectile.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = projectile.color;
        const size = projectile.element === 'earth' ? 8 : projectile.element === 'water' ? 6 : 5;
        ctx.fillRect(Math.round(projectile.x - size / 2), Math.round(projectile.y - size / 2), size, size);
        ctx.fillStyle = '#fff0bd';
        ctx.fillRect(Math.round(projectile.x - 1), Math.round(projectile.y - 1), 2, 2);
      }
    }
  }

  function drawPlacementPreview() {
    if (!state.selectedBuild) return;
    const data = towersData[state.selectedBuild];
    const farmLimitReached = state.selectedBuild === 'farm' && state.towers.filter((tower) => tower.type === 'farm').length >= maxFarms;
    const valid = canPlace(state.mouse.x, state.mouse.y) && state.coins >= data.cost && !farmLimitReached;
    if (data.range) {
      ctx.beginPath();
      ctx.arc(state.mouse.x, state.mouse.y, data.range, 0, Math.PI * 2);
      ctx.fillStyle = valid ? '#d9efb424' : '#ee91842b';
      ctx.fill();
      ctx.strokeStyle = valid ? '#e3f2c080' : '#ed8e7c99';
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = .85;
    if (state.selectedBuild === 'farm') {
      drawFarm({ x: state.mouse.x, y: state.mouse.y, upgradeCount: 0 });
    } else {
      drawElementalTower({ type: state.selectedBuild, x: state.mouse.x, y: state.mouse.y, specialUnlocked: false }, false);
    }
    ctx.globalAlpha = 1;
    if (!valid) {
      ctx.strokeStyle = '#ff9584';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(state.mouse.x - 7, state.mouse.y - 7);
      ctx.lineTo(state.mouse.x + 7, state.mouse.y + 7);
      ctx.moveTo(state.mouse.x + 7, state.mouse.y - 7);
      ctx.lineTo(state.mouse.x - 7, state.mouse.y + 7);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.save();
    if (state.shake > 0) {
      const shake = state.shake * 18;
      ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    }
    drawBackground();
    state.towers.forEach(drawTower);
    state.enemies.forEach(drawEnemy);
    drawEffects();
    drawParticles();
    drawCombatText();
    drawPlacementPreview();
    if (state.paused) {
      ctx.fillStyle = '#14202c61';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f4f1de';
      ctx.font = '800 23px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BATTLE PAUSED', canvas.width / 2, canvas.height / 2);
      ctx.textAlign = 'start';
    }
    ctx.restore();
  }

  function frame(time) {
    const dt = Math.min(.05, (time - state.lastTime) / 1000 || 0);
    state.lastTime = time;
    update(dt * state.speed);
    draw();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('mousemove', (event) => {
    state.mouse = worldPoint(event);
    const found = [...state.towers].reverse().find((tower) => Math.hypot(tower.x - state.mouse.x, tower.y - state.mouse.y) < 36);
    const enemy = [...state.enemies].reverse().find((item) => Math.hypot(item.x - state.mouse.x, item.y - state.mouse.y) < item.radius + 6);
    state.hoverTower = found ? found.id : null;
    state.hoverEnemy = enemy ? enemy.id : null;
    if (!state.selectedBuild) canvas.style.cursor = found || enemy ? 'pointer' : 'crosshair';
  });
  canvas.addEventListener('mouseleave', () => { state.hoverTower = null; state.hoverEnemy = null; });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    cancelBuild();
  });
  ui.start.addEventListener('click', startWave);
  ui.pause.addEventListener('click', () => {
    if (state.gameOver) return;
    state.paused = !state.paused;
    refreshUI();
  });
  ui.restart.addEventListener('click', resetGame);
  ui.gameOverAction.addEventListener('click', resetGame);
  ui.speed.addEventListener('click', () => {
    state.speed = state.speed === 1 ? 2 : 1;
    refreshUI();
    showToast(`Game speed set to ${state.speed}×`, 'success');
  });

  function cancelBuild() {
    if (!state.selectedBuild) return;
    state.selectedBuild = null;
    ui.placementHint.classList.add('hidden');
    canvas.style.cursor = 'default';
    renderShop();
    hideToast();
  }

  function handleKeyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    const isTyping = target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if (isTyping) return;
    if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault();
      if (state.selectedBuild) cancelBuild();
      else if (state.selectedTower) {
        state.selectedTower = null;
        refreshUI();
      }
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      if (!state.active) startWave();
      return;
    }
    if (event.key.toLowerCase() === 'p') {
      ui.pause.click();
      return;
    }
    if (event.key.toLowerCase() === 'f') {
      ui.speed.click();
      return;
    }
    if (event.key.toLowerCase() === 'u' && state.selectedTower) {
      upgradeSelected();
      return;
    }
    if (/^[1-5]$/.test(event.key)) {
      const card = ui.shop.children[Number(event.key) - 1];
      card?.click();
    }
  }
  document.addEventListener('keydown', handleKeyboard);

  function resetGame() {
    state.coins = 150;
    state.lives = 20;
    state.wave = 0;
    state.towers = [];
    state.enemies = [];
    state.projectiles = [];
    state.effects = [];
    state.particles = [];
    state.combatText = [];
    state.selectedBuild = null;
    state.selectedTower = null;
    state.active = false;
    state.paused = false;
    state.gameOver = false;
    state.spawnQueue = [];
    state.breakTimer = 0;
    state.spawnTimer = 0;
    state.uiTimer = 0;
    state.visualTime = 0;
    state.speed = 1;
    state.shake = 0;
    hideToast();
    ui.overlay.classList.add('hidden');
    ui.placementHint.classList.add('hidden');
    canvas.style.cursor = 'crosshair';
    refreshUI();
  }

  refreshUI();
  requestAnimationFrame(frame);
})();
