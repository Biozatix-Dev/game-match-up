// ─── THEMES ───
const THEMES = {
    primates: {
        name: 'IHK', icon: '', pairs: [
            { label: 'AS100 FULLY AUTOMATIC IHC STAINER', img: 'assets/img/AS100 Fully Automatic IHC Stainer - Dartmon.png' },
            { label: 'Retrieval Generation Two BG-RG2 Biogear', img: 'assets/img/Retrieval Generation Two BG-RG2 Biogear.png' },
            { label: 'Cytocentrifuge', img: 'assets/img/Cytocentrifuge LBC Seekary.png' },
            { label: 'Embedding Center Myr', img: 'assets/img/Embedding Center Myr.png' },
            { label: 'Microtom', img: 'assets/img/Microtom M-240 Myr.png' },
            { label: 'Paraffin Biogear', img: 'assets/img/Paraffin Biogear.png' },
        ]
    },
    // buah: {
    //   name: 'Buah', icon: '🍎', pairs: [
    //     { label: 'Apel', emoji: '🍎' }, { label: 'Pisang', emoji: '🍌' }, { label: 'Jeruk', emoji: '🍊' },
    //     { label: 'Stroberi', emoji: '🍓' }, { label: 'Anggur', emoji: '🍇' }, { label: 'Semangka', emoji: '🍉' },
    //   ]
    // },
    // hewan: {
    //   name: 'Hewan', icon: '🦁', pairs: [
    //     { label: 'Singa', emoji: '🦁' }, { label: 'Gajah', emoji: '🐘' }, { label: 'Zebra', emoji: '🦓' },
    //     { label: 'Jerapah', emoji: '🦒' }, { label: 'Harimau', emoji: '🐯' }, { label: 'Kuda Nil', emoji: '🦛' },
    //   ]
    // },
    // bendera: {
    //   name: 'Bendera', icon: '🏳️', pairs: [
    //     { label: 'Indonesia', emoji: '🇮🇩' }, { label: 'Jepang', emoji: '🇯🇵' }, { label: 'Amerika', emoji: '🇺🇸' },
    //     { label: 'Brasil', emoji: '🇧🇷' }, { label: 'Inggris', emoji: '🇬🇧' }, { label: 'Prancis', emoji: '🇫🇷' },
    //   ]
    // },
    // profesi: {
    //   name: 'Profesi', icon: '👨‍⚕️', pairs: [
    //     { label: 'Dokter', emoji: '👨‍⚕️' }, { label: 'Guru', emoji: '👨‍🏫' }, { label: 'Polisi', emoji: '👮' },
    //     { label: 'Koki', emoji: '👨‍🍳' }, { label: 'Astronot', emoji: '👨‍🚀' }, { label: 'Ilmuwan', emoji: '👨‍🔬' },
    //   ]
    // },
    // planet: {
    //   name: 'Planet', icon: '🪐', pairs: [
    //     { label: 'Merkurius', emoji: '⚫' }, { label: 'Venus', emoji: '🟡' }, { label: 'Bumi', emoji: '🌍' },
    //     { label: 'Mars', emoji: '🔴' }, { label: 'Jupiter', emoji: '🟠' }, { label: 'Saturnus', emoji: '🪐' },
    //   ]
    // },
};

const DIFFS = {
    easy: {
        label: 'EASY', color: '#00e676',
        desc: '✅ Timer naik (tidak ada batas waktu)\n💡 5 hint tersedia\n❤️ Nyawa tidak terbatas\n+80 skor per jawaban benar',
        timerDown: false, countdownSec: null, hintCount: 5, lives: Infinity,
        scoreCorrect: 80, scorePenalty: 5,
    },
    medium: {
        label: 'MEDIUM', color: '#ff9800',
        desc: '⏳ Countdown 3 menit — selesaikan sebelum habis!\n💡 3 hint tersedia\n❤️ Nyawa tidak terbatas\n+120 skor per jawaban benar',
        timerDown: true, countdownSec: 180, hintCount: 3, lives: Infinity,
        scoreCorrect: 120, scorePenalty: 15,
    },
    hard: {
        label: 'HARD', color: '#ff4757',
        desc: '⏳ Countdown 2 menit\n💀 Hanya 3 nyawa!\n🚫 Tidak ada hint\n+200 skor per jawaban benar\n🔥 Streak bonus lebih besar!',
        timerDown: true, countdownSec: 120, hintCount: 0, lives: 3,
        scoreCorrect: 200, scorePenalty: 30,
    },
};

