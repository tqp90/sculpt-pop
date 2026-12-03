// Sculpt Pop - an original voxel color-popping puzzle built for YouTube Playables.
(function () {
  'use strict';
  const { PALETTE, MODELS, buildModel } = window.CC_MODELS;

  // ---------------------------------------------------------------- SDK wrapper
  // Inside YouTube we use the Playables SDK for everything (save, audio, pause, language).
  // Outside YouTube (local testing / web preview) a small stand-in keeps the game playable.
  const IN_YT = typeof ytgame !== 'undefined' && ytgame.IN_PLAYABLES_ENV;
  const SDK = IN_YT ? {
    firstFrameReady: () => ytgame.game.firstFrameReady(),
    gameReady: () => ytgame.game.gameReady(),
    loadData: () => ytgame.game.loadData(),
    saveData: (s) => ytgame.game.saveData(s),
    sendScore: (v) => ytgame.engagement.sendScore({ value: v }),
    isAudioEnabled: () => ytgame.system.isAudioEnabled(),
    onAudioEnabledChange: (cb) => ytgame.system.onAudioEnabledChange(cb),
    onPause: (cb) => ytgame.system.onPause(cb),
    onResume: (cb) => ytgame.system.onResume(cb),
    getLanguage: () => ytgame.system.getLanguage(),
    logError: () => { try { ytgame.health.logError(); } catch (e) { /* best effort */ } },
  } : (function () {
    // Local preview only: this branch never runs on YouTube, where cloud save is used.
    const KEY = 'chroma-chisel-preview-save';
    return {
      firstFrameReady() {}, gameReady() {},
      loadData: () => { try { return Promise.resolve(window.localStorage.getItem(KEY) || ''); } catch (e) { return Promise.resolve(''); } },
      saveData: (s) => { try { window.localStorage.setItem(KEY, s); } catch (e) { /* preview without storage */ } return Promise.resolve(); },
      sendScore: () => Promise.resolve(),
      isAudioEnabled: () => true, onAudioEnabledChange() {}, onPause() {}, onResume() {},
      getLanguage: () => Promise.resolve(location.hash === '#vi' ? 'vi-VN' : 'en-US'),
      logError() {},
    };
  })();

  // ---------------------------------------------------------------- text
  const TXT = {
    en: {
      level: 'Level', lv: 'Lv', undo: 'Undo', shuffle: 'Shuffle', slot: '+1 Slot', paused: 'Paused', music: 'Music', sfx: 'Sound effects',
      haptic: 'Vibration', resume: 'Resume', gallery: 'Gallery', restart: 'Restart', retry: 'Try again', close: 'Close',
      outTitle: 'Out of room!', outText: 'Every slot is busy and none of those blocks can reach their color.',
      cont: 'Add a slot and keep going', contFree: 'free', cleared: 'Sculpture cleared!', next: 'Next level', nextIn: 'Next level in',
      earned: 'coins', score: 'Score', total: 'Total', newIn: 'Added to your gallery', collected: 'collected',
      tut1: 'Tap a block to launch it', tut2: 'It pops every matching cube it can see', tut3: 'Drag to spin the sculpture',
      noSlot: 'No free slot! Wait for a block to finish', notEnough: 'Not enough coins', daily: 'Daily gift: +1 of every booster!',
      undoNone: 'Nothing to undo', fever: 'FEVER', rotate: 'Spin to find hidden colors', allDoneT: 'Gallery complete!',
      allDone: 'You cleared every original sculpture. Remix sculptures with new colors keep coming, so keep popping!',
      nextUp: 'Next sculpture', boss: 'BOSS LEVEL', bossSub: '4 slots · double coins', bonusLvl: 'BONUS LEVEL', bonusSub: '6 slots · comet blocks',
      overload: 'Dock jammed! Spin to find colors', play: 'Play', assist: 'Here is an extra slot to help you!', closeCall: 'Close call!', streak: 'Win streak', chapterDone: 'Chapter complete! +50 coins',
      tip_merge: 'Put 3 blocks of one color in the dock and they merge into one power block.',
      tip_core: 'Sculptures here hide surprise colors deep inside. Peel the outside first, then their blocks get to work.',
      tip_hidden: 'Some blocks hide behind a ? until they reach the front. Keep a free slot for surprises.',
      tip_lock: 'Locked blocks open after you pop enough cubes. Plan around the column they block.',
      tip_boss: 'Only 4 slots this time and some deep colors come early. Watch the dock, rotate a lot, and earn double coins.',
      tip_comet: 'Bonus level! 6 slots, and comet blocks with a rainbow edge drill their color anywhere, even out of sight. Enjoy!',
      remixTip: 'A new season: every sculpture returns with fresh colors and all the tricks mixed together.', merge: 'MERGE', hidden: 'Hidden', chapter: 'Chapter', bonus: '+1 of every booster', locked: 'Locked',
    },
    vi: {
      level: 'Màn', lv: 'Màn', undo: 'Hoàn tác', shuffle: 'Xáo trộn', slot: '+1 Ô', paused: 'Tạm dừng', music: 'Nhạc nền', sfx: 'Hiệu ứng âm thanh',
      haptic: 'Rung', resume: 'Chơi tiếp', gallery: 'Bộ sưu tập', restart: 'Chơi lại', retry: 'Thử lại', close: 'Đóng',
      outTitle: 'Hết chỗ rồi!', outText: 'Tất cả các ô đều đầy và không khối nào chạm được tới màu của nó.',
      cont: 'Thêm 1 ô và chơi tiếp', contFree: 'miễn phí', cleared: 'Đã phá xong!', next: 'Màn tiếp theo', nextIn: 'Màn tiếp theo sau',
      earned: 'xu', score: 'Điểm', total: 'Tổng', newIn: 'Đã thêm vào bộ sưu tập', collected: 'đã sưu tầm',
      tut1: 'Chạm vào một khối để phóng nó lên', tut2: 'Nó bắn vỡ mọi ô cùng màu mà nó nhìn thấy', tut3: 'Kéo để xoay mô hình',
      noSlot: 'Hết ô trống! Chờ một khối bắn xong', notEnough: 'Không đủ xu', daily: 'Quà mỗi ngày: +1 mỗi loại trợ giúp!',
      undoNone: 'Không có gì để hoàn tác', fever: 'BÙNG NỔ', rotate: 'Xoay để tìm màu bị che', allDoneT: 'Hoàn thành bộ sưu tập!',
      allDone: 'Bạn đã phá hết mọi mô hình gốc. Các bản phối màu mới sẽ tiếp tục xuất hiện, chơi tiếp nhé!',
      nextUp: 'Mô hình tiếp theo', boss: 'MÀN TRÙM', bossSub: '4 ô · nhân đôi xu', bonusLvl: 'MÀN THƯỞNG', bonusSub: '6 ô · khối sao chổi',
      overload: 'Kẹt ô! Xoay để tìm màu', play: 'Chơi', assist: 'Tặng bạn thêm 1 ô để dễ thở hơn!', closeCall: 'Thoát hiểm!', streak: 'Chuỗi thắng', chapterDone: 'Hoàn thành chương! +50 xu',
      tip_merge: 'Đưa 3 khối cùng màu lên ô chờ, chúng sẽ gộp thành 1 khối siêu mạnh.',
      tip_core: 'Mô hình ở đây giấu màu bất ngờ sâu bên trong. Bóc lớp ngoài trước, khối của màu đó mới bắn được.',
      tip_hidden: 'Một số khối ẩn sau dấu ? cho tới khi lên hàng đầu. Luôn chừa một ô trống cho bất ngờ.',
      tip_lock: 'Khối khóa sẽ mở khi bạn phá đủ số ô. Hãy tính trước vì nó chặn cả cột phía sau.',
      tip_boss: 'Lần này chỉ có 4 ô và vài màu nằm sâu sẽ đến sớm. Để ý ô chờ, xoay nhiều, nhận gấp đôi xu.',
      tip_comet: 'Màn thưởng! Có 6 ô, và khối sao chổi viền cầu vồng bắn màu của nó ở mọi chỗ, kể cả chỗ khuất. Tận hưởng nhé!',
      remixTip: 'Mùa mới: mọi mô hình trở lại với màu mới và tất cả thử thách trộn lẫn.', merge: 'GỘP', hidden: 'Ẩn', chapter: 'Chương', bonus: '+1 mỗi loại trợ giúp', locked: 'Chưa mở',
    },
  };
  let lang = 'en';
  const t = (k) => (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k;

  // ---------------------------------------------------------------- save
  const DEFAULT_SAVE = () => ({ v: 1, level: 1, coins: 60, score: 0, stars: 0, boosters: { undo: 2, shuffle: 2, slot: 2 },
    collection: [], settings: { music: true, sfx: true, haptic: true }, tut: false, day: '', allDoneShown: false, plays: 0,
    seen: [], lvlFail: { level: 0, n: 0 }, streak: 0, bestStreak: 0 });
  let save = DEFAULT_SAVE();
  let canSave = false;
  function parseSave(str) {
    const d = DEFAULT_SAVE();
    if (!str) return d;
    try {
      const o = JSON.parse(str);
      if (!o || typeof o !== 'object') return d;
      // merge field by field so saves from older versions always load safely
      for (const k of Object.keys(d)) if (o[k] !== undefined && typeof o[k] === typeof d[k]) d[k] = o[k];
      d.boosters = Object.assign(DEFAULT_SAVE().boosters, o.boosters || {});
      d.settings = Object.assign(DEFAULT_SAVE().settings, o.settings || {});
      if (!Array.isArray(d.collection)) d.collection = [];
      if (!Array.isArray(d.seen)) d.seen = [];
      if (!d.lvlFail || typeof d.lvlFail.level !== 'number') d.lvlFail = { level: 0, n: 0 };
      d.level = Math.max(1, Math.floor(d.level) || 1);
      return d;
    } catch (e) { return d; }
  }
  function persist() {
    if (!canSave) return;
    SDK.saveData(JSON.stringify(save)).catch(() => {});
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  // ---------------------------------------------------------------- audio (synthesized, no files)
  const Audio = {
    mood: 0, tension: 0, ctx: null, master: null, musicGain: null, sfxGain: null, ytOn: true, timer: null, step: 0, nextT: 0, suspended: false,
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
      this.apply();
      this.startMusic();
    },
    apply() {
      if (!this.ctx) return;
      const on = this.ytOn && !this.suspended;
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, now, 0.02);
      this.musicGain.gain.setTargetAtTime(save.settings.music ? 0.32 : 0, now, 0.05);
      this.sfxGain.gain.setTargetAtTime(save.settings.sfx ? 0.55 : 0, now, 0.02);
    },
    suspend() { this.suspended = true; this.apply(); this.stopMusic(); if (this.ctx) this.ctx.suspend().catch(() => {}); },
    resume() { this.suspended = false; if (this.ctx) { this.ctx.resume().catch(() => {}); this.apply(); this.startMusic(); } },
    canPlay(kind) { return this.ctx && this.ytOn && !this.suspended && (kind === 'm' ? save.settings.music : save.settings.sfx); },
    tone(freq, dur, type, vol, when, slide) {
      const c = this.ctx, t0 = when || c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.sfxGain); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    sfx(name, p) {
      if (!this.canPlay('s')) return;
      const n = this.ctx.currentTime;
      if (name === 'pop') { const f = 520 + (p || 0) * 22; this.tone(f, 0.07, 'triangle', 0.18, n, f * 1.6); }
      else if (name === 'tap') this.tone(330, 0.09, 'square', 0.08, n, 660);
      else if (name === 'land') this.tone(220, 0.08, 'sine', 0.2, n, 140);
      else if (name === 'done') { this.tone(660, 0.1, 'triangle', 0.16, n); this.tone(990, 0.14, 'triangle', 0.14, n + 0.07); }
      else if (name === 'deny') this.tone(160, 0.18, 'sawtooth', 0.08, n, 110);
      else if (name === 'win') [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.16, n + i * 0.09));
      else if (name === 'fail') [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.16, n + i * 0.14));
      else if (name === 'heart') { this.tone(70, 0.12, 'sine', 0.35, n, 50); this.tone(65, 0.12, 'sine', 0.28, n + 0.16, 45); }
      else if (name === 'boost') { this.tone(440, 0.2, 'sine', 0.15, n, 1320); }
    },
    // gentle generative music: pentatonic arpeggio over soft chords
    startMusic() {
      if (!this.ctx || this.timer) return;
      this.nextT = this.ctx.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 120);
    },
    stopMusic() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
    schedule() {
      if (!this.ctx || this.suspended) return;
      const beat = 60 / 96 / 2;
      const calm = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
      const tense = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
      const chords = this.mood > 0.3 ? tense : calm;
      const drive = Math.max(this.mood || 0, this.tension || 0);
      const scale = [523.3, 587.3, 659.3, 784, 880, 1046.5];
      while (this.nextT < this.ctx.currentTime + 0.4) {
        const s = this.step, ch = chords[Math.floor(s / 16) % 4], tt = this.nextT;
        if (save.settings.music) {
          if (s % 16 === 0) ch.forEach((f) => this.pad(f / 2, beat * 16, tt));
          if (s % 2 === 0 || Math.random() < 0.3) {
            const f = s % 4 === 0 ? ch[(s / 4) % 3] * 2 : scale[(s * 7 + Math.floor(s / 16)) % scale.length];
            this.note(f, beat * 1.6, tt, 0.05);
          }
          // tension layer: pulsing bass when the dock is nearly full or on boss levels
          if (drive > 0.35 && s % 2 === 0) this.note(ch[0] / 2, beat * 0.9, tt, 0.04 + drive * 0.05);
          if (drive > 0.75 && s % 2 === 1) this.note(ch[0], beat * 0.5, tt, 0.03);
        }
        this.step++; this.nextT += beat;
      }
    },
    note(f, d, when, v) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(v, when + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      o.connect(g); g.connect(this.musicGain); o.start(when); o.stop(when + d + 0.05);
    },
    pad(f, d, when) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(0.05, when + 0.6); g.gain.linearRampToValueAtTime(0.0001, when + d);
      o.connect(g); g.connect(this.musicGain); o.start(when); o.stop(when + d + 0.05);
    },
  };
  const buzz = (ms) => { if (save.settings.haptic && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* not supported */ } } };

  // ---------------------------------------------------------------- canvas & helpers
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, qualityScale = 1, slowFrames = 0, fastFrames = 0;
  const $ = (id) => document.getElementById(id);
  const rgb = PALETTE.map((p) => [parseInt(p.hex.slice(1, 3), 16), parseInt(p.hex.slice(3, 5), 16), parseInt(p.hex.slice(5, 7), 16)]);
  const shadeStr = (c, f, mixW) => {
    let [r, g, b] = rgb[c];
    if (mixW) { r += (255 - r) * mixW; g += (255 - g) * mixW; b += (255 - b) * mixW; }
    return 'rgb(' + Math.min(255, r * f | 0) + ',' + Math.min(255, g * f | 0) + ',' + Math.min(255, b * f | 0) + ')';
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function glyph(c, type, x, y, r) {
    c.beginPath();
    if (type === 'circle') c.arc(x, y, r * 0.8, 0, 7);
    else if (type === 'tri') { c.moveTo(x, y - r); c.lineTo(x + r * 0.95, y + r * 0.75); c.lineTo(x - r * 0.95, y + r * 0.75); }
    else if (type === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } }
    else if (type === 'diamond') { c.moveTo(x, y - r); c.lineTo(x + r * 0.8, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.8, y); }
    else if (type === 'square') c.rect(x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5);
    else if (type === 'plus') { const a = r * 0.35; c.rect(x - a, y - r, a * 2, r * 2); c.rect(x - r, y - a, r * 2, a * 2); }
    else if (type === 'hex') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }
    else if (type === 'heart') { c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.2, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); }
    else if (type === 'ring') { c.arc(x, y, r * 0.85, 0, 7); c.moveTo(x + r * 0.45, y); c.arc(x, y, r * 0.45, 0, 7, true); }
    else if (type === 'cross') { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); const a = r * 0.32; c.rect(-a, -r, a * 2, r * 2); c.rect(-r, -a, r * 2, a * 2); c.restore(); }
    else if (type === 'bars') { c.rect(x - r, y - r * 0.8, r * 2, r * 0.5); c.rect(x - r, y - r * 0.15, r * 2, r * 0.5); c.rect(x - r, y + r * 0.5, r * 2, r * 0.5); }
    c.closePath();
    c.fill('evenodd');
  }

  // A launcher block in the tray or dock.
  function drawBlock(c, x, y, s, col, count, alpha, hidden, wobble, comet) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    if (wobble) c.rotate(wobble);
    const h = s / 2, r = s * 0.22;
    c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, -h, -h + s * 0.1, s, s, r); c.fill();
    if (hidden) {
      c.fillStyle = '#6b5fa8'; rrect(c, -h, -h, s, s, r); c.fill();
      c.fillStyle = '#8a7fd0'; rrect(c, -h, -h, s, s * 0.55, r); c.fill();
      c.fillStyle = '#fff'; c.font = '900 ' + (s * 0.5 | 0) + 'px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('?', 0, s * 0.04);
      c.restore(); return;
    }
    c.fillStyle = shadeStr(col, 0.72); rrect(c, -h, -h, s, s, r); c.fill();
    c.fillStyle = shadeStr(col, 1); rrect(c, -h, -h, s, s * 0.86, r); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; rrect(c, -h + s * 0.1, -h + s * 0.07, s * 0.8, s * 0.22, s * 0.1); c.fill();
    // ears give the blocks a little character
    c.fillStyle = shadeStr(col, 1);
    c.beginPath(); c.moveTo(-h + s * 0.08, -h + s * 0.18); c.lineTo(-h + s * 0.14, -h - s * 0.12); c.lineTo(-h + s * 0.38, -h + s * 0.04); c.fill();
    c.beginPath(); c.moveTo(h - s * 0.08, -h + s * 0.18); c.lineTo(h - s * 0.14, -h - s * 0.12); c.lineTo(h - s * 0.38, -h + s * 0.04); c.fill();
    c.fillStyle = 'rgba(0,0,0,.28)';
    glyph(c, PALETTE[col].glyph, -h + s * 0.2, h - s * 0.24, s * 0.1);
    if (comet) {
      const gr = c.createLinearGradient(-h, -h, h, h);
      ['#ff4d6d', '#ffd630', '#3fc456', '#3a72ff', '#9a55ff'].forEach((cc, k) => gr.addColorStop(k / 4, cc));
      c.strokeStyle = gr; c.lineWidth = s * 0.1; rrect(c, -h + s * 0.03, -h + s * 0.03, s * 0.94, s * 0.94, r); c.stroke();
      c.fillStyle = '#fff'; glyph(c, 'star', h - s * 0.2, -h + s * 0.22, s * 0.12);
    }
    const txt = String(count);
    c.font = '900 ' + ((txt.length > 2 ? 0.34 : 0.42) * s | 0) + 'px Trebuchet MS, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(2, s * 0.08); c.strokeStyle = 'rgba(30,10,40,.75)'; c.lineJoin = 'round';
    c.strokeText(txt, 0, s * 0.02); c.fillStyle = '#fff'; c.fillText(txt, 0, s * 0.02);
    c.restore();
  }

  // ---------------------------------------------------------------- voxel set
  function makeVoxelSet(model) {
    const [nx, ny, nz] = model.size;
    const n = model.vox.length;
    const vs = {
      nx, ny, nz, n, X: new Int16Array(n), Y: new Int16Array(n), Z: new Int16Array(n), C: new Uint8Array(n),
      alive: new Uint8Array(n), pending: new Uint8Array(n), grid: new Int32Array(nx * ny * nz), alive_n: n,
      cx: (nx - 1) / 2, cy: (ny - 1) / 2, cz: (nz - 1) / 2, byColor: PALETTE.map(() => []),
    };
    model.vox.forEach((v, i) => {
      vs.X[i] = v[0]; vs.Y[i] = v[1]; vs.Z[i] = v[2]; vs.C[i] = v[3]; vs.alive[i] = 1;
      vs.grid[v[0] + nx * (v[1] + ny * v[2])] = i + 1;
      vs.byColor[v[3]].push(i);
    });
    return vs;
  }
  const cell = (vs, x, y, z) => (x < 0 || y < 0 || z < 0 || x >= vs.nx || y >= vs.ny || z >= vs.nz ? 0 : vs.grid[x + vs.nx * (y + vs.ny * z)]);

  // depth of each voxel = steps from the outside air (used to order the launchers)
  function computeDepth(vs) {
    const d = new Int16Array(vs.n).fill(-1), q = [];
    const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    // flood the outside air from a padded box
    const px = vs.nx + 2, py = vs.ny + 2, pz = vs.nz + 2, air = new Uint8Array(px * py * pz), aq = [0];
    air[0] = 1;
    while (aq.length) {
      const i = aq.pop(), x = i % px, y = ((i / px) | 0) % py, z = (i / (px * py)) | 0;
      for (const [dx, dy, dz] of D6) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= px || Y >= py || Z >= pz) continue;
        const j = X + px * (Y + py * Z);
        if (air[j]) continue;
        const g = cell(vs, X - 1, Y - 1, Z - 1);
        if (g) { if (d[g - 1] < 0) { d[g - 1] = 0; q.push(g - 1); } continue; }
        air[j] = 1; aq.push(j);
      }
    }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      for (const [dx, dy, dz] of D6) {
        const g = cell(vs, vs.X[i] + dx, vs.Y[i] + dy, vs.Z[i] + dz);
        if (g && d[g - 1] < 0) { d[g - 1] = d[i] + 1; q.push(g - 1); }
      }
    }
    for (let i = 0; i < vs.n; i++) if (d[i] < 0) d[i] = 0;
    return d;
  }

  // ---------------------------------------------------------------- camera / renderer
  function camera(yaw, pitch) {
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return {
      c, s, cp, sp,
      // view-space images of world axes (x, y, z)
      ax: [c, s * sp, -s * cp], ay: [0, cp, sp], az: [s, -c * sp, c * cp],
      dir: [-s * cp, sp, c * cp], // direction from a voxel toward the camera, in world space
    };
  }
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const LIGHT = (() => { const l = [-0.35, 0.8, 0.5], m = Math.hypot(...l); return l.map((v) => v / m); })();
  let faceBuf = { id: new Int32Array(8192), f: new Uint8Array(8192), d: new Float32Array(8192), o: new Uint32Array(8192) };

  function drawVoxels(c, vs, cam, ox, oy, k, opts) {
    opts = opts || {};
    const { ax, ay, az } = cam;
    const view = (x, y, z) => [x * ax[0] + y * ay[0] + z * az[0], x * ax[1] + y * ay[1] + z * az[1], x * ax[2] + y * ay[2] + z * az[2]];
    // which faces point at the camera, and their lighting
    const vis = [], bright = [];
    for (let f = 0; f < 6; f++) {
      const n = view(...FACES[f]);
      vis[f] = n[2] > 0.001;
      const dl = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
      bright[f] = 0.6 + 0.42 * Math.max(0, dl);
    }
    const fills = [], edges = [];
    for (let col = 0; col < PALETTE.length; col++) {
      fills[col] = []; edges[col] = [];
      for (let f = 0; f < 6; f++) { fills[col][f] = opts.silhouette ? 'rgba(' + (70 + bright[f] * 60 | 0) + ',' + (55 + bright[f] * 50 | 0) + ',' + (130 + bright[f] * 70 | 0) + ',.95)' : shadeStr(col, bright[f]); edges[col][f] = opts.silhouette ? 'rgba(255,255,255,.12)' : shadeStr(col, bright[f] * 0.8); }
    }
    let cnt = 0;
    for (let i = 0; i < vs.n; i++) {
      if (!vs.alive[i]) continue;
      const x = vs.X[i], y = vs.Y[i], z = vs.Z[i];
      for (let f = 0; f < 6; f++) {
        if (!vis[f]) continue;
        const F = FACES[f];
        if (cell(vs, x + F[0], y + F[1], z + F[2])) continue;
        if (cnt >= faceBuf.id.length) {
          const nb = faceBuf.id.length * 2;
          const grow = (A, T) => { const a = new T(nb); a.set(A); return a; };
          faceBuf = { id: grow(faceBuf.id, Int32Array), f: grow(faceBuf.f, Uint8Array), d: grow(faceBuf.d, Float32Array), o: new Uint32Array(nb) };
        }
        const px = x - vs.cx + F[0] * 0.5, py = y - vs.cy + F[1] * 0.5, pz = z - vs.cz + F[2] * 0.5;
        faceBuf.id[cnt] = i; faceBuf.f[cnt] = f; faceBuf.d[cnt] = px * ax[2] + py * ay[2] + pz * az[2]; faceBuf.o[cnt] = cnt;
        cnt++;
      }
    }
    const ord = Array.prototype.slice.call(faceBuf.o.subarray(0, cnt));
    const D = faceBuf.d;
    ord.sort((a, b) => D[a] - D[b]);
    // screen-space axis vectors
    const ex = [ax[0] * k, -ax[1] * k], ey = [ay[0] * k, -ay[1] * k], ez = [az[0] * k, -az[1] * k];
    const E = [ex, ey, ez];
    c.lineWidth = Math.max(0.6, k * 0.07);
    c.lineJoin = 'round';
    const pulse = opts.time ? 0.35 + 0.35 * Math.sin(opts.time * 30) : 0.5;
    for (let q = 0; q < cnt; q++) {
      const j = ord[q], i = faceBuf.id[j], f = faceBuf.f[j], F = FACES[f];
      const x = vs.X[i] - vs.cx, y = vs.Y[i] - vs.cy, z = vs.Z[i] - vs.cz;
      const sx = ox + x * ex[0] + y * ey[0] + z * ez[0], sy = oy + x * ex[1] + y * ey[1] + z * ez[1];
      const na = f >> 1, ua = (na + 1) % 3, va = (na + 2) % 3;
      const n = E[na], u = E[ua], v = E[va], sg = F[na] * 0.5;
      const cx = sx + n[0] * sg, cy = sy + n[1] * sg;
      const ux = u[0] * 0.5, uy = u[1] * 0.5, vx = v[0] * 0.5, vy = v[1] * 0.5;
      const col = vs.C[i];
      c.beginPath();
      c.moveTo(cx + ux + vx, cy + uy + vy); c.lineTo(cx + ux - vx, cy + uy - vy); c.lineTo(cx - ux - vx, cy - uy - vy); c.lineTo(cx - ux + vx, cy - uy + vy);
      c.closePath();
      if (vs.pending[i]) c.fillStyle = shadeStr(col, bright[f], pulse);
      else if (opts.highlight === col && !opts.silhouette) c.fillStyle = shadeStr(col, bright[f], 0.18);
      else c.fillStyle = fills[col][f];
      c.fill();
      c.strokeStyle = edges[col][f];
      c.stroke();
    }
    return cnt;
  }

  // Thumbnails for the gallery and the win card.
  const thumbCache = {};
  function renderThumb(canvas, index, remix, silhouette) {
    const key = index + ':' + remix + ':' + (silhouette ? 1 : 0) + ':' + canvas.width;
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (thumbCache[key]) { c.drawImage(thumbCache[key], 0, 0); return; }
    const vs = makeVoxelSet(buildModel(index, remix));
    const diag = Math.hypot(vs.nx, vs.ny, vs.nz);
    const k = (canvas.width * 0.9) / diag;
    drawVoxels(c, vs, camera(0.6, 0.42), canvas.width / 2, canvas.height / 2, k, { silhouette });
    const off = document.createElement('canvas'); off.width = canvas.width; off.height = canvas.height;
    off.getContext('2d').drawImage(canvas, 0, 0);
    thumbCache[key] = off;
  }

  // ---------------------------------------------------------------- game state
  const G = {
    level: 1, vs: null, model: null, cols: [], dock: [], slotCount: 5, proj: [], parts: [], floats: [],
    yaw: 0.6, pitch: 0.42, yawV: 0, autoYaw: null, autoPitch: null, idle: 0,
    over: false, won: false, failed: false, boostersUsed: 0, continued: 0, freeContinue: true,
    levelScore: 0, recentShots: [], dockHistory: [], time: 0, stuckT: 0, tut: 0, tutT: 0, dragDist: 0,
    winT: -1, countdown: 0, shake: 0, idCounter: 0, hint: '', hintT: 0, viewVer: 0, stuckCache: null,
  };
  let menuPaused = false, sysPaused = false;

  // ---------------------------------------------------------------- level journey
  // 4 chapters x 5 beats. Each chapter teaches one new idea, then plays with it:
  // intro (learn safely) -> practice -> bonus (breather, big satisfying pops) -> twist -> boss (tension peak).
  // After level 20, remix seasons replay the journey with new colors and every mechanic on.
  const CHAPTERS = [
    { key: 'garden', name: { en: 'Secret Garden', vi: 'Khu vườn bí mật' }, hue: 150, mech: 'merge', models: ['toadstool', 'cactus', 'appletree', 'strawberry', 'pumpkin'] },
    { key: 'sea', name: { en: 'Seaside Breeze', vi: 'Gió biển' }, hue: 205, mech: 'core', models: ['sailboat', 'penguin', 'duck', 'whale', 'lighthouse'] },
    { key: 'home', name: { en: 'Cozy Home', vi: 'Ngôi nhà ấm áp' }, hue: 20, mech: 'hidden', models: ['teapot', 'icecream', 'cottage', 'snowman', 'owl'] },
    { key: 'sky', name: { en: 'Sky Wonders', vi: 'Kỳ quan bầu trời' }, hue: 265, mech: 'lock', models: ['rocket', 'robot', 'tower', 'crystal', 'planet'] },
  ];
  const BEATS = ['intro', 'practice', 'bonus', 'twist', 'boss'];
  function levelParams(L) {
    const season = Math.floor((L - 1) / 20), inS = (L - 1) % 20, ch = Math.floor(inS / 5), beat = BEATS[inS % 5];
    const chap = CHAPTERS[ch];
    const idx = MODELS.findIndex((m) => m.id === chap.models[inS % 5]);
    const I = ch + season * 2.5; // overall intensity
    const has = (m) => season > 0 || CHAPTERS.slice(0, ch + 1).some((c) => c.mech === m);
    const fresh = season === 0 && chap.mech; // mechanic this chapter introduces
    const P = { idx, cycle: season, chapter: ch, chap, beat, season, slots: 5, cols: 4, chisels: 8, noise: 1, core: 0, coreDepth: 2,
      hidden: 0, locks: 0, comets: 0, coinMult: 1, adversarial: 0 };
    if (beat === 'intro') { P.cols = L === 1 ? 3 : 4; P.chisels = 6 + I * 2; P.noise = 0.5 + I * 0.3; }
    else if (beat === 'practice') { P.cols = L === 2 ? 3 : 4; P.chisels = 9 + I * 3; P.noise = 1 + I * 0.6; }
    else if (beat === 'bonus') { P.slots = 6; P.cols = 4; P.chisels = 6 + I * 1.5; P.noise = 0.4; P.comets = ch === 0 && season === 0 ? 1 : 2; P.coinMult = 1.5; }
    else if (beat === 'twist') { P.cols = 5; P.chisels = 12 + I * 3; P.noise = 2 + I; }
    else { P.slots = 4; P.cols = 5; P.chisels = 12 + I * 2.5; P.noise = 3 + I; P.adversarial = Math.min(0.42, 0.3 + I * 0.04); P.coinMult = 2; }
    const calm = beat === 'bonus';
    if (has('core') && !(calm && fresh === 'core')) {
      P.core = Math.min(3, 1 + (beat === 'boss' || beat === 'twist' ? 1 : 0) + season);
      P.coreDepth = beat === 'boss' || season > 0 ? 1 : 2;
    }
    if (has('hidden') && !calm) P.hidden = Math.min(0.3, (fresh === 'hidden' && beat === 'intro' ? 0.12 : 0.2) + season * 0.03);
    if (has('lock') && !calm) P.locks = fresh === 'lock' && (beat === 'intro' || beat === 'boss') ? 1 : beat === 'boss' ? 1 : 2;
    P.chisels = Math.round(P.chisels);
    return P;
  }
  const chapterKey = (P) => P.season + ':' + P.chap.key;

  // deterministic random per level so a retry gives the same puzzle
  let seed = 1;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  function startLevel(L) {
    const p = levelParams(L);
    seed = 1234 + L * 7919;
    G.level = L;
    G.model = buildModel(p.idx, p.cycle);
    G.modelIdx = p.idx; G.cycle = p.cycle;
    const vs = makeVoxelSet(G.model);
    G.vs = vs;
    const depth = computeDepth(vs);
    // Surprise core: from level 4 the inside of a sculpture hides extra colors
    if (p.core) {
      const used = new Set(vs.C), spare = [];
      for (let c = 0; c < PALETTE.length; c++) if (!used.has(c)) spare.push(c);
      for (let i = spare.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spare[i], spare[j]] = [spare[j], spare[i]]; }
      const cores = spare.slice(0, p.core);
      if (cores.length) {
        const ph = rnd() * 10;
        for (let i = 0; i < vs.n; i++) {
          if (depth[i] < p.coreDepth) continue;
          const v = Math.sin(vs.X[i] * 0.7 + ph) + Math.sin(vs.Y[i] * 0.6 + ph * 2) + Math.sin(vs.Z[i] * 0.8 + ph * 3);
          const c = cores[Math.min(cores.length - 1, Math.floor(((v + 3) / 6) * cores.length))];
          vs.byColor[vs.C[i]].splice(vs.byColor[vs.C[i]].indexOf(i), 1);
          vs.C[i] = c; vs.byColor[c].push(i);
        }
      }
    }
    // split every color into launcher blocks and order them outside-in with some noise
    const base = vs.n / p.chisels, chunks = [];
    vs.byColor.forEach((ids, col) => {
      if (!ids.length) return;
      const sorted = ids.slice().sort((a, b) => depth[a] - depth[b] || rnd() - 0.5);
      let k = Math.max(1, Math.round(sorted.length / base));
      let start = 0;
      for (let i = 0; i < k; i++) {
        const remain = sorted.length - start, left = k - i;
        let size = i === k - 1 ? remain : Math.round((remain / left) * (0.75 + rnd() * 0.5));
        size = clamp(size, 1, remain - (left - 1));
        let dsum = 0;
        for (let j = start; j < start + size; j++) dsum += depth[sorted[j]];
        const dAvg = dsum / size;
        // boss levels deal some deep chunks early so the dock can really fill up
        const key = rnd() < p.adversarial ? (6 - dAvg) * 0.8 + rnd() * 2 : dAvg + rnd() * p.noise;
        chunks.push({ col, count: size, key, depth: dAvg });
        start += size;
      }
    });
    chunks.sort((a, b) => a.key - b.key);
    // comet blocks (bonus levels) drill their color anywhere, even out of sight; give them to the deepest chunks
    if (p.comets) chunks.slice().sort((a, b) => b.depth - a.depth).slice(0, p.comets).forEach((c) => { c.comet = true; c.key = -1; });
    chunks.sort((a, b) => a.key - b.key);
    G.cols = Array.from({ length: p.cols }, () => []);
    for (const ch of chunks) {
      let best = 0;
      for (let c = 1; c < p.cols; c++) if (G.cols[c].length < G.cols[best].length || (G.cols[c].length === G.cols[best].length && rnd() < 0.4)) best = c;
      G.cols[best].push({ id: ++G.idCounter, col: ch.col, count: ch.count, home: best, comet: !!ch.comet, hidden: !ch.comet && G.cols[best].length > 0 && rnd() < p.hidden });
    }
    // Locks: from level 8 a few blocks stay locked until enough cubes are popped
    G.popped = 0;
    if (p.locks) {
      const nLocks = p.locks;
      for (let n = 0; n < nLocks; n++) {
        const c = Math.floor(rnd() * p.cols), col = G.cols[c];
        if (col.length < 2) continue;
        const r = 1 + Math.floor(rnd() * Math.min(2, col.length - 1));
        if (col[r].lock) continue;
        col[r].lock = 1;
        // only count blocks that are not stuck behind a lock
        let avail = 0;
        G.cols.forEach((cc) => { for (const ch of cc) { if (ch.lock) break; avail += ch.count; } });
        col[r].lock = Math.max(10, Math.round(avail * (p.locks === 1 ? 0.15 : 0.25 + rnd() * 0.35)));
        col[r].hidden = false;
      }
    }
    G.colShift = G.cols.map(() => 0);
    // gentle rubber band: after two failures on the same level, start with one extra slot
    const lf = save.lvlFail || {};
    G.assist = lf.level === L && lf.n >= 2;
    G.slotCount = Math.min(7, p.slots + (G.assist ? 1 : 0)); G.dock = new Array(7).fill(null);
    G.P = p; G.beat = p.beat; G.danger = 0; G.overT = 0; OVERLOAD = p.beat === 'boss' ? 4.5 : 6; G.dangerT = 0; G.dangerTotal = 0; G.heartT = 0; G.closeCalls = 0; G.failedOnce = !!(lf.level === L && lf.n);
    G.proj = []; G.parts = []; G.floats = []; G.recentShots = []; G.dockHistory = [];
    G.over = false; G.won = false; G.failed = false; G.boostersUsed = 0; G.continued = 0; G.freeContinue = true;
    G.levelScore = 0; G.winT = -1; G.stuckT = 0; G.idle = 0; G.autoYaw = null; G.autoPitch = null;
    G.yaw = 0.6 + (L % 4) * 0.4; G.pitch = 0.42; G.yawV = 0; G.viewVer++; G.stuckCache = null;
    G.hard = p.beat === 'boss'; G.banner = L === 1 && !save.tut ? 0 : p.beat === 'boss' || p.beat === 'bonus' ? 2.4 : 1.5;
    Audio.mood = p.beat === 'boss' ? 0.5 : 0;
    G.tut = !save.tut && L === 1 ? 1 : 0; G.tutT = 0; G.dragDist = 0; G.hint = ''; G.hintT = 0;
    G.total = vs.n;
    G.levelTime = 0; G.hudStars = 0; G.merges = 0;
    G.par3 = Math.round((vs.n / 26 + chunks.length * 0.45 + 4) * (p.beat === 'boss' ? 1.3 : 1)); G.par2 = Math.round(G.par3 * 1.45);
    save.plays++;
    hideAll();
    updateHud();
    layout();
    if (G.assist) setTimeout(() => toast(t('assist')), 900);
    queueIntroCards(p);
  }

  // chapter cards and one-time tips: anticipation before each new idea
  function queueIntroCards(p) {
    const cards = [];
    if (p.beat === 'intro' && !save.seen.includes('ch:' + chapterKey(p)) && G.level > 1) {
      save.seen.push('ch:' + chapterKey(p));
      cards.push([t('chapter') + ' ' + (p.chapter + 1 + p.season * 4) + ' · ' + (p.chap.name[lang] || p.chap.name.en), p.season ? t('remixTip') : t('tip_' + p.chap.mech)]);
    }
    if (p.beat === 'boss' && !save.seen.includes('boss')) { save.seen.push('boss'); cards.push([t('boss'), t('tip_boss')]); }
    if (p.beat === 'bonus' && !save.seen.includes('comet')) { save.seen.push('comet'); cards.push([t('bonusLvl'), t('tip_comet')]); }
    if (!cards.length) return;
    persist();
    menuPaused = true;
    const next = () => {
      const c = cards.shift();
      if (!c) { menuPaused = false; $('ovInfo').classList.remove('show'); $('btnInfo').onclick = () => $('ovInfo').classList.remove('show'); return; }
      info(c[0], c[1]);
      $('btnInfo').textContent = t('play');
      $('btnInfo').onclick = next;
    };
    next();
  }

  // ---------------------------------------------------------------- visibility
  // exact voxel traversal (DDA) from the voxel center toward the camera
  function rayVisible(vs, i, dir) {
    let ix = vs.X[i], iy = vs.Y[i], iz = vs.Z[i];
    const dx = dir[0], dy = dir[1], dz = dir[2];
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const adx = Math.abs(dx), ady = Math.abs(dy), adz = Math.abs(dz);
    let tx = adx > 1e-9 ? 0.5 / adx : 1e9, ty = ady > 1e-9 ? 0.5 / ady : 1e9, tz = adz > 1e-9 ? 0.5 / adz : 1e9;
    const ddx = adx > 1e-9 ? 1 / adx : 1e9, ddy = ady > 1e-9 ? 1 / ady : 1e9, ddz = adz > 1e-9 ? 1 / adz : 1e9;
    const nx = vs.nx, ny = vs.ny, nz = vs.nz, g = vs.grid;
    for (let n = 0; n < 200; n++) {
      if (tx < ty && tx < tz) { ix += sx; tx += ddx; } else if (ty < tz) { iy += sy; ty += ddy; } else { iz += sz; tz += ddz; }
      if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return true;
      if (g[ix + nx * (iy + ny * iz)]) return false;
    }
    return true;
  }
  function findTarget(col, cam, comet) {
    const vs = G.vs, ids = vs.byColor[col];
    if (comet) {
      let best = -1, bd = -1e9;
      for (const i of ids) { if (!vs.alive[i] || vs.pending[i]) continue; const d = (vs.X[i] - vs.cx) * cam.ax[2] + (vs.Y[i] - vs.cy) * cam.ay[2] + (vs.Z[i] - vs.cz) * cam.az[2]; if (d > bd) { bd = d; best = i; } }
      return best;
    }
    let best = -1, bd = -1e9;
    const { ax, ay, az } = cam;
    for (let j = 0; j < ids.length; j++) {
      const i = ids[j];
      if (!vs.alive[i] || vs.pending[i]) continue;
      const d = (vs.X[i] - vs.cx) * ax[2] + (vs.Y[i] - vs.cy) * ay[2] + (vs.Z[i] - vs.cz) * az[2];
      if (d <= bd) continue;
      if (rayVisible(vs, i, cam.dir)) { best = i; bd = d; }
    }
    return best;
  }
  function colorVisibleAt(col, cam) {
    const vs = G.vs, ids = vs.byColor[col];
    for (let j = 0; j < ids.length; j++) { const i = ids[j]; if (vs.alive[i] && !vs.pending[i] && rayVisible(vs, i, cam.dir)) return true; }
    return false;
  }
  // nearest view (yaw, pitch) from which any of the given colors is visible
  function findView(colors) {
    let best = null, bestCost = 1e9;
    for (const pitch of [G.pitch, 0.42, 1.05, -0.3]) {
      for (let s = 0; s < 16; s++) {
        const yaw = G.yaw + (s % 2 ? -1 : 1) * Math.ceil(s / 2) * (Math.PI / 8);
        const cam = camera(yaw, pitch);
        const cost = Math.abs(yaw - G.yaw) + Math.abs(pitch - G.pitch) * 1.5;
        if (cost >= bestCost) continue;
        if (colors.some((c) => colorVisibleAt(c, cam))) { best = { yaw, pitch }; bestCost = cost; }
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- layout
  let LY = {};
  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    // cap the pixel count, and drop resolution further if frames are slow on this device
    DPR = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(2400000 / Math.max(1, W * H))) * qualityScale;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const land = W > H * 1.05;
    const nCols = G.cols.length || 4, slots = G.slotCount;
    const hudH = 66;
    const boosts = $('boosts');
    if (!land) {
      const boostH = 86;
      const cs = Math.min(70, (W - 40) / (Math.max(nCols, 4) * 1.32), H * 0.07);
      const trayRows = 3, rowH = cs * 1.12;
      const trayH = rowH * trayRows + 4;
      const trayTop = H - boostH - trayH;
      const ss = Math.min(cs * 1.08, (W - 24) / (slots * 1.18));
      const dockY = trayTop - ss * 0.95;
      LY = { land, cs, rowH, trayTop, trayH, colW: cs * 1.32, trayX: W / 2 - (nCols * cs * 1.32) / 2,
        ss, dockY, dockX: W / 2 - (slots * ss * 1.18) / 2 + ss * 0.59, slotGap: ss * 1.18,
        mx: 0, my: hudH, mw: W, mh: dockY - ss * 1.15 - hudH };
      boosts.style.left = '0px'; boosts.style.right = '0px'; boosts.style.top = (H - boostH + 8) + 'px'; boosts.style.width = '';
    } else {
      const pw = Math.min(W * 0.44, 460), px = W - pw;
      const boostH = 92;
      const cs = Math.min(70, (pw - 30) / (Math.max(nCols, 4) * 1.32), H * 0.1);
      const rowH = cs * 1.22, trayH = rowH * 3 + 8;
      const ss = Math.min(cs * 1.08, (pw - 20) / (slots * 1.18));
      const total = ss * 1.5 + trayH + boostH;
      const top = Math.max(hudH, (H - total) / 2 + 20);
      const dockY = top + ss * 0.6, trayTop = dockY + ss * 0.9;
      LY = { land, cs, rowH, trayTop, trayH, colW: cs * 1.32, trayX: px + pw / 2 - (nCols * cs * 1.32) / 2,
        ss, dockY, dockX: px + pw / 2 - (slots * ss * 1.18) / 2 + ss * 0.59, slotGap: ss * 1.18,
        mx: 0, my: hudH, mw: px, mh: H - hudH - 10, panelX: px };
      boosts.style.left = px + 'px'; boosts.style.width = pw + 'px'; boosts.style.right = ''; boosts.style.top = (trayTop + trayH + 14) + 'px';
    }
    if (G.vs) {
      const horiz = Math.hypot(G.vs.nx, G.vs.nz);
      LY.k = Math.min(LY.mw * 1.0 / horiz, LY.mh * 0.86 / (G.vs.ny * 0.92 + horiz * 0.42));
      LY.ox = LY.mx + LY.mw / 2; LY.oy = LY.my + LY.mh / 2;
    }
  }
  const slotPos = (i) => [LY.dockX + i * LY.slotGap, LY.dockY];
  const trayPos = (c, r) => [LY.trayX + LY.colW * (c + 0.5), LY.trayTop + LY.cs * 0.62 + r * LY.rowH];

  // ---------------------------------------------------------------- actions
  function tapColumn(c) {
    if (G.over || menuPaused || sysPaused) return false;
    const col = G.cols[c];
    if (!col || !col.length) return false;
    const free = G.dock.findIndex((d, i) => i < G.slotCount && !d);
    Audio.init();
    if (free < 0) { toast(t('noSlot')); Audio.sfx('deny'); G.shake = 0.25; buzz(30); return false; }
    if (col[0].lock && G.popped < col[0].lock) { toast(t('locked') + ': ' + (col[0].lock - G.popped)); Audio.sfx('deny'); G.shake = 0.15; return false; }
    const ch = col.shift();
    ch.hidden = false;
    const [fx, fy] = trayPos(c, 0);
    ch.fx = fx; ch.fy = fy; ch.anim = 0; ch.cool = 0.15; ch.kick = 0; ch.done = false;
    G.dock[free] = ch;
    G.dockHistory.push(ch);
    G.colShift[c] = 1;
    if (col[0]) col[0].hidden = false;
    G.idle = 0; G.stuckCache = null;
    Audio.sfx('tap'); buzz(12);
    if (G.tut === 1) { G.tut = 2; G.tutT = 0; }
    return true;
  }

  function useBooster(kind) {
    if (G.over || menuPaused || sysPaused) return;
    Audio.init();
    const price = 60;
    const have = save.boosters[kind] > 0;
    if (!have && save.coins < price) { toast(t('notEnough')); Audio.sfx('deny'); return; }
    let ok = false;
    if (kind === 'undo') {
      for (let h = G.dockHistory.length - 1; h >= 0; h--) {
        const ch = G.dockHistory[h], s = G.dock.indexOf(ch);
        if (s >= 0 && ch.count > 0 && !ch.done && !G.proj.some((p) => p.ch === ch)) {
          G.dock[s] = null; G.dockHistory.splice(h, 1);
          G.cols[ch.home].unshift({ id: ch.id, col: ch.col, count: ch.count, home: ch.home, hidden: false, comet: ch.comet });
          ok = true; break;
        }
      }
      if (!ok) { toast(t('undoNone')); return; }
    } else if (kind === 'shuffle') {
      const all = [].concat(...G.cols);
      if (all.length < 2) return;
      const cam = camera(G.yaw, G.pitch);
      const score = {};
      all.forEach((ch) => { if (score[ch.col] === undefined) score[ch.col] = colorVisibleAt(ch.col, cam) ? 1 : 0; });
      all.forEach((ch) => { ch.k = -score[ch.col] * 2 + Math.random(); ch.hidden = false; });
      all.sort((a, b) => a.k - b.k);
      G.cols = G.cols.map(() => []);
      all.forEach((ch, i) => { const c = i % G.cols.length; ch.home = c; G.cols[c].push(ch); });
      ok = true;
    } else if (kind === 'slot') {
      if (G.slotCount >= 7) { toast('Max'); return; }
      G.slotCount++; layout(); ok = true;
    }
    if (!ok) return;
    if (have) save.boosters[kind]--; else save.coins -= price;
    G.boostersUsed++; G.stuckCache = null;
    Audio.sfx('boost'); buzz(20);
    updateHud(); persist();
  }

  // ---------------------------------------------------------------- simulation
  function step(dt) {
    // the last few cubes pop in slow motion for a satisfying finish
    G.finale = G.vs && G.vs.alive_n > 0 && G.vs.alive_n <= Math.max(5, G.total * 0.03);
    if (G.finale) dt *= 0.5;
    G.time += dt;
    const vs = G.vs;
    if (!G.over) { G.levelTime += dt; const st = timeStars(); if (st !== G.hudStars) { G.hudStars = st; $('starsHud').innerHTML = starHtml(st); } }
    // camera: inertia and automatic helper rotation
    if (!drag.on) {
      G.yaw += G.yawV * dt; G.yawV *= Math.pow(0.04, dt);
      if (Math.abs(G.yawV) < 0.02) G.yawV = 0;
      if (G.autoYaw !== null) {
        const dy = G.autoYaw - G.yaw, dp = G.autoPitch - G.pitch;
        G.yaw += clamp(dy, -2.4 * dt, 2.4 * dt); G.pitch += clamp(dp, -1.6 * dt, 1.6 * dt);
        if (Math.abs(dy) < 0.01 && Math.abs(dp) < 0.01) { G.autoYaw = null; G.autoPitch = null; }
      }
    }
    G.idle += dt;
    G.banner = Math.max(0, (G.banner || 0) - dt);
    const cam = camera(G.yaw, G.pitch);
    for (let i = 0; i < G.colShift.length; i++) G.colShift[i] = Math.max(0, G.colShift[i] - dt * 6);
    G.shake = Math.max(0, G.shake - dt);

    // launchers in the dock
    let anyCanFire = false;
    const waiting = [];
    for (let s = 0; s < G.dock.length; s++) {
      const ch = G.dock[s];
      if (!ch) continue;
      if (ch.anim < 1) { ch.anim = Math.min(1, ch.anim + dt * 3.6); if (ch.anim >= 1) { Audio.sfx('land'); tryMerge(s); } continue; }
      ch.kick = Math.max(0, ch.kick - dt * 8);
      if (ch.done) {
        ch.out = (ch.out || 0) + dt * 4;
        if (ch.out >= 1) { G.dock[s] = null; G.stuckCache = null; }
        continue;
      }
      if (ch.count <= 0) {
        if (!G.proj.some((p) => p.ch === ch)) { ch.done = true; Audio.sfx('done'); }
        continue;
      }
      ch.cool -= dt;
      if (ch.cool > 0) { anyCanFire = true; continue; }
      const target = findTarget(ch.col, cam, ch.comet);
      if (target < 0) { waiting.push(ch.col); ch.waiting = true; continue; }
      ch.waiting = false; anyCanFire = true;
      ch.cool = ch.power || G.beat === 'bonus' ? 0.055 : 0.085; ch.count--; ch.kick = 1;
      vs.pending[target] = 1;
      const [sx, sy] = slotPos(s);
      G.proj.push({ ch, target, sx, sy: sy - LY.ss * 0.3, t: 0, col: ch.col });
      G.recentShots.push(G.time);
    }
    // tension: dock almost full while blocks wait. Surviving it is a "close call" worth celebrating
    if (!G.over) {
      const used = G.dock.slice(0, G.slotCount).filter((d) => d && !d.done).length;
      const inDanger = G.slotCount - used <= 1 && waiting.length >= 2;
      G.danger += ((inDanger ? 1 : 0) - G.danger) * Math.min(1, dt * 4);
      if (inDanger) {
        G.dangerT += dt; G.dangerTotal = (G.dangerTotal || 0) + dt; G.heartT -= dt;
        if (G.heartT <= 0) { G.heartT = G.overT > 0 ? 0.45 : 0.85; Audio.sfx('heart'); buzz(15); }
      } else if (G.dangerT > 0) {
        if (G.dangerT > 2 && G.slotCount - used >= 2) {
          G.closeCalls++; save.coins += 5;
          G.floats.push({ x: LY.land ? LY.panelX + (W - LY.panelX) / 2 : W / 2, y: LY.dockY - LY.ss, text: t('closeCall') + ' +5', life: 1.4, col: 3 });
          Audio.sfx('done'); updateHud();
        }
        G.dangerT = 0;
      }
      Audio.tension = G.danger;
    }
    // projectiles
    for (let i = G.proj.length - 1; i >= 0; i--) {
      const p = G.proj[i];
      p.t += dt * 5.2;
      if (p.t >= 1) { G.proj.splice(i, 1); hitVoxel(p.target, cam); }
    }
    while (G.recentShots.length && G.time - G.recentShots[0] > 0.35) G.recentShots.shift();
    // particles
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const q = G.parts[i];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1400 * dt * (q.g || 1); q.rot += q.vr * dt;
      if (q.life <= 0) G.parts.splice(i, 1);
    }
    for (let i = G.floats.length - 1; i >= 0; i--) { const f = G.floats[i]; f.life -= dt; f.y -= 40 * dt; if (f.life <= 0) G.floats.splice(i, 1); }

    // tutorial
    if (G.tut) {
      G.tutT += dt;
      if (G.tut === 2 && (G.tutT > 3.5 || waiting.length)) { G.tut = 3; G.tutT = 0; G.dragDist = 0; }
      if (G.tut === 3 && G.dragDist > 120) { G.tut = 0; save.tut = true; persist(); }
    }

    // win
    if (!G.over && vs.alive_n === 0 && !G.proj.length) { G.over = true; G.won = true; G.winT = 0.9; }
    if (G.winT > 0) { G.winT -= dt; if (G.winT <= 0) showWin(); }
    if (G.over) return;

    // stuck handling: nothing can fire right now
    if (waiting.length && !anyCanFire && !G.proj.length && !G.dock.some((d) => d && (d.anim < 1 || d.done))) {
      G.stuckT += dt;
      if (!G.stuckCache) G.stuckCache = { view: findView([...new Set(waiting)]) };
      const v = G.stuckCache.view;
      const full = G.dock.slice(0, G.slotCount).every((d) => d);
      // early levels (and players who keep failing) get full camera help; later the player must spin
      const assist = G.level <= 4 || G.assist;
      if (v) {
        if (G.autoYaw === null && !drag.on && ((!full && G.stuckT > 0.9 && G.beat !== 'boss') || (full && assist && G.stuckT > 0.4))) {
          G.autoYaw = v.yaw; G.autoPitch = v.pitch;
          G.hint = t('rotate'); G.hintT = 1.8;
        }
        // overload: a full dock where nothing fires gives a few seconds to spin and find a target
        if (full) {
          G.overT += dt;
          if (G.overT > OVERLOAD) { G.over = true; G.failed = true; setTimeout(showFail, 300); }
        } else G.overT = 0;
      } else if (full && G.stuckT > 0.5) {
        G.over = true; G.failed = true;
        setTimeout(showFail, 450);
      }
    } else {
      G.stuckT = 0; G.stuckCache = null; G.overT = 0;
      if (waiting.length && G.beat !== 'boss') {
        G.waitT = (G.waitT || 0) + dt;
        if (G.waitT > 1.6 && G.idle > 1.6 && G.autoYaw === null && !drag.on) {
          const v = findView([...new Set(waiting)]);
          if (v) { G.autoYaw = v.yaw; G.autoPitch = v.pitch; }
          G.waitT = 0;
        }
      } else G.waitT = 0;
    }
    G.hintT = Math.max(0, G.hintT - dt);
  }

  // three docked blocks of one color merge into a single power block and free two slots
  function tryMerge(s) {
    const ch = G.dock[s];
    const same = [];
    if (ch.comet) return;
    G.dock.forEach((d, i) => { if (d && d !== ch && !d.comet && d.col === ch.col && !d.done && d.anim >= 1 && d.count > 0) same.push(i); });
    if (same.length < 2) return;
    for (const i of same) {
      const d = G.dock[i];
      ch.count += d.count; G.dock[i] = null;
      const h = G.dockHistory.indexOf(d); if (h >= 0) G.dockHistory.splice(h, 1);
      const [x, y] = slotPos(i);
      for (let j = 0; j < 8; j++) { const a = j * 0.8; G.parts.push({ x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200 - 150, life: 0.5, max: 0.5, s: 5, col: ch.col, rot: 0, vr: 0, g: 0.3 }); }
    }
    ch.power = true; ch.kick = 1;
    if (!save.seen.includes('merge')) { save.seen.push('merge'); toast(t('tip_merge')); }
    save.coins += 3; G.merges = (G.merges || 0) + 1;
    const [x, y] = slotPos(s);
    G.floats.push({ x, y: y - LY.ss * 0.8, text: t('merge') + ' +3', life: 1.1, col: ch.col });
    G.stuckCache = null;
    Audio.sfx('boost'); buzz(25); updateHud();
  }

  function project(i, cam) {
    const vs = G.vs, x = vs.X[i] - vs.cx, y = vs.Y[i] - vs.cy, z = vs.Z[i] - vs.cz;
    const k = LY.k * (G.zoom || 1);
    return [LY.ox + (x * cam.ax[0] + y * cam.ay[0] + z * cam.az[0]) * k, LY.oy - (x * cam.ax[1] + y * cam.ay[1] + z * cam.az[1]) * k];
  }

  function hitVoxel(i, cam) {
    const vs = G.vs;
    if (!vs.alive[i]) return;
    const [sx, sy] = project(i, cam);
    vs.alive[i] = 0; vs.pending[i] = 0; vs.alive_n--; G.popped++;
    vs.grid[vs.X[i] + vs.nx * (vs.Y[i] + vs.ny * vs.Z[i])] = 0;
    G.viewVer++; G.stuckCache = null;
    const mult = feverMult();
    const pts = 10 * mult;
    G.levelScore += pts;
    const col = vs.C[i];
    if (G.parts.length < 420) {
      const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 220;
      G.parts.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: -260 - Math.random() * 260, life: 0.75, max: 0.75, s: LY.k * 0.9, col, rot: 0, vr: (Math.random() - 0.5) * 14, cube: true });
      for (let j = 0; j < 2; j++) { const b = Math.random() * 7; G.parts.push({ x: sx, y: sy, vx: Math.cos(b) * 260, vy: Math.sin(b) * 260 - 100, life: 0.35, max: 0.35, s: 4, col, rot: 0, vr: 0, g: 0.2 }); }
    }
    Audio.sfx('pop', G.recentShots.length);
    if (vs.alive_n === 0) {
      for (let j = 0; j < 60; j++) { const a = Math.random() * 7, sp = 200 + Math.random() * 500; G.parts.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 300, life: 1.3, max: 1.3, s: 4 + Math.random() * 6, col: Math.floor(Math.random() * 9), rot: 0, vr: 6, cube: true }); }
      G.shake = 0.35; Audio.sfx('win');
    }
    if (Math.random() < 0.25) buzz(5);
    updateProgress();
  }
  const timeStars = () => (G.levelTime <= G.par3 ? 3 : G.levelTime <= G.par2 ? 2 : 1);
  const starHtml = (n) => [0, 1, 2].map((i) => (i < n ? '<b>★</b>' : '<b class="off">★</b>')).join('');
  let OVERLOAD = 6;
  const feverMult = () => { const n = G.recentShots.length; return n >= 15 ? 3 : n >= 10 ? 2 : 1; };

  // ---------------------------------------------------------------- render
  function render() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H);
    const hue = (G.P ? G.P.chap.hue : 255) - 20 + (G.P && G.P.season ? G.P.season * 37 : 0);
    g.addColorStop(0, 'hsl(' + hue + ',50%,' + (G.beat === 'boss' ? 17 : 23) + '%)'); g.addColorStop(1, 'hsl(' + (hue + 25) + ',48%,10%)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // soft glow behind the sculpture
    const rg = c.createRadialGradient(LY.ox, LY.oy, 10, LY.ox, LY.oy, Math.min(LY.mw, LY.mh) * 0.6);
    rg.addColorStop(0, 'rgba(160,120,255,.28)'); rg.addColorStop(1, 'rgba(160,120,255,0)');
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    if (LY.land) { c.fillStyle = 'rgba(10,5,35,.35)'; c.fillRect(LY.panelX, 0, W - LY.panelX, H); }
    else { c.fillStyle = 'rgba(10,5,35,.35)'; rrect(c, 6, LY.dockY - LY.ss * 0.75, W - 12, H - (LY.dockY - LY.ss * 0.75) + 30, 28); c.fill(); }

    const cam = camera(G.yaw, G.pitch);
    const sh = G.shake > 0 ? Math.sin(G.time * 80) * G.shake * 18 : 0;
    // floor shadow
    c.fillStyle = 'rgba(0,0,0,.22)';
    c.beginPath(); c.ellipse(LY.ox, LY.oy + G.vs.ny * LY.k * 0.5 * Math.cos(G.pitch) + 6, LY.k * Math.max(G.vs.nx, G.vs.nz) * 0.55, LY.k * Math.max(G.vs.nx, G.vs.nz) * 0.16, 0, 0, 7); c.fill();
    G.zoom = (G.zoom || 1) + ((G.finale ? 1.12 : 1) - (G.zoom || 1)) * 0.06;
    drawVoxels(c, G.vs, cam, LY.ox, LY.oy, LY.k * G.zoom, { time: G.time });

    // projectiles
    for (const p of G.proj) {
      const [tx, ty] = project(p.target, cam);
      const e = ease(p.t), x = p.sx + (tx - p.sx) * e, y = p.sy + (ty - p.sy) * e - Math.sin(p.t * Math.PI) * 40;
      c.fillStyle = shadeStr(p.col, 1.1, 0.3);
      c.beginPath(); c.arc(x, y, Math.max(4, LY.k * 0.35), 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, Math.max(2, LY.k * 0.16), 0, 7); c.fill();
    }
    // particles
    for (const q of G.parts) {
      c.globalAlpha = clamp(q.life / q.max, 0, 1);
      c.fillStyle = q.cube ? shadeStr(q.col, 1) : shadeStr(q.col, 1.2, 0.5);
      if (q.cube) { c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); c.restore(); }
      else { c.beginPath(); c.arc(q.x, q.y, q.s, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;

    // dock
    for (let s = 0; s < G.slotCount; s++) {
      const [x, y] = slotPos(s), ss = LY.ss;
      c.fillStyle = 'rgba(20,10,60,.75)'; rrect(c, x - ss / 2, y - ss / 2, ss, ss, ss * 0.22); c.fill();
      const dg = G.danger * (0.5 + 0.5 * Math.sin(G.time * 9));
      c.strokeStyle = dg > 0.05 ? 'rgba(255,70,90,' + (0.3 + dg * 0.7).toFixed(2) + ')' : s >= 5 ? 'rgba(255,207,58,.6)' : 'rgba(255,255,255,.14)';
      c.lineWidth = 2 + dg * 3; c.stroke();
    }
    for (let s = 0; s < G.dock.length; s++) {
      const ch = G.dock[s];
      if (!ch) continue;
      const [x, y] = slotPos(s);
      let bx = x, by = y, sc = LY.ss * 0.92, a = 1, wob = 0;
      if (ch.anim < 1) { const e = ease(ch.anim); bx = ch.fx + (x - ch.fx) * e; by = ch.fy + (y - ch.fy) * e - Math.sin(ch.anim * Math.PI) * 50; wob = (1 - e) * 0.6; }
      if (ch.done) { sc *= 1 + (ch.out || 0) * 0.5; a = 1 - (ch.out || 0); }
      by -= ch.kick * 5;
      if (ch.waiting && !ch.done) wob = Math.sin(G.time * 18) * 0.06;
      drawBlock(c, bx, by, sc, ch.col, Math.max(0, ch.count), a, false, wob, ch.comet);
    }
    // tray
    const rows = 3;
    for (let ci = 0; ci < G.cols.length; ci++) {
      const col = G.cols[ci];
      for (let r = Math.min(rows, col.length) - 1; r >= 0; r--) {
        const ch = col[r];
        const [x, y0] = trayPos(ci, r);
        const y = y0 + G.colShift[ci] * LY.rowH;
        const s = LY.cs * (r === 0 ? 1 : 0.9);
        drawBlock(c, x, y, s, ch.col, ch.count, r === 0 ? 1 : 0.5, ch.hidden && r > 0, 0, ch.comet);
        if (ch.lock && G.popped < ch.lock) drawLock(c, x, y, s, ch.lock - G.popped);
        if (r === rows - 1 && col.length > rows) {
          c.fillStyle = '#ff4d6d'; rrect(c, x + s * 0.18, y - s * 0.62, s * 0.5, 18, 9); c.fill();
          c.fillStyle = '#fff'; c.font = '900 12px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('+' + (col.length - rows), x + s * 0.43, y - s * 0.62 + 9);
        }
      }
    }
    for (const f of G.floats) {
      c.globalAlpha = clamp(f.life * 2, 0, 1);
      c.font = '900 20px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#2a0d55'; c.strokeText(f.text, f.x, f.y); c.fillStyle = shadeStr(f.col, 1.1, 0.35); c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
    if (G.overT > 0 && !G.over) {
      const left = Math.max(0, OVERLOAD - G.overT), x = LY.land ? LY.panelX + (W - LY.panelX) / 2 : W / 2, y = LY.dockY - LY.ss * 0.95;
      const bw = Math.min(260, (LY.land ? W - LY.panelX : W) * 0.6);
      c.fillStyle = 'rgba(20,0,20,.7)'; rrect(c, x - bw / 2 - 6, y - 26, bw + 12, 40, 14); c.fill();
      c.fillStyle = '#ff4d6d'; rrect(c, x - bw / 2, y + 4, bw * left / OVERLOAD, 6, 3); c.fill();
      c.font = '900 17px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
      c.fillText(t('overload') + ' (' + Math.ceil(left) + ')', x, y - 9);
    }
    // fever
    const m = feverMult();
    if (m > 1 && !G.over && !(G.overT > 0)) {
      const [x, y] = [LY.land ? LY.panelX + (W - LY.panelX) / 2 : W / 2, LY.dockY - LY.ss * 0.95];
      c.save(); c.translate(x, y); c.scale(1 + Math.sin(G.time * 12) * 0.06, 1 + Math.sin(G.time * 12) * 0.06);
      c.font = '900 22px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#6a1b9a'; c.strokeText(t('fever') + ' x' + m, 0, 0);
      c.fillStyle = m === 3 ? '#ff7ad9' : '#ffd84a'; c.fillText(t('fever') + ' x' + m, 0, 0);
      c.restore();
    }
    if (G.banner > 0) {
      const a = clamp(G.banner * 2, 0, 1), sc = 1 + Math.max(0, G.banner - 1.4) * 0.6;
      c.save(); c.globalAlpha = a; c.translate(LY.land ? LY.mw / 2 : W / 2, LY.my + 44); c.scale(sc, sc);
      c.font = '900 34px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tx = G.beat === 'boss' ? t('boss') : G.beat === 'bonus' ? t('bonusLvl') : t('level') + ' ' + G.level;
      c.lineWidth = 8; c.strokeStyle = G.hard ? '#7a0b2a' : '#3a1a8f'; c.strokeText(tx, 0, 0);
      c.fillStyle = G.hard ? '#ff6f8f' : '#fff'; c.fillText(tx, 0, 0);
      const bw = (LY.land ? LY.mw : W) - 24;
      const tw = c.measureText(tx).width;
      if (tw > bw) { c.restore(); c.save(); c.globalAlpha = a; c.translate(LY.land ? LY.mw / 2 : W / 2, LY.my + 44); c.scale(sc * bw / tw, sc * bw / tw); c.font = '900 34px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = G.hard ? '#7a0b2a' : '#3a1a8f'; c.strokeText(tx, 0, 0); c.fillStyle = G.hard ? '#ff6f8f' : '#fff'; c.fillText(tx, 0, 0); }
      c.font = '800 17px Trebuchet MS, sans-serif'; c.lineWidth = 5; c.fillStyle = '#ffe9a8';
      const lines = [MODELS[G.modelIdx].name[lang] || MODELS[G.modelIdx].name.en]; if (G.beat === 'boss') lines.push(t('bossSub')); else if (G.beat === 'bonus') lines.push(t('bonusSub'));
      lines.forEach((ln, k) => { c.strokeText(ln, 0, 34 + k * 22); c.fillText(ln, 0, 34 + k * 22); });
      c.restore();
    }
    // hints and tutorial
    let msg = '';
    if (G.tut === 1) msg = t('tut1'); else if (G.tut === 2) msg = t('tut2'); else if (G.tut === 3) msg = t('tut3');
    else if (G.hintT > 0) msg = G.hint;
    if (msg) {
      const y = LY.my + 24;
      const x = LY.land ? LY.mw / 2 : W / 2;
      c.font = '800 17px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(msg).width + 28;
      c.fillStyle = 'rgba(10,5,35,.78)'; rrect(c, x - w / 2, y - 18, w, 36, 18); c.fill();
      c.fillStyle = '#fff'; c.fillText(msg, x, y);
    }
    if (G.tut === 1) {
      // point at a column whose front color is visible right now
      let ci = 0;
      for (let i = 0; i < G.cols.length; i++) if (G.cols[i][0] && colorVisibleAt(G.cols[i][0].col, cam)) { ci = i; break; }
      const [x, y] = trayPos(ci, 0);
      drawHand(c, x + 8, y + 10 + Math.sin(G.time * 6) * 8);
    } else if (G.tut === 3) {
      const x = LY.ox + Math.sin(G.time * 2.5) * 70, y = LY.oy + LY.mh * 0.25;
      drawHand(c, x, y);
    }
  }
  function drawLock(c, x, y, s, n) {
    c.save();
    c.fillStyle = 'rgba(30,20,70,.55)'; rrect(c, x - s / 2, y - s / 2, s, s, s * 0.22); c.fill();
    c.strokeStyle = '#ffd84a'; c.lineWidth = s * 0.07;
    c.beginPath(); c.arc(x, y - s * 0.12, s * 0.15, Math.PI, 0); c.stroke();
    c.fillStyle = '#ffd84a'; rrect(c, x - s * 0.24, y - s * 0.12, s * 0.48, s * 0.36, s * 0.06); c.fill();
    c.fillStyle = '#4a2a00'; c.font = '900 ' + (s * 0.24 | 0) + 'px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(n, x, y + s * 0.07);
    c.restore();
  }
  function drawHand(c, x, y) {
    c.save(); c.translate(x, y); c.rotate(-0.3);
    c.fillStyle = '#fff'; c.strokeStyle = '#2a1460'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, 26); c.lineTo(-14, 22); c.quadraticCurveTo(-22, 26, -12, 40); c.lineTo(-4, 54); c.lineTo(22, 54); c.lineTo(28, 30);
    c.quadraticCurveTo(28, 20, 18, 22); c.quadraticCurveTo(14, 14, 7, 18); c.lineTo(10, 0); c.quadraticCurveTo(6, -10, 0, 0); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  // ---------------------------------------------------------------- UI
  function updateHud() {
    $('lvl').textContent = (W < 420 ? t('lv') : t('level')) + ' ' + G.level;
    $('coins').textContent = save.coins;
    for (const [id, k] of [['bUndo', 'undo'], ['bShuffle', 'shuffle'], ['bSlot', 'slot']]) {
      const b = $(id), n = b.querySelector('.n'), have = save.boosters[k];
      n.textContent = have > 0 ? have : '60'; n.classList.toggle('buy', have <= 0);
      b.querySelector('small').textContent = t(k);
    }
    updateProgress();
  }
  function updateProgress() { if (G.vs) $('prog').style.width = (100 * (1 - G.vs.alive_n / G.total)).toFixed(1) + '%'; }
  let toastTimer = null;
  function toast(s) {
    const el = $('toast'); el.textContent = s; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }
  function hideAll() { document.querySelectorAll('.overlay').forEach((o) => o.classList.remove('show')); }
  function anyOverlay() { return [...document.querySelectorAll('.overlay')].some((o) => o.classList.contains('show')); }
  function applyTexts() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    updateHud();
  }

  function showWin() {
    $('toast').classList.remove('show');
    Audio.sfx('win'); buzz(40);
    const stars = clamp(timeStars() - G.continued, 1, 3);
    if (!G.failedOnce && !G.continued) save.streak++; else save.streak = 0;
    save.bestStreak = Math.max(save.bestStreak, save.streak);
    const streakBonus = Math.min(save.streak, 5) * 3;
    const coins = Math.round((20 + stars * 5 + Math.floor(G.level / 5) * 5) * G.P.coinMult) + streakBonus;
    save.lvlFail = { level: 0, n: 0 };
    save.coins += coins; save.stars += stars; save.score += G.levelScore;
    const def = MODELS[G.modelIdx];
    const isNew = G.cycle === 0 && !save.collection.includes(def.id);
    if (isNew) save.collection.push(def.id);
    let chapterBonus = false;
    if (G.beat === 'boss') { chapterBonus = true; save.coins += 50; for (const k in save.boosters) save.boosters[k]++; }
    save.level = G.level + 1;
    persist();
    SDK.sendScore(save.score).catch(() => {});
    $('winNew').style.display = isNew ? 'inline-block' : 'none';
    $('winNew').textContent = chapterBonus ? t('chapterDone') : t('newIn');
    if (chapterBonus) $('winNew').style.display = 'inline-block';
    $('winTitle').textContent = def.name[lang] || def.name.en;
    renderThumb($('winThumb'), G.modelIdx, G.cycle, false);
    $('winStars').innerHTML = [0, 1, 2].map((i) => (i < stars ? '★' : '<span class="off">★</span>')).join('');
    $('winText').textContent = '+' + coins + ' ' + t('earned') + ' · ' + t('score') + ' +' + G.levelScore.toLocaleString() + (save.streak > 1 ? ' · ' + t('streak') + ' x' + save.streak : '') + (chapterBonus ? ' · ' + t('bonus') : '');
    $('btnDouble').textContent = t('gallery') + ' (' + save.collection.length + '/' + MODELS.length + ')';
    // chapter progress and a teaser of the next sculpture keep players curious
    const inCh = ((G.level - 1) % 5) + 1, ch = Math.floor((G.level - 1) / 5) + 1;
    $('chap').innerHTML = t('chapter') + ' ' + ch + ' · ' + (G.P.chap.name[lang] || G.P.chap.name.en) + ' ' + [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= inCh ? 'on' : '') + (i === 5 ? ' gift' : '') + '"></i>').join('');
    const np = levelParams(G.level + 1);
    renderThumb($('nextThumb'), np.idx, np.cycle, !(np.cycle > 0 || save.collection.includes(MODELS[np.idx].id)));
    $('nextLbl').textContent = t('nextUp');
    G.countdown = 6;
    $('btnNext').textContent = t('next');
    $('ovWin').classList.add('show');
    updateHud();
    if (save.collection.length === MODELS.length && !save.allDoneShown) {
      save.allDoneShown = true; persist();
      setTimeout(() => info(t('allDoneT'), t('allDone')), 600);
    }
  }
  function showFail() {
    if (save.lvlFail.level === G.level) save.lvlFail.n++; else save.lvlFail = { level: G.level, n: 1 };
    save.streak = 0; G.failedOnce = true; persist();
    Audio.sfx('fail'); buzz([30, 40, 30]);
    const b = $('btnContinue');
    if (G.freeContinue) { b.textContent = t('cont') + ' (' + t('contFree') + ')'; b.disabled = false; }
    else { b.textContent = t('cont') + ' (80)'; b.disabled = save.coins < 80; }
    $('ovFail').classList.add('show');
  }
  function doContinue() {
    if (!G.freeContinue) { if (save.coins < 80) return; save.coins -= 80; }
    G.freeContinue = false; G.continued++;
    if (G.slotCount < 7) G.slotCount++;
    else {
      // already at max slots: send the two fullest docked blocks back to the tray
      const docked = G.dock.map((d, i) => [d, i]).filter((p) => p[0]).sort((a, b) => b[0].count - a[0].count).slice(0, 2);
      for (const [ch, i] of docked) { G.dock[i] = null; G.cols[ch.home].unshift({ id: ch.id, col: ch.col, count: ch.count, home: ch.home, hidden: false, comet: ch.comet }); }
    }
    G.over = false; G.failed = false; G.stuckT = 0; G.stuckCache = null;
    hideAll(); layout(); updateHud(); persist();
  }
  function info(title, text) { $('infoTitle').textContent = title; $('infoText').textContent = text; $('ovInfo').classList.add('show'); }
  function openGallery() {
    const gal = $('gal'); gal.innerHTML = '';
    MODELS.forEach((m, i) => {
      const have = save.collection.includes(m.id);
      const d = document.createElement('div');
      const cvs = document.createElement('canvas'); cvs.width = 140; cvs.height = 140;
      d.appendChild(cvs);
      const label = document.createElement('span'); label.textContent = have ? (m.name[lang] || m.name.en) : t('locked');
      d.appendChild(label);
      gal.appendChild(d);
      renderThumb(cvs, i, 0, !have);
    });
    $('galCount').textContent = save.collection.length + '/' + MODELS.length + ' ' + t('collected');
    $('ovGallery').classList.add('show');
  }
  function setPause(on) {
    menuPaused = on;
    $('ovPause').classList.toggle('show', on);
    if (on) syncToggles();
  }
  function syncToggles() {
    $('tMusic').querySelector('.sw').classList.toggle('on', save.settings.music);
    $('tSfx').querySelector('.sw').classList.toggle('on', save.settings.sfx);
    $('tHaptic').querySelector('.sw').classList.toggle('on', save.settings.haptic);
  }
  function nextLevel() { hideAll(); menuPaused = false; startLevel(save.level); }

  // ---------------------------------------------------------------- input
  const drag = { on: false, x: 0, y: 0, sx: 0, sy: 0, id: null, area: '', moved: 0 };
  function hitColumn(x, y) {
    if (y < LY.trayTop - LY.cs * 0.2 || y > LY.trayTop + LY.trayH + 10) return -1;
    const c = Math.floor((x - LY.trayX) / LY.colW);
    return c >= 0 && c < G.cols.length ? c : -1;
  }
  cv.addEventListener('pointerdown', (e) => {
    Audio.init();
    if (drag.on) return;
    drag.on = true; drag.id = e.pointerId; drag.x = drag.sx = e.clientX; drag.y = drag.sy = e.clientY; drag.moved = 0;
    drag.area = hitColumn(e.clientX, e.clientY) >= 0 ? 'tray' : 'model';
    G.autoYaw = null; G.autoPitch = null; G.yawV = 0; G.idle = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.area === 'model' || drag.moved > 24) {
      if (menuPaused || sysPaused) return;
      G.yaw += dx * 0.011; G.pitch = clamp(G.pitch + dy * 0.008, -0.45, 1.25);
      G.yawV = dx * 0.011 / 0.016 * 0.6;
      G.dragDist += Math.abs(dx) + Math.abs(dy);
    }
  });
  const endDrag = (e) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    if (drag.moved < 14) {
      const c = hitColumn(e.clientX, e.clientY);
      if (c >= 0) tapColumn(c);
    }
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', (e) => { if (e.pointerId === drag.id) drag.on = false; });
  cv.addEventListener('wheel', (e) => { G.yaw += e.deltaY * 0.003; e.preventDefault(); }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { // close dialogs; never preventDefault on Esc
      if ($('ovGallery').classList.contains('show')) $('ovGallery').classList.remove('show');
      else if ($('ovInfo').classList.contains('show')) $('ovInfo').classList.remove('show');
      else if (menuPaused) setPause(false);
      return;
    }
    if (anyOverlay()) { if (e.key === 'Enter' && $('ovWin').classList.contains('show')) nextLevel(); return; }
    Audio.init();
    if (e.key === 'ArrowLeft') { G.yaw -= 0.26; G.autoYaw = null; }
    else if (e.key === 'ArrowRight') { G.yaw += 0.26; G.autoYaw = null; }
    else if (e.key === 'ArrowUp') G.pitch = clamp(G.pitch + 0.2, -0.45, 1.25);
    else if (e.key === 'ArrowDown') G.pitch = clamp(G.pitch - 0.2, -0.45, 1.25);
    else if (/^[1-7]$/.test(e.key)) tapColumn(+e.key - 1);
    else if (e.key === 'z' || e.key === 'u') useBooster('undo');
    else if (e.key === 's') useBooster('shuffle');
    else if (e.key === 'p') setPause(true);
    else return;
    if (G.tut === 3 && e.key.startsWith('Arrow')) G.dragDist += 60;
  });

  $('bUndo').onclick = () => useBooster('undo');
  $('bShuffle').onclick = () => useBooster('shuffle');
  $('bSlot').onclick = () => useBooster('slot');
  $('btnPause').onclick = () => { Audio.init(); setPause(true); };
  $('btnResume').onclick = () => setPause(false);
  $('btnRestart').onclick = () => { setPause(false); startLevel(G.level); };
  $('btnGallery').onclick = openGallery;
  $('btnGalClose').onclick = () => $('ovGallery').classList.remove('show');
  $('btnInfo').onclick = () => $('ovInfo').classList.remove('show');
  $('btnNext').onclick = nextLevel;
  $('btnDouble').onclick = () => { G.countdown = -1; $('btnNext').textContent = t('next'); openGallery(); };
  $('btnRetry').onclick = () => startLevel(G.level);
  $('btnContinue').onclick = doContinue;
  const toggle = (id, key) => { $(id).onclick = () => { save.settings[key] = !save.settings[key]; syncToggles(); Audio.apply(); persist(); }; };
  toggle('tMusic', 'music'); toggle('tSfx', 'sfx'); toggle('tHaptic', 'haptic');
  window.addEventListener('resize', () => { layout(); updateHud(); });

  // ---------------------------------------------------------------- main loop
  let last = 0, rafId = 0;
  function frame(ts) {
    rafId = 0;
    if (sysPaused) return;
    const raw = (ts - last) / 1000;
    const dt = Math.min(0.05, raw || 0.016);
    last = ts;
    // adaptive resolution
    if (raw > 0.028 && raw < 0.2) slowFrames++; else if (raw < 0.019) fastFrames++;
    if (slowFrames > 45 && qualityScale > 0.55) { qualityScale *= 0.85; slowFrames = 0; fastFrames = 0; layout(); }
    if (fastFrames > 600) { fastFrames = 0; slowFrames = Math.max(0, slowFrames - 10); }
    if (!menuPaused && !$('ovWin').classList.contains('show') && !$('ovFail').classList.contains('show')) step(dt);
    else if ($('ovWin').classList.contains('show') && G.countdown > 0 && !$('ovGallery').classList.contains('show')) {
      G.countdown -= dt;
      $('btnNext').textContent = t('next') + ' (' + Math.ceil(G.countdown) + ')';
      if (G.countdown <= 0) nextLevel();
    }
    render();
    rafId = requestAnimationFrame(frame);
  }
  const startLoop = () => { if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(frame); } };

  window.addEventListener('error', () => SDK.logError());

  // ---------------------------------------------------------------- boot
  async function boot() {
    const bar = $('loadBar');
    // show the loading screen, then tell YouTube the first frame is up
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    SDK.firstFrameReady();
    bar.style.width = '35%';
    try { const l = await SDK.getLanguage(); if (l && l.toLowerCase().startsWith('vi')) lang = 'vi'; } catch (e) { /* default English */ }
    $('loadText').textContent = lang === 'vi' ? 'Đang tải…' : 'Loading…';
    try { save = parseSave(await SDK.loadData()); } catch (e) { save = DEFAULT_SAVE(); }
    canSave = true;
    bar.style.width = '80%';
    Audio.ytOn = SDK.isAudioEnabled();
    SDK.onAudioEnabledChange((on) => { Audio.ytOn = on; Audio.apply(); });
    SDK.onPause(() => { sysPaused = true; Audio.suspend(); persist(); if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } });
    SDK.onResume(() => { sysPaused = false; Audio.resume(); startLoop(); });
    applyTexts();
    startLevel(save.level);
    let gift = false;
    if (save.day !== today()) { save.day = today(); if (save.plays > 1) { for (const k in save.boosters) save.boosters[k]++; gift = true; } persist(); }
    bar.style.width = '100%';
    startLoop();
    await new Promise((r) => setTimeout(r, 150));
    $('loading').remove();
    SDK.gameReady();
    updateHud();
    if (gift) setTimeout(() => toast(t('daily')), 500);
  }

  // hooks used by automated play-testing
  window.__cc = {
    G, get save() { return save; }, drawVoxels, makeVoxelSet, drawBlock, tapColumn, useBooster, startLevel, camera, findTarget, colorVisibleAt,
    setView(y, p) { G.yaw = y; G.pitch = p; }, layout: () => LY, nextLevel, doContinue, step, render, hideAll, closeCards() { menuPaused = false; hideAll(); }, levelParams, findView,
  };
  boot();
})();
