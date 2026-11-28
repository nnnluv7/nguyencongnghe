import {mountScores} from '../assets/ncn-arcade/arcade.js?v=20261027-photo-save-1';
import {installScrollUI} from '../assets/ncn-theme/scroll-ui.js?v=20261024-compact-1';
import {FlightPainter} from './render.js';
const scrollUI = installScrollUI();
(function () {
  'use strict';
  const { Engine, MODES, hash, clamp } = NCNFlight;
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d'), shell = $('gameShell');
  if (!ctx) { $('startButton').disabled = true; $('modeDescription').textContent = 'Trình duyệt này chưa hỗ trợ Canvas. Hãy thử Chrome, Safari hoặc Edge.'; return; }
  const painter = new FlightPainter(canvas);
  const storageKey = 'ncn-flight-v1';
  let saved = {}, persistent = true;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {}; } catch (_) { persistent = false; }
  const cleanScore = n => Number.isFinite(n) && n >= 0 ? Math.floor(Math.min(n, 100000000)) : 0;
  const records = { easy: cleanScore(saved.easy), normal: cleanScore(saved.normal), hard: cleanScore(saved.hard), daily: cleanScore(saved.daily), date: typeof saved.date === 'string' ? saved.date : '' };
  let muted = saved.muted === true;
  let reduced = typeof saved.reduced === 'boolean' ? saved.reduced : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'normal', daily = false, challengeDate = '', recordBefore = 0, bestThisRun = 0;
  let width = 1080, held = false, pointerId = null, flapKeys = new Set();
  let lastFrame = 0, accumulator = 0, visualTime = 0, camera = 0, shake = 0, flash = 0, lastHUD = 0;
  const hudValues = new Map();
  const text = (id, value) => { if (hudValues.get(id) !== value) { hudValues.set(id, value); $(id).textContent = value; } };
  let deadAt = 0, overPresented = false, messageUntil = 0, helpPrevious = 'ready';
  let particles = [], floaters = [], audioContext = null;
  const engine = new Engine({ width, onEvent: onEvent });
  const phases = ['KHỞI ĐỘNG', 'GIÓ ĐỔI CHIỀU', 'BẦU TRỜI NỔI LOẠN', 'CĂNG RỒI ĐẤY', 'ĐỪNG CHỚP MẮT', 'KHÔNG PHẢI DẠNG VỪA', 'PHẢN XẠ THẦN SẦU', 'BẬC THẦY BẦU TRỜI', 'CÒN BAY LÀ CÒN GỠ', 'HUYỀN THOẠI'];
  const descriptions = { easy: 'Khe rộng, bay chậm. Tặng lá chắn trong 8 giây đầu.', normal: 'Vừa đủ khó để muốn thử thêm một lần.', hard: 'Bay nhanh, khe hẹp. Tay vững thì cứ thử.' };
  const deaths = {
    wall: ['Vách đá không né bạn.', 'Một cú chạm hơi thân thiết với núi.', 'Mẹo: nhìn khe đá kế tiếp, đừng chỉ nhìn chú chim.'],
    eagle: ['Đại bàng xin đường!', 'Bạn vừa bay vào giờ cao điểm của đại bàng.', 'Mẹo: đại bàng lượn lên xuống. Để ý cả khoảng trống phía dưới.'],
    rock: ['Đá cũng biết bay à?', 'Biết chứ. Và vừa tìm thấy bạn.', 'Mẹo: giữ bình tĩnh và đi theo hàng sao giữa những tảng đá.'],
    bomb: ['Bùm. Hơi to chuyện.', 'Bom đã báo trước. Tay mình chưa kịp báo theo.', 'Mẹo: thấy vệt đỏ thì đổi độ cao. Lướt đúng lúc có thể cứu bạn.'],
    ceiling: ['Trời cũng có giới hạn.', 'Bay cao là tốt. Cao quá thì…', 'Mẹo: thả tay cho chim hạ xuống. Lướt không bảo vệ khỏi trần.'],
    ground: ['Hạ cánh hơi mạnh.', 'Chú chim chưa được cấp bằng đáp đất.', 'Mẹo: chạm ngắn, đều nhịp. Giữ lâu sẽ khiến chim bay lên liên tục.']
  };
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ ...records, muted, reduced })); } catch (_) { persistent = false; }
  }
  function localDate() {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const v = t => p.find(x => x.type === t).value;
    return v('year') + '-' + v('month') + '-' + v('day');
  }
  function sharedDate() {
    const value = new URLSearchParams(location.search).get('challenge');
    if (!value || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return '';
    const d = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value ? value : '';
  }
  function currentRecord() { return daily ? records.date === challengeDate ? records.daily : 0 : records[mode]; }
  function updateRecords() {
    $('welcomeBest').textContent = records[mode].toLocaleString('vi-VN');
    $('footerBest').textContent = String(records[mode]).padStart(3, '0');
    $('recordMode').textContent = MODES[mode].name.toUpperCase();
  }
  function audioUnlock() {
    if (muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audioContext) audioContext = new Audio();
      if (audioContext.state === 'suspended') audioContext.resume().catch(function () {});
    } catch (_) { /* Sound is optional. */ }
  }
  function tone(frequency, duration = .08, type = 'sine', volume = .035, endFrequency) {
    if (muted || !audioContext || audioContext.state !== 'running') return;
    try {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
      osc.type = type; osc.frequency.setValueAtTime(frequency, now);
      if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
      gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(now); osc.stop(now + duration);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } catch (_) { /* Keep the game playable if audio is unavailable. */ }
  }
  function sound(type) {
    if (type === 'flap') tone(360, .065, 'sine', .018, 620);
    if (type === 'star') tone(900 + engine.combo * 95, .1, 'sine', .035, 1600);
    if (type === 'chain') tone(740, .24, 'triangle', .04, 1800);
    if (type === 'near') { tone(600, .16, 'triangle', .05, 1400); }
    if (type === 'dash') tone(220, .25, 'sawtooth', .018, 1300);
    if (type === 'shield') tone(430, .25, 'sine', .04, 1350);
    if (type === 'shieldBreak') tone(650, .15, 'triangle', .05, 110);
    if (type === 'death') tone(180, .34, 'sawtooth', .055, 42);
    if (type === 'warning') tone(240, .18, 'square', .016, 330);
    if (type === 'level') tone(480, .22, 'triangle', .035, 960);
  }
  function burst(x, y, color, count = 12, power = 140) {
    if (reduced) count = Math.ceil(count / 3);
    for (let i = 0; i < count && particles.length < 180; i++) {
      const angle = Math.random() * Math.PI * 2, speed = power * (.3 + Math.random());
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .45 + Math.random() * .35, max: .8, r: 1.5 + Math.random() * 3, color });
    }
  }
  function floater(text, x, y, color = '#ffe0a0') { if (floaters.length < 14) floaters.push({ text, x, y, life: .95, color }); }
  function message(text, duration = 1.8) { $('runMessage').textContent = text; $('runMessage').classList.add('show'); messageUntil = visualTime + duration; }
  function onEvent(e) {
    sound(e.type);
    if (e.type === 'star') { burst(e.x, e.y, '#ffda80', 7, 90); floater('+' + e.points, e.x, e.y - 16); }
    if (e.type === 'chain') { burst(e.x, e.y + 20, '#ffe5a0', 16, 120); floater('BỘ 3 SAO +' + e.points, e.x + 25, e.y, '#fff0b3'); message('ĐỦ 3 SAO · +' + e.points + ' ĐIỂM · HỒI LƯỚT NHANH', 1.8); }
    if (e.type === 'near') { burst(e.x, e.y + 20, '#6ce9cf', 10); floater('NÉ SÁT +' + e.points, e.x + 20, e.y, '#8ff4d8'); }
    if (e.type === 'shield') { burst(e.x, e.y, '#7dedde', 20); message('LÁ CHẮN · 8 GIÂY BẢO VỆ'); }
    if (e.type === 'shieldBreak') { burst(e.x, e.y, '#78efdf', 24, 200); shake = reduced ? 0 : 3; }
    if (e.type === 'dash') { burst(engine.player.x - 16, engine.player.y, '#6ce9cf', 18, 240); }
    if (e.type === 'warning') message(e.text, 1.25);
    if (e.type === 'level') { updateLevel(); message('CHẶNG ' + String(e.level).padStart(2, '0') + ' · ' + phases[e.level - 1], 2.2); }
    if (e.type === 'explosion') { burst(e.x, e.y, '#ff9364', 19, 170); }
    if (e.type === 'death') {
      held = false; flapKeys.clear(); deadAt = visualTime; overPresented = false;
      burst(e.x, e.y, '#77dfcb', 24, 210); burst(e.x, e.y, '#ff946d', 14, 180);
      shake = reduced ? 0 : 9; flash = reduced ? 0 : .13;
      $('dashButton').hidden = true; $('shieldLabel').hidden = true; $('chainHUD').hidden = true;
      bestThisRun = engine.score; recordBefore = currentRecord();
      if (daily) { records.date = challengeDate; records.daily = Math.max(recordBefore, bestThisRun); }
      else records[mode] = Math.max(recordBefore, bestThisRun);
      persist(); updateRecords();
    }
  }
  function updateLevel() {
    $('levelValue').textContent = daily ? 'ĐƯỜNG BAY ' + challengeDate.slice(8) + '/' + challengeDate.slice(5, 7) : 'CHẶNG ' + String(engine.level).padStart(2, '0') + ' · ' + phases[engine.level - 1];
  }
  function chooseMode(value) {
    if (!MODES[value]) return;
    mode = value;
    document.querySelectorAll('[data-mode]').forEach(b => { const selected = b.dataset.mode === value; b.classList.toggle('selected', selected); b.setAttribute('aria-pressed', String(selected)); });
    $('modeDescription').textContent = descriptions[mode]; updateRecords();
  }
  async function start(isDaily = false, keepDate = false) {
    if(!await scores.begin({mode:isDaily?'daily':mode,date:keepDate?challengeDate:sharedDate()||localDate()}))return;
    daily = isDaily;
    if (daily && !keepDate) challengeDate = sharedDate() || localDate();
    audioUnlock(); held = false; flapKeys.clear(); pointerId = null; accumulator = 0; lastFrame = 0; lastHUD = 0;
    particles = []; floaters = []; shake = 0; flash = 0; camera = 0; overPresented = false;
    const seed = daily ? hash('ncn-flight-2026-v1:' + challengeDate) : (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    engine.start(daily ? 'normal' : mode, seed);
    for (const id of ['welcomeScreen', 'overScreen', 'pauseScreen', 'helpScreen']) $(id).hidden = true;
    $('hud').hidden = false; $('chainHUD').hidden = false; $('dashButton').hidden = false; $('sceneCaption').hidden = true;
    $('shareStatus').textContent = '';
    updateLevel(); updateHUD(); shell.scrollIntoView({block: 'start', behavior: 'instant'}); canvas.focus({ preventScroll: true });
    message('CHẠM ĐỂ BAY · SHIFT / ϟ ĐỂ LƯỚT', 2.4);
  }
  function home() {
    engine.status = 'ready'; held = false; flapKeys.clear(); accumulator = 0;
    ['overScreen', 'pauseScreen', 'helpScreen', 'hud', 'dashButton', 'shieldLabel', 'chainHUD'].forEach(id => $(id).hidden = true);
    $('welcomeScreen').hidden = false; $('sceneCaption').hidden = false; $('runMessage').classList.remove('show');
    updateRecords(); $('startButton').focus({ preventScroll: true });
  }
  function externalPanel() {
    return document.body.classList.contains('ncn-menu-open') || Boolean(document.querySelector('dialog[open],.ncn-account-menu[open]'));
  }
  function pause({focus = true} = {}) {
    if (engine.status !== 'playing') return;
    engine.pause(); scores.checkpoint(engine.score,0,{force:true}); held = false; flapKeys.clear(); accumulator = 0;
    $('pauseScreen').hidden = false; $('dashButton').hidden = true; scrollUI?.show();
    if (focus && !externalPanel()) $('resumeButton').focus({ preventScroll: true });
  }
  function resume() {
    if (engine.status !== 'paused' || externalPanel()) return;
    $('pauseScreen').hidden = true; $('helpScreen').hidden = true; $('dashButton').hidden = false;
    held = false; flapKeys.clear(); accumulator = 0; lastFrame = 0; engine.resume(); canvas.focus({ preventScroll: true }); audioUnlock();
  }
  function showHelp() {
    if (!$('helpScreen').hidden) return;
    helpPrevious = engine.status;
    if (engine.status === 'playing') pause();
    $('pauseScreen').hidden = true; $('helpScreen').hidden = false; $('closeHelpButton').focus({ preventScroll: true });
  }
  function closeHelp() {
    $('helpScreen').hidden = true;
    if (helpPrevious === 'playing' || helpPrevious === 'paused') { $('pauseScreen').hidden = false; $('resumeButton').focus({ preventScroll: true }); }
    else if (helpPrevious === 'over') $('retryButton').focus({ preventScroll: true });
    else $('startButton').focus({ preventScroll: true });
  }
  function presentResult() {
    scores.finish(bestThisRun);
    overPresented = true;
    const text = deaths[engine.reason] || deaths.wall;
    $('deathTitle').textContent = text[0]; $('deathText').textContent = text[1]; $('resultTip').textContent = text[2];
    $('resultKicker').textContent = daily ? 'ĐƯỜNG BAY ' + challengeDate + ' · CĂNG THẬT' : MODES[mode].name.toUpperCase() + ' · CHUYẾN BAY KẾT THÚC';
    $('finalScore').textContent = bestThisRun.toLocaleString('vi-VN');
    $('finalDistance').textContent = Math.floor(engine.distance) + ' m'; $('finalStars').textContent = engine.stars; $('finalNear').textContent = engine.nearMisses;
    $('newRecord').hidden = bestThisRun <= recordBefore || bestThisRun === 0;
    const medals = [{ at: 0, name: 'TẬP BAY' }, { at: 250, name: 'CÁNH ĐỒNG' }, { at: 600, name: 'CÁNH BẠC' }, { at: 1200, name: 'CÁNH VÀNG' }, { at: 2500, name: 'HUYỀN THOẠI' }];
    let index = medals.findIndex(m => m.at > bestThisRun); if (index === -1) index = medals.length;
    const medal = medals[index - 1], next = medals[index];
    $('medalName').textContent = '✦ ' + medal.name;
    $('medalTarget').textContent = next ? 'Mốc tiếp theo: ' + next.at.toLocaleString('vi-VN') : 'Đã chạm mốc cao nhất';
    $('medalFill').style.width = (next ? clamp((bestThisRun - medal.at) / (next.at - medal.at) * 100, 0, 100) : 100) + '%';
    $('chainResult').textContent = 'Bộ 3 sao: ' + engine.bestChain + ' liên tiếp · Nhặt đủ bộ giúp hồi Lướt nhanh hơn.';
    if (!persistent) $('resultTip').textContent += ' Điểm chỉ được giữ trong phiên này.';
    $('overScreen').hidden = false; $('retryButton').focus({ preventScroll: true });
  }
  function updateHUD() {
    text('scoreValue', engine.score); text('starsValue', engine.stars);
    text('distanceValue', Math.floor(engine.distance) + ' m');
    text('comboValue', engine.combo > 1 ? 'COMBO ×' + engine.combo : '');
    text('chainValue', engine.starChain + ' / 3');
    text('chainTitle', engine.chains > 0 ? 'CHUỖI ×' + engine.chains : 'NHẶT 3 SAO LIỀN');
    $('chainFill').style.transform = 'scaleX(' + engine.starChain / 3 + ')';
    const ready = engine.dashCooldown <= 0;
    if ($('dashButton').disabled === ready) $('dashButton').disabled = !ready;
    text('dashTitle', ready ? 'LƯỚT' : engine.dashCooldown.toFixed(1) + 's');
    text('dashHint', ready ? 'SHIFT / D' : 'ĐANG HỒI'); $('dashFill').style.transform = 'scaleX(' + (8 - engine.dashCooldown) / 8 + ')';
    const shieldHidden = engine.shield <= 0;
    if ($('shieldLabel').hidden !== shieldHidden) $('shieldLabel').hidden = shieldHidden;
    text('shieldTime', engine.shield.toFixed(1) + 's');
  }
  function resize() {
    const rect = shell.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextWidth = Math.max(320, 640 * rect.width / rect.height);
    if (Math.abs(nextWidth - width) > 100 && engine.status === 'playing') pause();
    if (Math.abs(nextWidth - width) > .01) { width = nextWidth; engine.resize(width); }
    painter.resize(width, rect.width, rect.height);
  }
  function ellipse(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function render(dt) {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / 640, 0, 0);
    ctx.save();
    if (shake > .2 && !reduced) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.pow(.02, dt); }
    const alpha = engine.status === 'playing' ? clamp(accumulator * 120, 0, 1) : 1;
    const sceneTime = engine.status === 'ready' ? visualTime : (engine.previousTime ?? engine.time) + (engine.time - (engine.previousTime ?? engine.time)) * alpha;
    if (engine.status !== 'ready') camera = ((engine.previousDistance ?? engine.distance) + (engine.distance - (engine.previousDistance ?? engine.distance)) * alpha) * 10;
    painter.paint(engine, {time: sceneTime, camera, alpha, reduced});
    for (const p of particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt;
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ellipse(p.x, p.y, p.r, p.color);
    }
    particles = particles.filter(p => p.life > 0); ctx.globalAlpha = 1;
    for (const f of floaters) { f.life -= dt; f.y -= 25 * dt; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.color; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.text, f.x, f.y); }
    floaters = floaters.filter(f => f.life > 0); ctx.globalAlpha = 1;
    if (flash > 0) { flash = Math.max(0, flash - dt); ctx.fillStyle = '#ffad7d'; ctx.globalAlpha = flash; ctx.fillRect(0, 0, width, 640); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function frame(timestamp) {
    const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0; lastFrame = timestamp; visualTime += dt;
    if (engine.status === 'playing') {
      accumulator += dt;
      while (accumulator + 1e-9 >= 1 / 120) { engine.update(1 / 120, held || flapKeys.size > 0); accumulator = Math.max(0, accumulator - 1 / 120); if (engine.status !== 'playing') break; }
      if (timestamp - lastHUD >= 80) { updateHUD(); lastHUD = timestamp; }
    } else { accumulator = 0; if (engine.status === 'ready' && !reduced) camera += 18 * dt; }
    if (engine.status === 'over' && !overPresented && visualTime - deadAt > .48) presentResult();
    if (messageUntil && visualTime > messageUntil) { $('runMessage').classList.remove('show'); messageUntil = 0; }
    render(dt); requestAnimationFrame(frame);
  }
  const scores=mountScores({game:'flight',host:shell,anchor:document.querySelector('.underbar'),pause:()=>pause({focus:false})});
  $('startButton').addEventListener('click', () => start(false));
  $('dailyButton').addEventListener('click', () => start(true));
  $('retryButton').addEventListener('click', () => { if (engine.status === 'over' && overPresented) start(daily, true); });
  $('homeButton').addEventListener('click', home); $('pauseHomeButton').addEventListener('click', home);
  $('pauseButton').addEventListener('click', pause); $('resumeButton').addEventListener('click', resume);
  $('helpButton').addEventListener('click', showHelp); $('closeHelpButton').addEventListener('click', closeHelp);
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => chooseMode(b.dataset.mode)));
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0 || pointerId !== null || engine.status !== 'playing') return;
    e.preventDefault(); pointerId = e.pointerId; held = true; audioUnlock(); engine.flap(); canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  function releasePointer(e) { if (e.pointerId === pointerId) { held = false; pointerId = null; } }
  window.addEventListener('pointerup', releasePointer); window.addEventListener('pointercancel', releasePointer); canvas.addEventListener('lostpointercapture', releasePointer);
  $('dashButton').addEventListener('pointerdown', e => { e.preventDefault(); if (engine.status === 'playing') { audioUnlock(); engine.activateDash(); } });
  $('dashButton').addEventListener('click', e => { if (e.detail === 0) engine.activateDash(); });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || externalPanel() || e.target.isContentEditable) return;
    if (e.code === 'Tab') {
      const modal = ['helpScreen', 'pauseScreen', 'overScreen'].map($).find(el => !el.hidden);
      if (modal) {
        const targets = Array.from(modal.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]'));
        const first = targets[0], last = targets[targets.length - 1];
        if (first && e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (first && !e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const flap = ['Space', 'ArrowUp', 'KeyW'].includes(e.code);
    if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      if (!$('helpScreen').hidden) closeHelp(); else if (engine.status === 'playing') pause(); else if (engine.status === 'paused') resume();
      return;
    }
    if (engine.status === 'playing' && (flap || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyD')) {
      e.preventDefault(); if (e.repeat) return; audioUnlock();
      if (flap) { flapKeys.add(e.code); engine.flap(); } else engine.activateDash();
    } else if (engine.status === 'ready' && flap && e.target === canvas && !e.repeat) { e.preventDefault(); start(false); }
    else if (engine.status === 'over' && e.code === 'KeyR' && overPresented && !e.repeat) { e.preventDefault(); start(daily, true); }
  });
  document.addEventListener('keyup', e => flapKeys.delete(e.code));
  const checkPanels = () => { if (externalPanel()) pause({focus: false}); };
  const panelObserver = new MutationObserver(entries => { if (entries.some(e => e.target === document.body || e.attributeName === 'open')) checkPanels(); });
  panelObserver.observe(document.body, {attributes: true, subtree: true, attributeFilter: ['class', 'open']});
  document.addEventListener('toggle', checkPanels, true);
  window.addEventListener('blur', () => { held = false; flapKeys.clear(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held = false; flapKeys.clear(); pause(); } lastFrame = 0; });
  function soundButton() { $('soundButton').setAttribute('aria-pressed', String(!muted)); $('soundButton').setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh'); $('soundButton').title = muted ? 'Bật âm thanh' : 'Tắt âm thanh'; $('soundButton').style.opacity = muted ? '.5' : '1'; }
  $('soundButton').addEventListener('click', () => { muted = !muted; audioUnlock(); soundButton(); persist(); if (!muted) tone(660, .09); });
  $('motionCheckbox').checked = reduced;
  $('motionCheckbox').addEventListener('change', e => { reduced = e.target.checked; document.body.classList.toggle('reduced-motion', reduced); persist(); });
  document.body.classList.toggle('reduced-motion', reduced); soundButton();
  if (!shell.requestFullscreen && !shell.webkitRequestFullscreen) $('fullscreenButton').hidden = true;
  $('fullscreenButton').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
      else await (shell.requestFullscreen ? shell.requestFullscreen() : shell.webkitRequestFullscreen());
    } catch (_) { message('Trình duyệt chưa cho phép toàn màn hình.'); }
  });
  document.addEventListener('fullscreenchange', resize); document.addEventListener('webkitfullscreenchange', resize);
  $('shareButton').addEventListener('click', async () => {
    const url = 'https://nguyencongnghe.com/flappy-bird/' + (daily ? '?challenge=' + challengeDate : '');
    const text = 'Mình vừa đạt ' + bestThisRun + ' điểm trong Bay Đi Đừng Cáu (' + (daily ? 'đường bay ' + challengeDate : MODES[mode].name) + '). Bạn bay được bao xa?';
    try {
      if (navigator.share) { await navigator.share({ title: 'Bay Đi Đừng Cáu', text, url }); $('shareStatus').textContent = 'Đã mở chia sẻ.'; }
      else if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text + '\n' + url); $('shareStatus').textContent = 'Đã sao chép điểm và đường dẫn.'; }
      else $('shareStatus').textContent = text + ' ' + url;
    } catch (err) { if (err.name !== 'AbortError') $('shareStatus').textContent = text + ' ' + url; }
  });
  if (sharedDate()) $('dailyButton').querySelector('small').textContent = 'Lời thách đấu · ' + sharedDate();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(shell); else window.addEventListener('resize', resize);
  resize(); chooseMode('normal'); requestAnimationFrame(frame);
})();