let currentPairs = [], currentDiff = 'easy', pendingDiff = 'easy';
let correctCount = 0, streak = 0, maxStreak = 0, score = 0;
let livesLeft = Infinity;
let timerInterval = null, elapsedSec = 0;
let bestSec = {};
let gameRunning = false, draggedWord = null;
let pendingWinData = {};
let leaderboard = JSON.parse(localStorage.getItem('mu_lb') || '[]');

window.onload = () => {
    buildThemeGrid(); buildDiffButtons();
    loadTheme('primates');
    applyDiffSettings();
    renderLeaderboard();
    setGameRunning(false);
};

const DIFF_EMOJIS = { easy: '😊', medium: '😤', hard: '💀' };

function buildDiffButtons() {
    const wrap = document.getElementById('diff-selector-btns'); wrap.innerHTML = '';
    Object.entries(DIFFS).forEach(([key, d]) => {
        const b = document.createElement('button');
        b.className = `diff-btn ${key}${pendingDiff === key ? ' active' : ''}`;
        b.innerHTML = `${DIFF_EMOJIS[key]} ${d.label}`;
        b.onclick = () => {
            pendingDiff = key;
            wrap.querySelectorAll('.diff-btn').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            document.getElementById('diff-desc').textContent = DIFFS[key].desc;
        };
        wrap.appendChild(b);
    });
    document.getElementById('diff-desc').textContent = DIFFS[pendingDiff].desc;
}

function showDiffModal() {
    pendingDiff = currentDiff; buildDiffButtons();
    document.getElementById('diff-modal').style.display = 'flex';
}

function applyDifficulty() {
    currentDiff = pendingDiff; closeModal('diff-modal'); gameReset();
}

function applyDiffSettings() {
    const d = DIFFS[currentDiff];
    livesLeft = d.lives;
    const badge = document.getElementById('diff-badge');
    badge.textContent = d.label; badge.style.background = d.color;
    updateLivesUI();
}

function buildThemeGrid() {
    const grid = document.getElementById('theme-grid'); grid.innerHTML = '';
    Object.entries(THEMES).forEach(([key, t]) => {
        const btn = document.createElement('button'); btn.className = 'theme-btn';
        btn.innerHTML = `<span class="theme-icon">${t.icon}</span>${t.name}`;
        btn.onclick = () => {
            grid.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active'); loadThemeToPairList(key);
        };
        grid.appendChild(btn);
    });
}

function loadTheme(key) {
    currentPairs = THEMES[key].pairs.map((p, i) => ({ ...p, id: i }));
    renderGame();
}

function loadThemeToPairList(key) {
    currentPairs = THEMES[key].pairs.map((p, i) => ({ ...p, id: i }));
    renderPairList();
}

function renderPairList() {
    const list = document.getElementById('pair-list'); list.innerHTML = '';
    currentPairs.forEach((p, i) => {
        const div = document.createElement('div'); div.className = 'pair-item';
        const prev = document.createElement('div'); prev.className = 'pair-preview';
        if (p.img || p.dataUrl) {
            const im = document.createElement('img');
            im.src = p.img || p.dataUrl; im.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:4px';
            prev.appendChild(im);
        } else { prev.textContent = p.emoji || '❓'; }
        const inp = document.createElement('input'); inp.value = p.label;
        inp.oninput = e => { currentPairs[i].label = e.target.value };
        const del = document.createElement('button'); del.className = 'del-btn'; del.textContent = '🗑';
        del.onclick = () => { currentPairs.splice(i, 1); renderPairList() };
        div.appendChild(prev); div.appendChild(inp); div.appendChild(del);
        list.appendChild(div);
    });
}

function handleFileUpload(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        const label = document.getElementById('new-label-input').value.trim() || 'Item ' + (currentPairs.length + 1);
        currentPairs.push({ id: Date.now(), label, dataUrl: ev.target.result });
        document.getElementById('new-label-input').value = ''; renderPairList();
    };
    reader.readAsDataURL(file); e.target.value = '';
}

