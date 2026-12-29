import { STAGE_MAX_TARGETS, expToNextLevel } from '../config/balance.js';
import { catalog } from '../config/catalog.js';
import { Minimap } from './Minimap.js';

const formatTime = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

export class HUD {
  constructor(root, { text, isMobile, onUseItem, onTogglePause, onToggleMute, onMobileInput }) {
    this.root = root;
    this.text = text;
    this.isMobile = isMobile;
    this.onUseItem = onUseItem;
    this.onTogglePause = onTogglePause;
    this.onToggleMute = onToggleMute;
    this.onMobileInput = onMobileInput;

    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="zone-vignette" aria-hidden="true"></div>
      <div class="hud-top-left glass">
        <canvas width="160" height="160" aria-label="Arena Minimap"></canvas>
      </div>
      <div class="hud-top-center glass">
        <div class="hud-timer">10:00</div>
        <div class="hud-alive"><span data-role="alive-label">${text.alive}</span>: <strong data-role="alive-count">30/30</strong></div>
        <div class="hud-zone-warning" hidden>${text.outsideZone}</div>
        <div class="hud-shield-badge" hidden>${text.spawnShield}</div>
      </div>
      <div class="hud-top-right glass">
        <div class="hud-lb-header">
          <span data-role="lb-title">${text.leaderboard}</span>
          <div class="hud-lb-actions">
            <button type="button" class="icon-btn" data-action="mute" title="${text.muteAudio}">🔊</button>
            <button type="button" class="icon-btn" data-action="pause" title="${text.pause}">⏸</button>
          </div>
        </div>
        <ol class="hud-lb-list"></ol>
      </div>
      <div class="hud-bottom-center">
        <div class="hud-hint">${text.clickLockHint}</div>
        <div class="hud-bars glass">
          <div class="bar-row">
            <span class="bar-label">HP</span>
            <div class="bar-track"><div class="bar-fill hp-fill"></div></div>
            <span class="bar-value" data-role="hp-text">100 / 100</span>
          </div>
          <div class="bar-row">
            <span class="bar-label" data-role="lv-label">Lv 1</span>
            <div class="bar-track"><div class="bar-fill exp-fill"></div></div>
            <span class="bar-value" data-role="stage-text">Small • 0/1</span>
          </div>
          <div class="hud-boosts"></div>
        </div>
        <div class="hud-hotbar glass"></div>
      </div>
      <div class="hud-pause modal-backdrop" hidden>
        <div class="modal-card glass">
          <h2 data-role="pause-title">${text.pauseTitle}</h2>
          <div class="modal-actions">
            <button type="button" class="primary" data-action="resume">${text.resume}</button>
            <button type="button" data-action="settings">${text.settingsTitle}</button>
            <button type="button" data-action="quit">${text.returnLobby}</button>
          </div>
        </div>
      </div>
      <div class="mobile-controls" ${isMobile ? '' : 'hidden'}>
        <div class="mobile-stick" data-role="stick">
          <div class="mobile-stick-knob"></div>
        </div>
        <div class="mobile-look-pad" data-role="look-pad"></div>
        <button type="button" class="mobile-boost-btn" data-role="mobile-boost">BOOST</button>
      </div>
    `;
    this.root.appendChild(this.el);

    this.vignette = this.el.querySelector('.zone-vignette');
    this.minimap = new Minimap(this.el.querySelector('canvas'));
    this.timerEl = this.el.querySelector('.hud-timer');
    this.aliveCountEl = this.el.querySelector('[data-role="alive-count"]');
    this.zoneWarningEl = this.el.querySelector('.hud-zone-warning');
    this.shieldBadgeEl = this.el.querySelector('.hud-shield-badge');
    this.lbListEl = this.el.querySelector('.hud-lb-list');
    this.hpFillEl = this.el.querySelector('.hp-fill');
    this.hpTextEl = this.el.querySelector('[data-role="hp-text"]');
    this.expFillEl = this.el.querySelector('.exp-fill');
    this.lvLabelEl = this.el.querySelector('[data-role="lv-label"]');
    this.stageTextEl = this.el.querySelector('[data-role="stage-text"]');
    this.boostsEl = this.el.querySelector('.hud-boosts');
    this.hotbarEl = this.el.querySelector('.hud-hotbar');
    this.pauseModal = this.el.querySelector('.hud-pause');
    this.muteBtn = this.el.querySelector('[data-action="mute"]');

    this.buildHotbar();
    this.bindEvents();
    if (isMobile) this.bindMobileTouch();
  }

  buildHotbar() {
    this.hotbarEl.innerHTML = catalog.items
      .map((item) => {
        const meta = this.text.items[item.id];
        return `
          <button type="button" class="hotbar-slot" data-item-id="${item.id}" title="${meta.name}: ${meta.desc}">
            <span class="slot-key">${item.hotkey}</span>
            <span class="slot-name">${meta.name}</span>
            <span class="slot-count" data-count-for="${item.id}">0</span>
          </button>
        `;
      })
      .join('');
    this.hotbarEl.querySelectorAll('.hotbar-slot').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.onUseItem?.(btn.dataset.itemId);
      });
    });
  }

  bindEvents() {
    this.el.querySelector('[data-action="pause"]').addEventListener('click', () => this.onTogglePause?.());
    this.muteBtn.addEventListener('click', () => this.onToggleMute?.());
    this.el.querySelector('[data-action="resume"]').addEventListener('click', () => this.onTogglePause?.(false));
    this.el.querySelector('[data-action="settings"]').addEventListener('click', () => this.onOpenSettings?.());
    this.el.querySelector('[data-action="quit"]').addEventListener('click', () => this.onQuitToLobby?.());
  }

  bindMobileTouch() {
    const stick = this.el.querySelector('[data-role="stick"]');
    const knob = this.el.querySelector('.mobile-stick-knob');
    const lookPad = this.el.querySelector('[data-role="look-pad"]');
    const boostBtn = this.el.querySelector('[data-role="mobile-boost"]');

    let stickOrigin = null;
    stick.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      const rect = stick.getBoundingClientRect();
      stickOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this.updateStick(t.clientX - stickOrigin.x, t.clientY - stickOrigin.y, knob);
    }, { passive: true });
    stick.addEventListener('touchmove', (e) => {
      if (!stickOrigin) return;
      const t = e.changedTouches[0];
      this.updateStick(t.clientX - stickOrigin.x, t.clientY - stickOrigin.y, knob);
    }, { passive: true });
    stick.addEventListener('touchend', () => {
      stickOrigin = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.onMobileInput?.({ type: 'joystick', x: 0, y: 0 });
    }, { passive: true });

    let lastLook = null;
    lookPad.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      lastLook = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    lookPad.addEventListener('touchmove', (e) => {
      if (!lastLook) return;
      const t = e.changedTouches[0];
      this.onMobileInput?.({ type: 'look', dx: t.clientX - lastLook.x, dy: t.clientY - lastLook.y });
      lastLook = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    lookPad.addEventListener('touchend', () => {
      lastLook = null;
    }, { passive: true });

    boostBtn.addEventListener('touchstart', () => this.onMobileInput?.({ type: 'boost', active: true }), { passive: true });
    boostBtn.addEventListener('touchend', () => this.onMobileInput?.({ type: 'boost', active: false }), { passive: true });
  }

  updateStick(dx, dy, knob) {
    const maxR = 38;
    const dist = Math.hypot(dx, dy);
    const clamped = dist > maxR ? maxR / dist : 1;
    const nx = dx * clamped;
    const ny = dy * clamped;
    knob.style.transform = `translate(${nx}px, ${ny}px)`;
    this.onMobileInput?.({ type: 'joystick', x: nx / maxR, y: -ny / maxR });
  }

  setLanguage(text) {
    this.text = text;
    this.el.querySelector('[data-role="alive-label"]').textContent = text.alive;
    this.zoneWarningEl.textContent = text.outsideZone;
    this.shieldBadgeEl.textContent = text.spawnShield;
    this.el.querySelector('[data-role="lb-title"]').textContent = text.leaderboard;
    this.muteBtn.title = text.muteAudio;
    this.el.querySelector('[data-action="pause"]').title = text.pause;
    this.el.querySelector('.hud-hint').textContent = text.clickLockHint;
    this.el.querySelector('[data-role="pause-title"]').textContent = text.pauseTitle;
    this.el.querySelector('[data-action="resume"]').textContent = text.resume;
    this.el.querySelector('[data-action="settings"]').textContent = text.settingsTitle;
    this.el.querySelector('[data-action="quit"]').textContent = text.returnLobby;
    this.buildHotbar();
  }

  setVisible(visible) {
    this.el.hidden = !visible;
    if (!visible) this.setPaused(false);
  }

  setPaused(paused) {
    this.pauseModal.hidden = !paused;
  }

  setMuted(muted) {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  update({ remainingSeconds, totalParticipants, entityManager, arena, planktonManager, camera, session }) {
    const player = entityManager.player;
    this.timerEl.textContent = formatTime(remainingSeconds);
    const aliveCount = entityManager.getAliveCount();
    this.aliveCountEl.textContent = `${aliveCount}/${totalParticipants}`;

    const outsideZone = player.alive && !arena.isInsideSafeZone(player.position, player.radius * 0.5);
    this.zoneWarningEl.hidden = !outsideZone;
    this.vignette.classList.toggle('active', outsideZone);

    if (player.alive && player.spawnProtectionRemaining > 0) {
      this.shieldBadgeEl.hidden = false;
      this.shieldBadgeEl.textContent = `${this.text.spawnShield}: ${player.spawnProtectionRemaining.toFixed(1)}s`;
    } else {
      this.shieldBadgeEl.hidden = true;
    }

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    this.hpFillEl.style.width = `${hpPct}%`;
    this.hpTextEl.textContent = `${Math.ceil(player.hp)} / ${Math.round(player.maxHp)}`;

    const nextExp = expToNextLevel(player.level);
    const expPct = Math.max(0, Math.min(100, (player.exp / nextExp) * 100));
    this.expFillEl.style.width = `${expPct}%`;
    this.lvLabelEl.textContent = `Lv ${player.level}`;

    const maxTargets = (STAGE_MAX_TARGETS[player.stage] || 1) + (player.activeBoosts.extraStingsRemaining > 0 ? 1 : 0);
    const stageName = this.text.stages[player.stage] || player.stage;
    this.stageTextEl.textContent = `${stageName} • ${player.stingTargets.length}/${maxTargets}`;

    const boosts = [];
    if (player.activeBoosts.extraStingsRemaining > 0) {
      boosts.push(`<span class="boost-pill purple">${this.text.items.extra_stings.name} ${Math.ceil(player.activeBoosts.extraStingsRemaining)}s</span>`);
    }
    if (player.activeBoosts.speedRemaining > 0) {
      boosts.push(`<span class="boost-pill cyan">${this.text.items.speed.name} ${Math.ceil(player.activeBoosts.speedRemaining)}s</span>`);
    }
    if (player.activeBoosts.radarRemaining > 0) {
      boosts.push(`<span class="boost-pill gold">${this.text.items.radar.name} ${Math.ceil(player.activeBoosts.radarRemaining)}s</span>`);
    }
    if (player.activeBoosts.magnetRemaining > 0) {
      boosts.push(`<span class="boost-pill rose">${this.text.items.magnet.name} ${Math.ceil(player.activeBoosts.magnetRemaining)}s</span>`);
    }
    this.boostsEl.innerHTML = boosts.join('');

    catalog.items.forEach((item) => {
      const countEl = this.hotbarEl.querySelector(`[data-count-for="${item.id}"]`);
      const count = session.itemInventory[item.id] || 0;
      if (countEl) countEl.textContent = String(count);
      const slot = countEl?.closest('.hotbar-slot');
      if (slot) slot.classList.toggle('empty', count <= 0);
    });

    const top5 = entityManager.getLeaderboard(5);
    this.lbListEl.innerHTML = top5
      .map(
        (e) => `
          <li class="${e.isPlayer ? 'is-player' : ''} ${!e.alive ? 'is-dead' : ''}">
            <span class="lb-name">${e.name}</span>
            <span class="lb-meta">Lv ${e.level} · ${e.kills}K</span>
          </li>
        `,
      )
      .join('');

    this.minimap.render({
      arena,
      player,
      entities: entityManager.entities,
      planktonManager,
      camera,
    });
  }

  dispose() {
    this.el.remove();
  }
}
