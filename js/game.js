(() => {
  // ========== CONFIG ==========
  const CANVAS = document.getElementById('gameCanvas');
  const CTX = CANVAS.getContext('2d');

  const GROUND_Y_RATIO = 0.78;
  const GRAVITY = 0.65;
  const JUMP_FORCE = -13.5;
  const BASE_SPEED = 5.5;
  const SPEED_INCREASE = 0.0012;
  const OBSTACLE_MIN_GAP = 280;
  const OBSTACLE_MAX_GAP = 480;

  // ========== STATE ==========
  let width, height, groundY;
  let gameState = 'start'; // start | playing | gameover
  let score = 0;
  let highScore = parseInt(localStorage.getItem('r1ro_high') || '0', 10);
  let speed = BASE_SPEED;
  let frame = 0;
  let obstacles = [];
  let particles = [];
  let bgItems = [];
  let lastObstacleX = 0;

  // Player (golden sneaker)
  const player = {
    x: 80,
    y: 0,
    width: 52,
    height: 36,
    vy: 0,
    grounded: true,
    rotation: 0
  };

  // ========== DOM ==========
  const currentScoreEl = document.getElementById('current-score');
  const highScoreEl = document.getElementById('high-score');
  const startScreen = document.getElementById('start-screen');
  const gameOverScreen = document.getElementById('game-over-screen');
  const leaderboardScreen = document.getElementById('leaderboard-screen');
  const finalScoreEl = document.getElementById('final-score');
  const newRecordEl = document.getElementById('new-record');
  const playerNameInput = document.getElementById('player-name');

  highScoreEl.textContent = highScore;

  // ========== RESIZE ==========
  function resize() {
    const wrapper = document.getElementById('game-wrapper');
    const rect = wrapper.getBoundingClientRect();
    width = Math.floor(rect.width);
    height = Math.floor(rect.height);
    CANVAS.width = width;
    CANVAS.height = height;
    groundY = height * GROUND_Y_RATIO;
    player.y = groundY - player.height;
  }

  window.addEventListener('resize', resize);
  resize();

  // ========== LEADERBOARD ==========
  function getLeaderboard() {
    try {
      return JSON.parse(localStorage.getItem('r1ro_lb') || '[]');
    } catch {
      return [];
    }
  }

  function saveToLeaderboard(name, sc) {
    const lb = getLeaderboard();
    lb.push({ name: name || 'Anonim', score: sc, date: new Date().toISOString().slice(0, 10) });
    lb.sort((a, b) => b.score - a.score);
    const top = lb.slice(0, 15);
    localStorage.setItem('r1ro_lb', JSON.stringify(top));
    return top;
  }

  function renderLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    const lb = getLeaderboard();
    if (lb.length === 0) {
      list.innerHTML = '<li style="justify-content:center;color:#666">Niciun scor încă. Fii primul!</li>';
      return;
    }
    list.innerHTML = lb.map((e, i) => `
      <li>
        <span class="rank">#${i + 1}</span>
        <span class="name">${escapeHtml(e.name)}</span>
        <span class="score">${e.score}</span>
      </li>
    `).join('');
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
  }

  // ========== BACKGROUND ITEMS ==========
  const BG_TYPES = ['box', 'clothes', 'headphones', 'cap', 'bag'];

  function spawnBgItem() {
    const type = BG_TYPES[Math.floor(Math.random() * BG_TYPES.length)];
    bgItems.push({
      type,
      x: width + 40 + Math.random() * 100,
      y: 40 + Math.random() * (groundY - 120),
      size: 18 + Math.random() * 22,
      speed: 0.3 + Math.random() * 0.7,
      opacity: 0.08 + Math.random() * 0.12,
      rot: Math.random() * Math.PI * 2
    });
  }

  function drawBgItem(item) {
    CTX.save();
    CTX.globalAlpha = item.opacity;
    CTX.translate(item.x, item.y);
    CTX.rotate(item.rot);
    CTX.fillStyle = '#ffd700';
    CTX.strokeStyle = '#ffd700';
    CTX.lineWidth = 1.5;

    const s = item.size;
    switch (item.type) {
      case 'box':
        CTX.strokeRect(-s / 2, -s / 2, s, s * 0.75);
        CTX.beginPath();
        CTX.moveTo(-s / 2, -s / 4);
        CTX.lineTo(s / 2, -s / 4);
        CTX.stroke();
        CTX.beginPath();
        CTX.moveTo(0, -s / 2);
        CTX.lineTo(0, s / 4);
        CTX.stroke();
        break;
      case 'clothes':
        CTX.beginPath();
        CTX.moveTo(-s / 2, -s / 3);
        CTX.lineTo(-s / 3, -s / 2);
        CTX.lineTo(s / 3, -s / 2);
        CTX.lineTo(s / 2, -s / 3);
        CTX.lineTo(s / 3, -s / 6);
        CTX.lineTo(s / 3, s / 2);
        CTX.lineTo(-s / 3, s / 2);
        CTX.lineTo(-s / 3, -s / 6);
        CTX.closePath();
        CTX.stroke();
        break;
      case 'headphones':
        CTX.beginPath();
        CTX.arc(0, 0, s / 2.2, Math.PI * 0.15, Math.PI * 0.85, false);
        CTX.stroke();
        CTX.beginPath();
        CTX.arc(-s / 2.5, s / 6, s / 5, 0, Math.PI * 2);
        CTX.stroke();
        CTX.beginPath();
        CTX.arc(s / 2.5, s / 6, s / 5, 0, Math.PI * 2);
        CTX.stroke();
        break;
      case 'cap':
        CTX.beginPath();
        CTX.ellipse(0, 0, s / 2, s / 3.5, 0, 0, Math.PI * 2);
        CTX.stroke();
        CTX.beginPath();
        CTX.moveTo(-s / 2, 0);
        CTX.lineTo(-s * 0.8, s / 8);
        CTX.lineTo(-s / 2, s / 6);
        CTX.stroke();
        break;
      case 'bag':
        CTX.strokeRect(-s / 2.5, -s / 3, s / 1.25, s / 1.5);
        CTX.beginPath();
        CTX.arc(0, -s / 3, s / 4, Math.PI, 0, false);
        CTX.stroke();
        break;
    }
    CTX.restore();
  }

  // ========== OBSTACLES ==========
  const OBSTACLE_TYPES = [
    { name: 'clothes', w: 38, h: 48 },
    { name: 'sneaker', w: 44, h: 28 },
    { name: 'headphones', w: 36, h: 36 },
    { name: 'accessory', w: 30, h: 40 },
    { name: 'cap', w: 40, h: 28 }
  ];

  function spawnObstacle() {
    const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
    const gap = OBSTACLE_MIN_GAP + Math.random() * (OBSTACLE_MAX_GAP - OBSTACLE_MIN_GAP);
    const x = Math.max(width + 20, lastObstacleX + gap);

    const double = Math.random() < 0.18 && score > 150;

    obstacles.push({
      type: type.name,
      x,
      y: groundY - type.h,
      width: type.w,
      height: type.h,
      passed: false
    });

    if (double) {
      const type2 = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
      obstacles.push({
        type: type2.name,
        x: x + type.w + 18,
        y: groundY - type2.h,
        width: type2.w,
        height: type2.h,
        passed: false
      });
      lastObstacleX = x + type.w + 18 + type2.w;
    } else {
      lastObstacleX = x + type.w;
    }
  }

  function drawObstacle(obs) {
    CTX.save();
    CTX.translate(obs.x + obs.width / 2, obs.y + obs.height / 2);
    CTX.fillStyle = '#e8e8e8';
    CTX.strokeStyle = '#ccc';
    CTX.lineWidth = 2;

    const w = obs.width;
    const h = obs.height;

    switch (obs.type) {
      case 'clothes':
        CTX.beginPath();
        CTX.moveTo(-w / 2, -h / 3);
        CTX.lineTo(-w / 3.5, -h / 2);
        CTX.lineTo(w / 3.5, -h / 2);
        CTX.lineTo(w / 2, -h / 3);
        CTX.lineTo(w / 3, -h / 8);
        CTX.lineTo(w / 3, h / 2);
        CTX.lineTo(-w / 3, h / 2);
        CTX.lineTo(-w / 3, -h / 8);
        CTX.closePath();
        CTX.fill();
        CTX.stroke();
        CTX.beginPath();
        CTX.arc(0, -h / 2.8, w / 4, Math.PI, 0);
        CTX.stroke();
        break;

      case 'sneaker':
        CTX.fillStyle = '#ddd';
        CTX.beginPath();
        CTX.ellipse(0, h / 3, w / 2, h / 5, 0, 0, Math.PI * 2);
        CTX.fill();
        CTX.fillStyle = '#f0f0f0';
        CTX.beginPath();
        CTX.moveTo(-w / 2.2, h / 4);
        CTX.quadraticCurveTo(-w / 2, -h / 3, -w / 6, -h / 2.2);
        CTX.lineTo(w / 5, -h / 2.5);
        CTX.quadraticCurveTo(w / 2.1, -h / 4, w / 2.1, h / 5);
        CTX.closePath();
        CTX.fill();
        CTX.stroke();
        CTX.strokeStyle = '#999';
        CTX.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          CTX.beginPath();
          CTX.moveTo(-w / 8, -h / 4 + i * 7);
          CTX.lineTo(w / 10, -h / 4 + i * 7);
          CTX.stroke();
        }
        break;

      case 'headphones':
        CTX.strokeStyle = '#eee';
        CTX.lineWidth = 3;
        CTX.beginPath();
        CTX.arc(0, -h / 8, w / 2.3, Math.PI * 0.2, Math.PI * 0.8, false);
        CTX.stroke();
        CTX.fillStyle = '#ddd';
        CTX.beginPath();
        CTX.ellipse(-w / 2.4, h / 8, w / 5, h / 3.2, 0, 0, Math.PI * 2);
        CTX.fill();
        CTX.beginPath();
        CTX.ellipse(w / 2.4, h / 8, w / 5, h / 3.2, 0, 0, Math.PI * 2);
        CTX.fill();
        break;

      case 'accessory':
        CTX.strokeStyle = '#ffd700';
        CTX.fillStyle = '#ffd700';
        CTX.lineWidth = 2.5;
        for (let i = -2; i <= 2; i++) {
          CTX.beginPath();
          CTX.ellipse(i * 7, 0, 6, 9, 0, 0, Math.PI * 2);
          CTX.stroke();
        }
        CTX.beginPath();
        CTX.moveTo(0, 12);
        CTX.lineTo(-8, 28);
        CTX.lineTo(8, 28);
        CTX.closePath();
        CTX.fill();
        break;

      case 'cap':
        CTX.fillStyle = '#e0e0e0';
        CTX.beginPath();
        CTX.ellipse(0, 2, w / 2.1, h / 2.8, 0, 0, Math.PI * 2);
        CTX.fill();
        CTX.stroke();
        CTX.beginPath();
        CTX.ellipse(-w / 3, h / 5, w / 2.5, h / 5, -0.2, 0, Math.PI * 2);
        CTX.fill();
        CTX.stroke();
        break;
    }
    CTX.restore();
  }

  // ========== PLAYER (GOLDEN SNEAKER) ==========
  function drawPlayer() {
    CTX.save();
    CTX.translate(player.x + player.width / 2, player.y + player.height / 2);
    CTX.rotate(player.rotation);

    const w = player.width;
    const h = player.height;

    if (!player.grounded) {
      CTX.globalAlpha = 0.25;
      CTX.fillStyle = '#000';
      CTX.beginPath();
      CTX.ellipse(0, groundY - (player.y + player.height / 2) + 8, w / 2.5, 6, 0, 0, Math.PI * 2);
      CTX.fill();
      CTX.globalAlpha = 1;
    }

    CTX.fillStyle = '#b8860b';
    CTX.beginPath();
    CTX.ellipse(0, h / 3.2, w / 2.05, h / 4.5, 0, 0, Math.PI * 2);
    CTX.fill();

    const grad = CTX.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, '#ffe566');
    grad.addColorStop(0.4, '#ffd700');
    grad.addColorStop(0.7, '#daa520');
    grad.addColorStop(1, '#b8860b');
    CTX.fillStyle = grad;

    CTX.beginPath();
    CTX.moveTo(-w / 2.1, h / 4);
    CTX.quadraticCurveTo(-w / 2.05, -h / 3.5, -w / 5, -h / 2.1);
    CTX.lineTo(w / 6, -h / 2.3);
    CTX.quadraticCurveTo(w / 2.05, -h / 3, w / 2.05, h / 5);
    CTX.quadraticCurveTo(w / 3, h / 2.8, 0, h / 2.6);
    CTX.quadraticCurveTo(-w / 3, h / 2.8, -w / 2.1, h / 4);
    CTX.closePath();
    CTX.fill();

    CTX.strokeStyle = '#c9a227';
    CTX.lineWidth = 1.5;
    CTX.stroke();

    CTX.fillStyle = 'rgba(255,255,220,0.35)';
    CTX.beginPath();
    CTX.ellipse(w / 5, -h / 8, w / 5, h / 4, 0.3, 0, Math.PI * 2);
    CTX.fill();

    CTX.strokeStyle = '#8b6914';
    CTX.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const ly = -h / 5 + i * 6;
      CTX.beginPath();
      CTX.moveTo(-w / 7, ly);
      CTX.lineTo(w / 9, ly);
      CTX.stroke();
    }

    CTX.fillStyle = '#daa520';
    CTX.fillRect(-w / 2.3, -h / 3.5, 8, h / 2.8);

    CTX.strokeStyle = 'rgba(139,105,20,0.6)';
    CTX.lineWidth = 2;
    CTX.beginPath();
    CTX.moveTo(-w / 8, h / 8);
    CTX.lineTo(w / 4, -h / 6);
    CTX.stroke();

    CTX.restore();
  }

  // ========== PARTICLES ==========
  function spawnJumpParticles() {
    for (let i = 0; i < 6; i++) {
      particles.push({
        x: player.x + player.width / 2 + (Math.random() - 0.5) * 20,
        y: player.y + player.height,
        vx: (Math.random() - 0.5) * 3,
        vy: -Math.random() * 2 - 1,
        life: 20 + Math.random() * 15,
        color: Math.random() > 0.5 ? '#ffd700' : '#aaa'
      });
    }
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15;
      p.life--;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      CTX.globalAlpha = Math.min(1, p.life / 15);
      CTX.fillStyle = p.color;
      CTX.beginPath();
      CTX.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      CTX.fill();
    });
    CTX.globalAlpha = 1;
  }

  // ========== GROUND ==========
  function drawGround() {
    CTX.strokeStyle = '#333';
    CTX.lineWidth = 2;
    CTX.beginPath();
    CTX.moveTo(0, groundY);
    CTX.lineTo(width, groundY);
    CTX.stroke();

    CTX.strokeStyle = '#222';
    CTX.setLineDash([12, 18]);
    CTX.beginPath();
    CTX.moveTo(0, groundY + 8);
    CTX.lineTo(width, groundY + 8);
    CTX.stroke();
    CTX.setLineDash([]);

    CTX.fillStyle = '#1a1a1a';
    const offset = (frame * speed * 0.6) % 60;
    for (let x = -offset; x < width + 60; x += 60) {
      CTX.fillRect(x, groundY + 14, 28, 3);
    }
  }

  // ========== COLLISION ==========
  function checkCollision(obs) {
    const px = player.x + 8;
    const py = player.y + 6;
    const pw = player.width - 16;
    const ph = player.height - 10;

    return (
      px < obs.x + obs.width - 6 &&
      px + pw > obs.x + 6 &&
      py < obs.y + obs.height - 4 &&
      py + ph > obs.y + 4
    );
  }

  // ========== GAME LOOP ==========
  function update() {
    if (gameState !== 'playing') return;

    frame++;
    speed = BASE_SPEED + score * SPEED_INCREASE;

    player.vy += GRAVITY;
    player.y += player.vy;

    if (player.y >= groundY - player.height) {
      player.y = groundY - player.height;
      player.vy = 0;
      player.grounded = true;
      player.rotation = 0;
    } else {
      player.grounded = false;
      player.rotation = Math.min(0.35, player.vy * 0.025);
    }

    if (obstacles.length === 0 || width - (obstacles[obstacles.length - 1].x) > 200) {
      if (Math.random() < 0.03 || obstacles.length === 0) {
        spawnObstacle();
      }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= speed;

      if (!obs.passed && obs.x + obs.width < player.x) {
        obs.passed = true;
        score += 10;
        currentScoreEl.textContent = score;
      }

      if (checkCollision(obs)) {
        endGame();
        return;
      }

      if (obs.x + obs.width < -20) {
        obstacles.splice(i, 1);
      }
    }

    if (Math.random() < 0.02) spawnBgItem();
    for (let i = bgItems.length - 1; i >= 0; i--) {
      bgItems[i].x -= bgItems[i].speed * (speed / BASE_SPEED);
      bgItems[i].rot += 0.005;
      if (bgItems[i].x < -50) bgItems.splice(i, 1);
    }

    updateParticles();
  }

  function draw() {
    CTX.fillStyle = '#0d0d0d';
    CTX.fillRect(0, 0, width, height);

    const grad = CTX.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.7);
    grad.addColorStop(0, 'rgba(20,20,20,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.4)');
    CTX.fillStyle = grad;
    CTX.fillRect(0, 0, width, height);

    bgItems.forEach(drawBgItem);
    drawGround();
    obstacles.forEach(drawObstacle);
    drawPlayer();
    drawParticles();
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // ========== CONTROLS ==========
  function jump() {
    if (gameState === 'playing' && player.grounded) {
      player.vy = JUMP_FORCE;
      player.grounded = false;
      spawnJumpParticles();
    } else if (gameState === 'start') {
      startGame();
    }
  }

  document.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      jump();
    }
  });

  CANVAS.addEventListener('pointerdown', e => {
    e.preventDefault();
    jump();
  });

  // ========== GAME FLOW ==========
  function startGame() {
    gameState = 'playing';
    score = 0;
    speed = BASE_SPEED;
    frame = 0;
    obstacles = [];
    particles = [];
    bgItems = [];
    lastObstacleX = width + 100;
    player.y = groundY - player.height;
    player.vy = 0;
    player.grounded = true;
    player.rotation = 0;
    currentScoreEl.textContent = '0';

    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    leaderboardScreen.classList.add('hidden');

    for (let i = 0; i < 8; i++) {
      spawnBgItem();
      bgItems[bgItems.length - 1].x = Math.random() * width;
    }
  }

  function endGame() {
    gameState = 'gameover';
    finalScoreEl.textContent = score;

    let isNewRecord = false;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('r1ro_high', highScore);
      highScoreEl.textContent = highScore;
      isNewRecord = true;
    }
    newRecordEl.classList.toggle('hidden', !isNewRecord);

    gameOverScreen.classList.remove('hidden');
    playerNameInput.value = localStorage.getItem('r1ro_name') || '';
    playerNameInput.focus();
  }

  // ========== BUTTONS ==========
  document.getElementById('start-btn').addEventListener('click', startGame);
  document.getElementById('restart-btn').addEventListener('click', startGame);
  document.getElementById('menu-btn').addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    gameState = 'start';
  });

  document.getElementById('leaderboard-btn').addEventListener('click', () => {
    renderLeaderboard();
    startScreen.classList.add('hidden');
    leaderboardScreen.classList.remove('hidden');
  });

  document.getElementById('close-lb-btn').addEventListener('click', () => {
    leaderboardScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
  });

  document.getElementById('clear-lb-btn').addEventListener('click', () => {
    if (confirm('Sigur vrei să ștergi tot clasamentul local?')) {
      localStorage.removeItem('r1ro_lb');
      renderLeaderboard();
    }
  });

  document.getElementById('save-score-btn').addEventListener('click', () => {
    const name = playerNameInput.value.trim().slice(0, 12) || 'Anonim';
    localStorage.setItem('r1ro_name', name);
    saveToLeaderboard(name, score);
    gameOverScreen.classList.add('hidden');
    renderLeaderboard();
    leaderboardScreen.classList.remove('hidden');
  });

  // Start loop
  loop();
})();