function addNewPair() {
    const label = document.getElementById('new-label-input').value.trim(); if (!label) return;
    const map = { apel: '🍎', pisang: '🍌', jeruk: '🍊', anggur: '🍇', mangga: '🥭', nanas: '🍍', kucing: '🐱', anjing: '🐶', kelinci: '🐰', burung: '🐦', ikan: '🐟', kuda: '🐴' };
    currentPairs.push({ id: Date.now(), label, emoji: map[label.toLowerCase()] || '❓' });
    document.getElementById('new-label-input').value = ''; renderPairList();
}

function applyAndStart() {
    if (currentPairs.length < 2) { alert('Minimal 2 pasang!'); return }
    closeModal('setup-modal');
    correctCount = 0; score = 0; streak = 0; maxStreak = 0; elapsedSec = 0;
    applyDiffSettings(); renderGame(); updateScore(); updateProgress();
    setGameRunning(false);
}

function renderWordList() {
    const wl = document.getElementById('word-list');
    const wlCount = document.getElementById('wl-count');
    const wlTotal = document.getElementById('wl-total');
    wl.innerHTML = '';
    wlTotal.textContent = currentPairs.length;
    wlCount.textContent = correctCount;
    currentPairs.forEach(p => {
        const card = document.querySelector(`.card[data-id="${p.id}"]`);
        const matched = card && card.classList.contains('correct');
        const div = document.createElement('div');
        div.className = 'wl-item' + (matched ? ' matched' : '');
        div.innerHTML = `<span class="wl-check">${matched ? '✓' : '·'}</span>${p.label.toUpperCase()}`;
        wl.appendChild(div);
    });
}

function renderGame() {
    const grid = document.getElementById('cards-grid');
    const bank = document.getElementById('wordbank');
    grid.innerHTML = ''; bank.innerHTML = '';
    correctCount = 0; streak = 0;
    updateScore(); updateProgress(); updateStreakUI(); renderWordList();

    shuffle([...currentPairs]).forEach(pair => {
        const card = document.createElement('div');
        card.className = 'card'; card.dataset.id = pair.id;

        const iw = document.createElement('div'); iw.className = 'card-img-wrap';
        if (pair.img || pair.dataUrl) {
            const img = document.createElement('img'); img.src = pair.img || pair.dataUrl; img.alt = pair.label;
            iw.appendChild(img);
        } else {
            const em = document.createElement('div'); em.className = 'emoji-img'; em.textContent = pair.emoji || '❓';
            iw.appendChild(em);
        }
        const lbl = document.createElement('div'); lbl.className = 'card-label'; lbl.textContent = '?';
        const chk = document.createElement('div'); chk.className = 'card-check';
        card.appendChild(iw); card.appendChild(lbl); card.appendChild(chk);

        card.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('over') });
        card.addEventListener('dragleave', () => card.classList.remove('over'));
        card.addEventListener('drop', e => { e.preventDefault(); card.classList.remove('over'); handleDrop(card, pair) });
        card.addEventListener('touchend', () => { if (draggedWord) handleDrop(card, pair) }, { passive: true });
        grid.appendChild(card);
    });

    shuffle([...currentPairs]).forEach(pair => {
        const tag = document.createElement('div');
        tag.className = 'word-tag'; tag.textContent = pair.label; tag.dataset.id = pair.id; tag.draggable = true;
        tag.addEventListener('dragstart', e => { draggedWord = pair; tag.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move' });
        tag.addEventListener('dragend', () => { tag.classList.remove('dragging'); draggedWord = null });
        tag.addEventListener('touchstart', () => { draggedWord = pair; tag.style.opacity = '0.45' }, { passive: true });
        tag.addEventListener('touchend', () => { tag.style.opacity = '1' }, { passive: true });
        bank.appendChild(tag);
    });
}

function handleDrop(card, cardPair) {
    if (!draggedWord || !gameRunning) return;
    if (card.classList.contains('correct')) return;

    const d = DIFFS[currentDiff];
    const lbl = card.querySelector('.card-label');
    const chk = card.querySelector('.card-check');

    if (draggedWord.id === cardPair.id) {
        card.classList.add('correct');
        lbl.textContent = draggedWord.label; chk.textContent = '✓';
        streak++; if (streak > maxStreak) maxStreak = streak;

        let gained = d.scoreCorrect;
        if (streak >= 5) gained = Math.round(gained * 2.5);
        else if (streak >= 3) gained = Math.round(gained * 1.75);
        else if (streak >= 2) gained = Math.round(gained * 1.25);
        score += gained;

        spawnFloat(card, '+' + gained, 'var(--correct)');
        correctCount++;
        updateScore(true); updateProgress(); updateStreakUI(); updateMonster(true); renderWordList();
        if (streak >= 2) showCombo(streak);

        const tag = document.querySelector(`.word-tag[data-id="${draggedWord.id}"]`);
        if (tag) tag.classList.add('used');

        if (correctCount === currentPairs.length) setTimeout(prepareWin, 450);

    } else {
        streak = 0;
        card.classList.add('wrong'); lbl.textContent = '✗ SALAH!'; chk.textContent = '✗';
        score = Math.max(0, score - d.scorePenalty);
        spawnFloat(card, '-' + d.scorePenalty, 'var(--wrong)');
        updateScore(); updateStreakUI(); updateMonster(false);

        if (livesLeft !== Infinity) {
            livesLeft--; updateLivesUI();
            if (livesLeft <= 0) { setTimeout(() => showGameOver('lives'), 500); draggedWord = null; return }
        }
        setTimeout(() => { card.classList.remove('wrong'); lbl.textContent = '?'; chk.textContent = '' }, 700);
    }
    draggedWord = null;
}



function updateScore(bump = false) {
    const el = document.getElementById('score-display');
    el.textContent = score;
    if (bump) { el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 260) }
}

