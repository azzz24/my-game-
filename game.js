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
    overlayEyebrow: $('#overlay-eyebrow'), overlayAction: $('#overlay-action'),
    placementHint: $('#placement-hint'), battleStatus: $('#battle-status'),
    waveBadge: $('#wave-badge'), waveTitle: $('#wave-title'), waveSubtitle: $('#wave-subtitle'),
    nextWaveNumber: $('#next-wave-number'), nextWaveThreat: $('#next-wave-threat'),
    nextWaveNote: $('#next-wave-note'), threatBars: document.querySelectorAll('.threat-meter i')
  };

  const towersData = {
    archer: { name: 'Archer Tower', icon: '⌁', cost: 50, damage: 15, range: 138, cooldown: .72, color: '#b5d77f', description: 'Balanced · Single target' },
    cannon: { name: 'Cannon Tower', icon: '◉', cost: 85, damage: 46, range: 118, cooldown: 1.8, color: '#e1b06d', description: 'Heavy · Splash damage' },
    ice: { name: 'Frost Tower', icon: '❄', cost: 70, damage: 8, range: 126, cooldown: .92, color: '#92d5df', description: 'Chills · Slows enemies' },
    laser: { name: 'Arc Tower', icon: 'ϟ', cost: 120, damage: 10, range: 150, cooldown: .2, color: '#dd9ad7', description: 'Rapid · Piercing beam' }
  };
  const path = [
    { x: -28, y: 120 }, { x: 180, y: 120 }, { x: 180, y: 300 },
    { x: 390, y: 300 }, { x: 390, y: 140 }, { x: 630, y: 140 },
    { x: 630, y: 430 }, { x: 820, y: 430 }, { x: 820, y: 250 },
    { x: 1030, y: 250 }
  ];
  const state = {
    coins: 150, lives: 20, wave: 0, towers: [], enemies: [], projectiles: [], effects: [],
    selectedBuild: null, selectedTower: null, mouse: { x: -100, y: -100 },
    active: false, paused: false, gameOver: false, spawnQueue: [], spawnTimer: 0,
    breakTimer: 0, lastTime: 0, nextEnemyId: 0, hoverTower: null, uiTimer: 0
  };

  function renderShop() {
    ui.shop.innerHTML = '';
    Object.entries(towersData).forEach(([type, tower]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `tower-card${state.selectedBuild === type ? ' selected' : ''}${state.coins < tower.cost ? ' unaffordable' : ''}`;
      button.setAttribute('aria-label', `Select ${tower.name}, costs ${tower.cost} coins`);
      button.innerHTML = `<span class="tower-art ${type}">${tower.icon}</span><span class="tower-card-copy"><strong>${tower.name}</strong><small>${tower.description}</small></span><span class="tower-price">◈ ${tower.cost}</span>`;
      button.addEventListener('click', () => {
        if (state.coins < tower.cost) return;
        state.selectedBuild = state.selectedBuild === type ? null : type;
        state.selectedTower = null;
        renderShop();
        renderSelection();
        ui.placementHint.classList.toggle('hidden', !state.selectedBuild);
        canvas.style.cursor = state.selectedBuild ? 'crosshair' : 'default';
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
    const data = towersData[tower.type];
    const upgradeCost = Math.round(data.cost * (.72 + tower.level * .43));
    const maxed = tower.level >= 5;
    ui.selection.innerHTML = `<div class="selected-tower-head"><span class="tower-art ${tower.type}">${data.icon}</span><span><strong>${data.name}</strong><small>LEVEL ${tower.level}</small></span></div>
      <div class="tower-stats"><span>Damage<strong>${Math.round(tower.damage)}</strong></span><span>Range<strong>${Math.round(tower.range)}</strong></span><span>Fire rate<strong>${(1 / tower.cooldown).toFixed(1)}/s</strong></span></div>
      <button class="upgrade-button" type="button" ${maxed || state.coins < upgradeCost ? 'disabled' : ''}><span>${maxed ? 'MAX LEVEL' : '⬆ UPGRADE TOWER'}</span><span>${maxed ? '★' : `◈ ${upgradeCost}`}</span></button>
      <button class="sell-button" type="button">Sell tower · +${Math.floor(data.cost * .6)} ◈</button>`;
    ui.selection.querySelector('.upgrade-button').addEventListener('click', upgradeSelected);
    ui.selection.querySelector('.sell-button').addEventListener('click', sellSelected);
  }

  function refreshUI() {
    ui.coins.textContent = state.coins;
    ui.lives.textContent = state.lives;
    ui.wave.textContent = state.wave;
    ui.towerCount.textContent = `${state.towers.length} BUILT`;
    renderShop();
    renderSelection();
    ui.start.disabled = state.active || state.gameOver || state.paused;
    ui.start.innerHTML = state.wave === 0 ? 'START WAVE <span>→</span>' : 'START NEXT WAVE <span>→</span>';
    ui.pause.textContent = state.paused ? '▶' : 'Ⅱ';
    ui.pause.setAttribute('aria-label', state.paused ? 'Resume game' : 'Pause game');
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
    ui.waveSubtitle.textContent = state.active ? `${state.spawnQueue.length + state.enemies.length} enemies remain on the field.` : state.wave ? 'Your defences held. Take a moment to prepare.' : 'The trail is clear. Prepare your defences.';
  }

  function startWave() {
    if (state.active || state.gameOver || state.paused) return;
    state.wave += 1;
    state.active = true;
    state.breakTimer = 0;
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
    if (!tower || tower.level >= 5) return;
    const cost = Math.round(towersData[tower.type].cost * (.72 + tower.level * .43));
    if (state.coins < cost) return;
    state.coins -= cost;
    tower.level += 1;
    tower.damage *= 1.3;
    tower.range += 9;
    tower.cooldown *= .91;
    refreshUI();
  }

  function sellSelected() {
    const index = state.towers.findIndex((tower) => tower.id === state.selectedTower);
    if (index < 0) return;
    state.coins += Math.floor(towersData[state.towers[index].type].cost * .6);
    state.towers.splice(index, 1);
    state.selectedTower = null;
    refreshUI();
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
      const data = towersData[state.selectedBuild];
      if (state.coins >= data.cost && canPlace(point.x, point.y)) {
        state.coins -= data.cost;
        const tower = {
          id: `${Date.now()}-${Math.random()}`, type: state.selectedBuild, x: point.x, y: point.y,
          damage: data.damage, range: data.range, cooldown: data.cooldown, timer: .2, level: 1
        };
        state.towers.push(tower);
        state.selectedTower = tower.id;
        state.selectedBuild = null;
        ui.placementHint.classList.add('hidden');
        canvas.style.cursor = 'default';
        refreshUI();
      }
      return;
    }
    const clickedTower = [...state.towers].reverse().find((tower) => Math.hypot(tower.x - point.x, tower.y - point.y) < 20);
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

  function damageEnemy(enemy, damage, slow = 0) {
    enemy.health -= damage * (1 - enemy.armor);
    enemy.hitFlash = .09;
    if (slow) {
      enemy.slow = Math.max(enemy.slow, slow);
      enemy.slowTimer = 1.15;
    }
    if (enemy.health <= 0) {
      state.coins += enemy.reward;
      state.effects.push({ x: enemy.x, y: enemy.y, radius: enemy.radius, life: .34, maxLife: .34, color: '#d9e59c' });
      return true;
    }
    return false;
  }

  function updateTowers(dt) {
    for (const tower of state.towers) {
      tower.timer -= dt;
      if (tower.timer > 0) continue;
      const target = state.enemies.filter((enemy) => Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.range)
        .sort((a, b) => b.segment - a.segment || b.progress - a.progress)[0];
      if (!target) continue;
      const data = towersData[tower.type];
      tower.timer = tower.cooldown;
      if (tower.type === 'laser') {
        const kills = damageEnemy(target, tower.damage);
        state.projectiles.push({ x: target.x, y: target.y, fromX: tower.x, fromY: tower.y, life: .12, maxLife: .12, color: data.color, beam: true });
        if (kills) state.enemies = state.enemies.filter((enemy) => enemy.id !== target.id);
      } else {
        state.projectiles.push({
          x: tower.x, y: tower.y, targetId: target.id, damage: tower.damage, speed: tower.type === 'cannon' ? 280 : 420,
          color: data.color, slow: tower.type === 'ice' ? .48 : 0, splash: tower.type === 'cannon' ? 49 : 0,
          radius: tower.type === 'cannon' ? 5 : 3
        });
      }
    }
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
        if (projectile.splash) {
          for (const enemy of [...state.enemies]) {
            if (Math.hypot(enemy.x - target.x, enemy.y - target.y) <= projectile.splash && damageEnemy(enemy, projectile.damage)) {
              state.enemies = state.enemies.filter((item) => item.id !== enemy.id);
            }
          }
          state.effects.push({ x: target.x, y: target.y, radius: projectile.splash, life: .25, maxLife: .25, color: '#e7aa68' });
        } else if (damageEnemy(target, projectile.damage, projectile.slow)) {
          state.enemies = state.enemies.filter((enemy) => enemy.id !== target.id);
        }
        state.projectiles.splice(i, 1);
      } else {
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
        if (moveEnemy(enemy, enemy.speed * (1 - enemy.slow) * dt)) {
          state.enemies.splice(i, 1);
          state.lives -= 1;
          if (state.lives <= 0) endGame();
        }
      }
      updateTowers(dt);
      updateProjectiles(dt);
      if (state.active && !state.spawnQueue.length && !state.enemies.length) {
        state.active = false;
        state.coins += 15 + state.wave * 2;
        state.breakTimer = 5;
        refreshUI();
      }
    } else if (state.wave && state.breakTimer > 0) {
      state.breakTimer = Math.max(0, state.breakTimer - dt);
      if (state.breakTimer === 0) startWave();
    }
    for (let i = state.effects.length - 1; i >= 0; i -= 1) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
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
    ui.overlayAction.textContent = 'PLAY AGAIN  →';
    refreshUI();
  }

  function drawBackground() {
    ctx.fillStyle = '#879b68';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y += 38) {
      for (let x = 0; x < canvas.width; x += 38) {
        const variation = ((Math.floor(x / 38) * 13 + Math.floor(y / 38) * 7) % 4);
        ctx.fillStyle = ['#829663', '#899c6d', '#859868', '#8ca071'][variation];
        ctx.fillRect(x, y, 37, 37);
        if ((x * 3 + y * 7) % 11 === 0) {
          ctx.fillStyle = '#a3ae7b55';
          ctx.beginPath();
          ctx.arc(x + 11, y + 22, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    drawPath();
    drawScenery();
  }

  function drawPath() {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    path.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = '#9b8b65';
    ctx.lineWidth = 72;
    ctx.stroke();
    ctx.strokeStyle = '#b7a77e';
    ctx.lineWidth = 62;
    ctx.stroke();
    ctx.strokeStyle = '#c2b38b';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 12]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawScenery() {
    const trees = [
      [75, 58, 1], [92, 82, .72], [302, 65, .85], [330, 78, .65], [503, 63, 1.08],
      [537, 81, .7], [743, 72, .9], [929, 97, 1.05], [956, 115, .65], [72, 222, .8],
      [88, 247, .65], [270, 203, .82], [303, 221, 1.15], [458, 212, .68], [477, 240, .9],
      [731, 213, 1.03], [761, 230, .7], [954, 344, .82], [936, 371, .68], [74, 384, 1],
      [103, 413, .7], [283, 407, .93], [300, 439, .7], [518, 509, 1.12], [546, 532, .7],
      [733, 515, .83], [775, 532, .7], [934, 543, 1.08], [100, 550, .83], [336, 544, .7]
    ];
    for (const [x, y, scale] of trees) {
      ctx.fillStyle = '#42583e44';
      ctx.beginPath();
      ctx.ellipse(x + 5, y + 10, 15 * scale, 9 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#496346';
      ctx.beginPath();
      ctx.arc(x, y + 4, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#59764a';
      ctx.beginPath();
      ctx.arc(x - 4 * scale, y - 2 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#719056';
      ctx.beginPath();
      ctx.arc(x + 3 * scale, y - 5 * scale, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e9d8a4';
    ctx.beginPath();
    ctx.arc(path[0].x + 24, path[0].y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7dfbc';
    ctx.font = 'bold 9px "DM Sans", sans-serif';
    ctx.fillText('INCOMING', 17, 100);
    ctx.fillStyle = '#59714d';
    ctx.fillRect(938, 226, 17, 49);
    ctx.fillRect(965, 226, 17, 49);
    ctx.fillStyle = '#d9e1bd';
    ctx.fillRect(934, 217, 51, 11);
    ctx.fillRect(934, 273, 51, 11);
  }

  function drawTower(tower) {
    const data = towersData[tower.type];
    const selected = tower.id === state.selectedTower;
    const hovered = state.hoverTower === tower.id;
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
    ctx.fillStyle = '#28372977';
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 13, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = selected ? '#f0d992' : '#655e47';
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = data.color;
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23302d';
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eff2d6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tower.x - 6, tower.y - 7);
    ctx.lineTo(tower.x + 6, tower.y + 7);
    ctx.stroke();
    if (tower.level > 1) {
      ctx.fillStyle = '#f2d578';
      ctx.font = 'bold 9px "DM Sans", sans-serif';
      ctx.fillText(`★${tower.level}`, tower.x + 10, tower.y - 11);
    }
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
    ctx.fillStyle = '#293631';
    ctx.fillRect(enemy.x - width / 2, y, width, 3);
    ctx.fillStyle = enemy.health / enemy.maxHealth < .28 ? '#e87968' : '#b4d57c';
    ctx.fillRect(enemy.x - width / 2, y, width * Math.max(0, enemy.health / enemy.maxHealth), 3);
  }

  function drawEffects() {
    for (const effect of state.effects) {
      const progress = 1 - effect.life / effect.maxLife;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius * (0.25 + progress), 0, Math.PI * 2);
      ctx.strokeStyle = `${effect.color}${Math.round(180 * (1 - progress)).toString(16).padStart(2, '0')}`;
      ctx.lineWidth = 3;
      ctx.stroke();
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
      } else {
        ctx.fillStyle = projectile.color;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f5e5bb99';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function drawPlacementPreview() {
    if (!state.selectedBuild) return;
    const data = towersData[state.selectedBuild];
    const valid = canPlace(state.mouse.x, state.mouse.y) && state.coins >= data.cost;
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, data.range, 0, Math.PI * 2);
    ctx.fillStyle = valid ? '#d9efb424' : '#ee91842b';
    ctx.fill();
    ctx.strokeStyle = valid ? '#e3f2c080' : '#ed8e7c99';
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = .72;
    ctx.fillStyle = valid ? data.color : '#dc8c7d';
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw() {
    drawBackground();
    state.towers.forEach(drawTower);
    state.enemies.forEach(drawEnemy);
    drawEffects();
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
  }

  function frame(time) {
    const dt = Math.min(.05, (time - state.lastTime) / 1000 || 0);
    state.lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('mousemove', (event) => {
    state.mouse = worldPoint(event);
    const found = [...state.towers].reverse().find((tower) => Math.hypot(tower.x - state.mouse.x, tower.y - state.mouse.y) < 20);
    state.hoverTower = found ? found.id : null;
    if (!state.selectedBuild) canvas.style.cursor = found ? 'pointer' : 'crosshair';
  });
  canvas.addEventListener('mouseleave', () => { state.hoverTower = null; });
  ui.start.addEventListener('click', startWave);
  ui.pause.addEventListener('click', () => {
    if (state.gameOver) return;
    state.paused = !state.paused;
    refreshUI();
  });
  ui.restart.addEventListener('click', resetGame);
  ui.overlayAction.addEventListener('click', () => {
    if (state.gameOver) resetGame();
    else {
      ui.overlay.classList.add('hidden');
      startWave();
    }
  });

  function resetGame() {
    state.coins = 150;
    state.lives = 20;
    state.wave = 0;
    state.towers = [];
    state.enemies = [];
    state.projectiles = [];
    state.effects = [];
    state.selectedBuild = null;
    state.selectedTower = null;
    state.active = false;
    state.paused = false;
    state.gameOver = false;
    state.spawnQueue = [];
    state.breakTimer = 0;
    ui.overlay.classList.remove('hidden');
    ui.overlayEyebrow.textContent = 'THE REALM NEEDS YOU';
    ui.overlayTitle.textContent = 'Ready, Commander?';
    ui.overlayMessage.textContent = 'Enemies are gathering beyond the pass. Build your defences, then start the first wave.';
    ui.overlayAction.innerHTML = 'BEGIN DEFENDING <span>→</span>';
    ui.placementHint.classList.add('hidden');
    canvas.style.cursor = 'crosshair';
    refreshUI();
  }

  refreshUI();
  requestAnimationFrame(frame);
})();