function updateStreakUI() {
    const el = document.getElementById('streak-display');
    if (streak >= 5) el.textContent = `🔥🔥🔥 STREAK ${streak}x ULTRA!`;
    else if (streak >= 3) el.textContent = `🔥🔥 STREAK ${streak}x HOT!`;
    else if (streak >= 2) el.textContent = `🔥 STREAK ${streak}x!`;
    else el.textContent = '';
}

function updateLivesUI() {
    const el = document.getElementById('lives-display');
    if (livesLeft === Infinity) { el.textContent = ''; return }
    el.textContent = ['💀', '🖤🖤🖤', '❤️🖤🖤', '❤️❤️🖤', '❤️❤️❤️'][Math.max(0, Math.min(3, livesLeft))];
}

function updateProgress() {
    const total = currentPairs.length;
    document.getElementById('progress-bar').style.width = (total ? (correctCount / total * 100) : 0) + '%';
    document.getElementById('progress-text').textContent = `${correctCount} / ${total}`;
    document.getElementById('topbar-progress').textContent = `${correctCount} / ${total}`;
}

function updateMonster(correct) {
    const m = document.getElementById('monster');
    if (streak >= 5) m.textContent = '🤩';
    else if (streak >= 3) m.textContent = '😎';
    else m.textContent = correct ? '😄' : '😬';
    setTimeout(() => m.textContent = '😺', 950);
}

function showCombo(s) {
    const el = document.getElementById('combo-popup');
    const msgs = { 2: '2× COMBO! 🔥', 3: 'TRIPLE! 🔥🔥', 4: 'QUAD! 🔥🔥🔥', 5: 'PENTA!! 🌟', 6: 'HEXA!!! 🌟🌟' };
    el.textContent = msgs[s] || `${s}× COMBO! 💥`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

function spawnFloat(refEl, text, color) {
    const f = document.createElement('div'); f.className = 'score-float';
    f.textContent = text; f.style.color = color;
    try {
        const r = refEl.getBoundingClientRect();
        f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = r.top + 'px';
    } catch (e) { f.style.left = '50%'; f.style.top = '40%' }
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1100);
}

function syncTopbarTimer() {
    const d = DIFFS[currentDiff];
    const rem = d.timerDown ? Math.max(0, d.countdownSec - elapsedSec) : elapsedSec;
    document.getElementById('topbar-timer').textContent = formatTime(rem);
}

function setGameRunning(running) {
    gameRunning = running;
    const overlay = document.getElementById('game-overlay');
    const tEl = document.getElementById('timer-display');
    const bS = document.getElementById('btn-start');
    const bSt = document.getElementById('btn-stop');
    if (running) {
        overlay.style.display = 'none';
        tEl.classList.remove('paused'); tEl.classList.add('running');
        bS.disabled = true; bSt.disabled = false;
        startTimerTick();
    } else {
        overlay.style.display = 'flex';
        tEl.classList.remove('running', 'danger'); tEl.classList.add('paused');
        bS.disabled = false; bSt.disabled = true;
        clearInterval(timerInterval);
    }
}

function gameStart() { setGameRunning(true) }
function gameStop() { setGameRunning(false) }

function gameReset() {
    clearInterval(timerInterval);
    correctCount = 0; score = 0; streak = 0; maxStreak = 0; elapsedSec = 0;
    updateScore();
    document.getElementById('timer-display').textContent = formatTime(0);
    document.getElementById('timer-display').classList.remove('danger');
    document.getElementById('topbar-timer').textContent = formatTime(0);
    applyDiffSettings(); renderGame(); updateProgress(); updateStreakUI();
    setGameRunning(false);
}

function startTimerTick() {
    clearInterval(timerInterval);
    const d = DIFFS[currentDiff];
    if (d.timerDown) {
        syncTopbarTimer();
        timerInterval = setInterval(() => {
            elapsedSec++;
            const rem = d.countdownSec - elapsedSec;
            const tEl = document.getElementById('timer-display');
            tEl.textContent = formatTime(Math.max(0, rem));
            document.getElementById('topbar-timer').textContent = formatTime(Math.max(0, rem));
            if (rem <= 10) tEl.classList.add('danger'); else tEl.classList.remove('danger');
            if (rem <= 0) { clearInterval(timerInterval); showGameOver('time') }
        }, 1000);
    } else {
        timerInterval = setInterval(() => {
            elapsedSec++;
            const t = formatTime(elapsedSec);
            document.getElementById('timer-display').textContent = t;
            document.getElementById('topbar-timer').textContent = t;
        }, 1000);
    }
}

function formatTime(s) {
    s = Math.max(0, s);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function prepareWin() {
    setGameRunning(false);
    const d = DIFFS[currentDiff];
    if (d.timerDown) { const rem = Math.max(0, d.countdownSec - elapsedSec); score += Math.round(rem * 3) }

    const timeVal = d.timerDown ? Math.max(0, d.countdownSec - elapsedSec) : elapsedSec;
    if (!bestSec[currentDiff] || (d.timerDown ? timeVal > bestSec[currentDiff] : timeVal < bestSec[currentDiff]))
        bestSec[currentDiff] = timeVal;

    const bestTxt = d.timerDown ? `Best rem: ${formatTime(bestSec[currentDiff] || 0)}` : `Best: ${formatTime(bestSec[currentDiff] || 0)}`;
    document.getElementById('best-time').textContent = bestTxt;
    document.getElementById('topbar-best').textContent = formatTime(bestSec[currentDiff] || 0);

    pendingWinData = { score, maxStreak, diff: currentDiff, elapsed: elapsedSec };
    spawnConfetti();
    document.getElementById('name-modal').style.display = 'flex';
    document.getElementById('player-name-input').value = '';
    document.getElementById('player-name-input').focus();
}

function saveScore() {
    const name = document.getElementById('player-name-input').value.trim() || 'Anonim';
    leaderboard.push({ name, score: pendingWinData.score, diff: pendingWinData.diff, date: new Date().toLocaleDateString('id') });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);
    localStorage.setItem('mu_lb', JSON.stringify(leaderboard));
    renderLeaderboard();
    closeModal('name-modal');
    finalizeWin();
}

function finalizeWin() {
    const d = DIFFS[currentDiff];
    const timeVal = d.timerDown ? Math.max(0, d.countdownSec - elapsedSec) : elapsedSec;
    let stars = 1;
    if (d.timerDown) { const pct = timeVal / d.countdownSec; if (pct > 0.55) stars = 3; else if (pct > 0.25) stars = 2 }
    else { const perCard = elapsedSec / currentPairs.length; if (perCard < 6) stars = 3; else if (perCard < 14) stars = 2 }

    document.getElementById('win-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('win-stats').innerHTML = `
        <div class="stat-row"><span>⏱ WAKTU</span><strong>${formatTime(timeVal)}</strong></div>
        <div class="stat-row"><span>⭐ SKOR AKHIR</span><strong>${score}</strong></div>
        <div class="stat-row"><span>🔥 MAX STREAK</span><strong>${maxStreak}x</strong></div>
        <div class="stat-row"><span>🎯 MODE</span><strong>${d.label}</strong></div>
      `;
    document.getElementById('win-modal').style.display = 'flex';
}

function showGameOver(reason) {
    setGameRunning(false);
    document.getElementById('gameover-reason').textContent =
        reason === 'lives' ? 'Nyawamu habis! Coba lagi? 💪' : 'Waktu habis! Coba lagi? ⏰';
    document.getElementById('gameover-stats').innerHTML = `
        <div class="stat-row"><span>⭐ SKOR</span><strong>${score}</strong></div>
        <div class="stat-row"><span>✅ BENAR</span><strong>${correctCount}/${currentPairs.length}</strong></div>
        <div class="stat-row"><span>🔥 MAX STREAK</span><strong>${maxStreak}x</strong></div>
      `;
    document.getElementById('gameover-modal').style.display = 'flex';
}

function renderLeaderboard() {
    const wrap = document.getElementById('leaderboard-list');
    const top5 = leaderboard.slice(0, 5);
    if (!top5.length) { wrap.innerHTML = '<div class="lb-empty">Belum ada skor</div>'; return }
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    const diffColors = { easy: 'var(--accent3)', medium: '#ff9800', hard: 'var(--wrong)' };
    wrap.innerHTML = top5.map((e, i) => `
        <div class="lb-row">
          <span class="lb-rank">${medals[i]}</span>
          <span class="lb-name">${e.name}</span>
          <span class="lb-diff" style="color:${diffColors[e.diff] || '#888'}">${(e.diff || '').toUpperCase()}</span>
          <span class="lb-score">${e.score}</span>
        </div>`).join('');
}

function showLbModal() {
    const wrap = document.getElementById('lb-modal-list');
    if (!leaderboard.length) { wrap.innerHTML = '<div class="lb-empty" style="padding:20px">Belum ada skor tersimpan</div>'; }
    else {
        const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        const diffColors = { easy: 'var(--accent3)', medium: '#ff9800', hard: 'var(--wrong)' };
        wrap.innerHTML = leaderboard.map((e, i) => `
          <div class="lb-row">
            <span class="lb-rank">${medals[i] || i + 1}</span>
            <span class="lb-name">${e.name}</span>
            <span class="lb-diff" style="color:${diffColors[e.diff] || '#888'}">${(e.diff || '').toUpperCase()}</span>
            <span class="lb-score">${e.score}</span>
            <span style="font-size:0.65rem;color:var(--text-dim)">${e.date || ''}</span>
          </div>`).join('');
    }
    document.getElementById('lb-modal').style.display = 'flex';
}

function spawnConfetti() {
    const wrap = document.getElementById('confetti-wrap'); wrap.innerHTML = '';
    const colors = ['#f5c518', '#00d4ff', '#00e676', '#ff4757', '#ab47bc', '#ff9800'];
    for (let i = 0; i < 100; i++) {
        const c = document.createElement('div'); c.className = 'confetti-piece';
        c.style.left = Math.random() * 100 + 'vw';
        c.style.background = colors[~~(Math.random() * colors.length)];
        c.style.width = (6 + Math.random() * 8) + 'px'; c.style.height = (6 + Math.random() * 8) + 'px';
        c.style.animationDuration = (1.5 + Math.random() * 2.2) + 's';
        c.style.animationDelay = Math.random() * 0.9 + 's';
        wrap.appendChild(c); setTimeout(() => c.remove(), 4500);
    }
}

function showSetupModal() { renderPairList(); buildThemeGrid(); document.getElementById('setup-modal').style.display = 'flex' }
function closeModal(id) { document.getElementById(id).style.display = 'none' }
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = ~~(Math.random() * (i + 1));[arr[i], arr[j]] = [arr[j], arr[i]] }
    return arr;
}