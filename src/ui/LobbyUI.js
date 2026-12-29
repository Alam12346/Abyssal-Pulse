import { catalog } from '../config/catalog.js';
import { translations } from '../config/i18n.js';
import { loadSession, updateSession } from '../core/StorageManager.js';

export class LobbyUI {
  constructor(root, { onStartMatch, onSettingsChange, onCosmeticChange, onLanguageChange }) {
    this.root = root;
    this.onStartMatch = onStartMatch;
    this.onSettingsChange = onSettingsChange;
    this.onCosmeticChange = onCosmeticChange;
    this.onLanguageChange = onLanguageChange;

    this.session = loadSession();
    this.text = translations[this.session.settings.language] || translations.en;
    this.activeModal = null;
    this.shopTab = 'items';
    this.invTab = 'items';
    this.matchConfig = { durationMinutes: 10, customMinutes: 8, isCustom: false, botCount: 29 };

    this.el = document.createElement('div');
    this.el.className = 'lobby-shell';
    this.root.appendChild(this.el);

    this.modalEl = document.createElement('div');
    this.modalEl.className = 'modal-backdrop';
    this.modalEl.hidden = true;
    this.root.appendChild(this.modalEl);

    this.renderLobby();
  }

  refreshSession() {
    this.session = loadSession();
    this.text = translations[this.session.settings.language] || translations.en;
  }

  setVisible(visible) {
    this.el.hidden = !visible;
    if (!visible) this.closeModal();
    else {
      this.refreshSession();
      this.renderLobby();
    }
  }

  renderLobby() {
    const t = this.text;
    const lang = this.session.settings.language;
    const muted = this.session.settings.muted;
    this.el.innerHTML = `
      <div class="lobby-top-right">
        <button type="button" class="pill-btn" data-action="lang">${lang.toUpperCase()}</button>
        <button type="button" class="pill-btn" data-action="help" title="${t.helpTitle}">?</button>
        <button type="button" class="pill-btn" data-action="settings" title="${t.settingsTitle}">⚙</button>
        <button type="button" class="pill-btn" data-action="fullscreen" title="${t.fullscreen}">⛶</button>
        <button type="button" class="pill-btn" data-action="mute" title="${t.muteAudio}">${muted ? '🔇' : '🔊'}</button>
      </div>
      <section class="lobby">
        <p class="eyebrow">${t.eyebrow}</p>
        <h1>${t.title}</h1>
        <p class="tagline">${t.tagline}</p>
        <div class="actions" role="group" aria-label="Lobby actions">
          <button class="primary" type="button" data-action="play">${t.play}</button>
          <button class="cyan-btn" type="button" data-action="shop">${t.shop}</button>
          <button type="button" data-action="inventory">${t.inventory}</button>
        </div>
        <p class="balance">${t.coins}: <strong data-role="coin-balance">${this.session.coins}</strong></p>
      </section>
      <div class="lobby-bottom-left">
        <button type="button" class="pill-btn" data-action="changelog">${t.changelog}</button>
        <a class="pill-link" href="https://github.com/Alam12346/Abyssal-Pulse" target="_blank" rel="noreferrer">${t.credits}</a>
      </div>
    `;

    this.el.querySelector('[data-action="play"]').addEventListener('click', () => this.openModal('play'));
    this.el.querySelector('[data-action="shop"]').addEventListener('click', () => this.openModal('shop'));
    this.el.querySelector('[data-action="inventory"]').addEventListener('click', () => this.openModal('inventory'));
    this.el.querySelector('[data-action="help"]').addEventListener('click', () => this.openModal('help'));
    this.el.querySelector('[data-action="settings"]').addEventListener('click', () => this.openModal('settings'));
    this.el.querySelector('[data-action="changelog"]').addEventListener('click', () => this.openModal('changelog'));
    this.el.querySelector('[data-action="lang"]').addEventListener('click', () => {
      const nextLang = this.session.settings.language === 'en' ? 'id' : 'en';
      this.session = updateSession({ settings: { ...this.session.settings, language: nextLang } });
      this.text = translations[nextLang];
      this.renderLobby();
      this.onLanguageChange?.(nextLang, this.text);
    });
    this.el.querySelector('[data-action="mute"]').addEventListener('click', () => {
      const nextMuted = !this.session.settings.muted;
      this.session = updateSession({ settings: { ...this.session.settings, muted: nextMuted } });
      this.renderLobby();
      this.onSettingsChange?.(this.session.settings);
    });
    this.el.querySelector('[data-action="fullscreen"]').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
  }

  openModal(name) {
    this.refreshSession();
    this.activeModal = name;
    this.modalEl.hidden = false;
    if (name === 'play') this.renderPlayModal();
    else if (name === 'shop') this.renderShopModal();
    else if (name === 'inventory') this.renderInventoryModal();
    else if (name === 'settings') this.renderSettingsModal();
    else if (name === 'help') this.renderHelpModal();
    else if (name === 'changelog') this.renderChangelogModal();
  }

  closeModal() {
    this.activeModal = null;
    this.modalEl.hidden = true;
    this.modalEl.innerHTML = '';
  }

  renderPlayModal() {
    const t = this.text;
    const cfg = this.matchConfig;
    const total = cfg.botCount + 1;
    this.modalEl.innerHTML = `
      <div class="modal-card glass">
        <h2>${t.playSetupTitle}</h2>
        <div class="field-group">
          <span class="field-heading">${t.modeLabel}</span>
          <div class="chip-row">
            <button type="button" class="chip active">${t.soloBots}</button>
            <button type="button" class="chip disabled" disabled>${t.onlineMulti} <span class="badge">${t.comingSoon}</span></button>
          </div>
        </div>
        <div class="field-group">
          <span class="field-heading">${t.durationLabel}</span>
          <div class="chip-row">
            <button type="button" class="chip ${!cfg.isCustom && cfg.durationMinutes === 5 ? 'active' : ''}" data-dur="5">5 min</button>
            <button type="button" class="chip ${!cfg.isCustom && cfg.durationMinutes === 10 ? 'active' : ''}" data-dur="10">10 min</button>
            <button type="button" class="chip ${!cfg.isCustom && cfg.durationMinutes === 15 ? 'active' : ''}" data-dur="15">15 min</button>
            <button type="button" class="chip ${cfg.isCustom ? 'active' : ''}" data-dur="custom">${t.customMinutes}</button>
          </div>
          <div class="custom-dur-row" ${cfg.isCustom ? '' : 'hidden'}>
            <label for="play-custom-min" class="sr-only">${t.customMinutes}</label>
            <input id="play-custom-min" name="customMinutes" type="number" min="2" max="30" value="${cfg.customMinutes}" data-role="custom-min" />
          </div>
        </div>
        <div class="field-group">
          <label for="play-bot-slider">${t.botCountLabel}: <strong data-role="bot-val">${cfg.botCount}</strong> (${t.participants}: <strong data-role="part-val">${total}</strong>)</label>
          <input id="play-bot-slider" name="botCount" type="range" min="1" max="29" value="${cfg.botCount}" data-role="bot-slider" />
        </div>
        <div class="modal-actions horizontal">
          <button type="button" class="primary" data-action="launch">${t.startMatch}</button>
          <button type="button" data-action="close">${t.cancel}</button>
        </div>
      </div>
    `;

    this.modalEl.querySelectorAll('[data-dur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.dur;
        if (val === 'custom') cfg.isCustom = true;
        else {
          cfg.isCustom = false;
          cfg.durationMinutes = Number(val);
        }
        this.renderPlayModal();
      });
    });

    const customInput = this.modalEl.querySelector('[data-role="custom-min"]');
    customInput?.addEventListener('input', () => {
      cfg.customMinutes = Math.max(2, Math.min(30, Number(customInput.value) || 10));
    });

    const slider = this.modalEl.querySelector('[data-role="bot-slider"]');
    slider.addEventListener('input', () => {
      cfg.botCount = Number(slider.value);
      this.modalEl.querySelector('[data-role="bot-val"]').textContent = String(cfg.botCount);
      this.modalEl.querySelector('[data-role="part-val"]').textContent = String(cfg.botCount + 1);
    });

    this.modalEl.querySelector('[data-action="launch"]').addEventListener('click', () => {
      const duration = cfg.isCustom ? cfg.customMinutes : cfg.durationMinutes;
      this.closeModal();
      this.onStartMatch?.({ durationMinutes: duration, botCount: cfg.botCount });
    });
    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }

  renderShopModal(feedback = '') {
    const t = this.text;
    const s = this.session;
    const renderCards = () => {
      if (this.shopTab === 'items') {
        return catalog.items
          .map((item) => {
            const meta = t.items[item.id];
            const ownedCount = s.itemInventory[item.id] || 0;
            const canBuy = s.coins >= item.price;
            return `
              <div class="store-card">
                <div>
                  <strong>[${item.hotkey}] ${meta.name}</strong>
                  <p>${meta.desc}</p>
                  <small>${t.inStock}: ${ownedCount}</small>
                </div>
                <button type="button" class="primary small-btn" data-buy-item="${item.id}" ${canBuy ? '' : 'disabled'}>
                  ${t.buy} (${item.price})
                </button>
              </div>
            `;
          })
          .join('');
      }
      if (this.shopTab === 'skins') {
        return catalog.skins
          .map((skin) => {
            const owned = s.ownedSkins.includes(skin.id);
            const equipped = s.selectedSkinId === skin.id;
            const canBuy = s.coins >= skin.price;
            return `
              <div class="store-card">
                <div class="swatch-row">
                  <span class="swatch" style="background:${skin.primaryHex};box-shadow:0 0 12px ${skin.emissiveHex}"></span>
                  <div>
                    <strong>${skin.name}</strong>
                    <p>${owned ? t.owned : `${skin.price} ${t.coins}`}</p>
                  </div>
                </div>
                ${
                  owned
                    ? `<button type="button" class="small-btn ${equipped ? 'equipped-btn' : ''}" data-equip-skin="${skin.id}">${equipped ? t.equipped : t.equip}</button>`
                    : `<button type="button" class="primary small-btn" data-buy-skin="${skin.id}" ${canBuy ? '' : 'disabled'}>${t.buy} (${skin.price})</button>`
                }
              </div>
            `;
          })
          .join('');
      }
      return catalog.trails
        .map((trail) => {
          const owned = s.ownedTrails.includes(trail.id);
          const equipped = s.selectedTrailId === trail.id;
          const canBuy = s.coins >= trail.price;
          return `
            <div class="store-card">
              <div class="swatch-row">
                <span class="swatch" style="background:${trail.colorHex};box-shadow:0 0 12px ${trail.colorHex}"></span>
                <div>
                  <strong>${trail.name}</strong>
                  <p>${owned ? t.owned : `${trail.price} ${t.coins}`}</p>
                </div>
              </div>
              ${
                owned
                  ? `<button type="button" class="small-btn ${equipped ? 'equipped-btn' : ''}" data-equip-trail="${trail.id}">${equipped ? t.equipped : t.equip}</button>`
                  : `<button type="button" class="primary small-btn" data-buy-trail="${trail.id}" ${canBuy ? '' : 'disabled'}>${t.buy} (${trail.price})</button>`
              }
            </div>
          `;
        })
        .join('');
    };

    this.modalEl.innerHTML = `
      <div class="modal-card glass wide-card">
        <div class="modal-header">
          <h2>${t.shopTitle}</h2>
          <span class="coin-pill">${t.coins}: <strong>${s.coins}</strong></span>
        </div>
        <p class="cosmetic-note">${t.cosmeticNotice}</p>
        <div class="tab-row">
          <button type="button" class="chip ${this.shopTab === 'items' ? 'active' : ''}" data-tab="items">${t.tabItems}</button>
          <button type="button" class="chip ${this.shopTab === 'skins' ? 'active' : ''}" data-tab="skins">${t.tabSkins}</button>
          <button type="button" class="chip ${this.shopTab === 'trails' ? 'active' : ''}" data-tab="trails">${t.tabTrails}</button>
        </div>
        <div class="store-list">${renderCards()}</div>
        ${feedback ? `<p class="store-feedback">${feedback}</p>` : ''}
        <div class="modal-actions">
          <button type="button" data-action="close">${t.close}</button>
        </div>
      </div>
    `;

    this.modalEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.tab;
        this.renderShopModal();
      });
    });

    this.modalEl.querySelectorAll('[data-buy-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = catalog.items.find((x) => x.id === btn.dataset.buyItem);
        if (!item || this.session.coins < item.price) return this.renderShopModal(t.notEnoughCoins);
        const nextInv = { ...this.session.itemInventory, [item.id]: (this.session.itemInventory[item.id] || 0) + 1 };
        this.session = updateSession({ coins: this.session.coins - item.price, itemInventory: nextInv });
        this.renderLobby();
        this.renderShopModal(`${t.items[item.id].name} +1`);
      });
    });

    this.modalEl.querySelectorAll('[data-buy-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skin = catalog.skins.find((x) => x.id === btn.dataset.buySkin);
        if (!skin || this.session.coins < skin.price) return this.renderShopModal(t.notEnoughCoins);
        const ownedSkins = [...new Set([...this.session.ownedSkins, skin.id])];
        this.session = updateSession({ coins: this.session.coins - skin.price, ownedSkins, selectedSkinId: skin.id });
        this.renderLobby();
        this.onCosmeticChange?.(this.session);
        this.renderShopModal(`${skin.name} — ${t.equipped}`);
      });
    });

    this.modalEl.querySelectorAll('[data-equip-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.session = updateSession({ selectedSkinId: btn.dataset.equipSkin });
        this.onCosmeticChange?.(this.session);
        this.renderShopModal();
      });
    });

    this.modalEl.querySelectorAll('[data-buy-trail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trail = catalog.trails.find((x) => x.id === btn.dataset.buyTrail);
        if (!trail || this.session.coins < trail.price) return this.renderShopModal(t.notEnoughCoins);
        const ownedTrails = [...new Set([...this.session.ownedTrails, trail.id])];
        this.session = updateSession({ coins: this.session.coins - trail.price, ownedTrails, selectedTrailId: trail.id });
        this.renderLobby();
        this.onCosmeticChange?.(this.session);
        this.renderShopModal(`${trail.name} — ${t.equipped}`);
      });
    });

    this.modalEl.querySelectorAll('[data-equip-trail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.session = updateSession({ selectedTrailId: btn.dataset.equipTrail });
        this.onCosmeticChange?.(this.session);
        this.renderShopModal();
      });
    });

    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }

  renderInventoryModal() {
    const t = this.text;
    const s = this.session;
    const renderItems = () => {
      if (this.invTab === 'items') {
        return catalog.items
          .map((item) => {
            const meta = t.items[item.id];
            const count = s.itemInventory[item.id] || 0;
            return `
              <div class="store-card">
                <div>
                  <strong>[${item.hotkey}] ${meta.name}</strong>
                  <p>${meta.desc}</p>
                </div>
                <span class="coin-pill">x${count}</span>
              </div>
            `;
          })
          .join('');
      }
      if (this.invTab === 'skins') {
        return catalog.skins
          .filter((skin) => s.ownedSkins.includes(skin.id))
          .map((skin) => {
            const equipped = s.selectedSkinId === skin.id;
            return `
              <div class="store-card">
                <div class="swatch-row">
                  <span class="swatch" style="background:${skin.primaryHex}"></span>
                  <strong>${skin.name}</strong>
                </div>
                <button type="button" class="small-btn ${equipped ? 'equipped-btn' : ''}" data-equip-skin="${skin.id}">
                  ${equipped ? t.equipped : t.equip}
                </button>
              </div>
            `;
          })
          .join('');
      }
      return catalog.trails
        .filter((trail) => s.ownedTrails.includes(trail.id))
        .map((trail) => {
          const equipped = s.selectedTrailId === trail.id;
          return `
            <div class="store-card">
              <div class="swatch-row">
                <span class="swatch" style="background:${trail.colorHex}"></span>
                <strong>${trail.name}</strong>
              </div>
              <button type="button" class="small-btn ${equipped ? 'equipped-btn' : ''}" data-equip-trail="${trail.id}">
                ${equipped ? t.equipped : t.equip}
              </button>
            </div>
          `;
        })
        .join('');
    };

    this.modalEl.innerHTML = `
      <div class="modal-card glass wide-card">
        <div class="modal-header">
          <h2>${t.inventoryTitle}</h2>
          <span class="coin-pill">${t.coins}: <strong>${s.coins}</strong></span>
        </div>
        <p class="cosmetic-note">${t.cosmeticNotice}</p>
        <div class="tab-row">
          <button type="button" class="chip ${this.invTab === 'items' ? 'active' : ''}" data-tab="items">${t.tabItems}</button>
          <button type="button" class="chip ${this.invTab === 'skins' ? 'active' : ''}" data-tab="skins">${t.tabSkins}</button>
          <button type="button" class="chip ${this.invTab === 'trails' ? 'active' : ''}" data-tab="trails">${t.tabTrails}</button>
        </div>
        <div class="store-list">${renderItems()}</div>
        <div class="modal-actions">
          <button type="button" data-action="close">${t.close}</button>
        </div>
      </div>
    `;

    this.modalEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.invTab = btn.dataset.tab;
        this.renderInventoryModal();
      });
    });
    this.modalEl.querySelectorAll('[data-equip-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.session = updateSession({ selectedSkinId: btn.dataset.equipSkin });
        this.onCosmeticChange?.(this.session);
        this.renderInventoryModal();
      });
    });
    this.modalEl.querySelectorAll('[data-equip-trail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.session = updateSession({ selectedTrailId: btn.dataset.equipTrail });
        this.onCosmeticChange?.(this.session);
        this.renderInventoryModal();
      });
    });
    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }

  renderSettingsModal() {
    const t = this.text;
    const st = this.session.settings;
    this.modalEl.innerHTML = `
      <div class="modal-card glass">
        <h2>${t.settingsTitle}</h2>
        <div class="field-group">
          <span class="field-heading">${t.graphicsQuality}</span>
          <div class="chip-row">
            <button type="button" class="chip ${st.graphicsQuality === 'low' ? 'active' : ''}" data-q="low">${t.low}</button>
            <button type="button" class="chip ${st.graphicsQuality === 'medium' ? 'active' : ''}" data-q="medium">${t.medium}</button>
            <button type="button" class="chip ${st.graphicsQuality === 'high' ? 'active' : ''}" data-q="high">${t.high}</button>
          </div>
        </div>
        <div class="field-group">
          <label for="settings-mouse-slider">${t.mouseSensitivity}: <strong data-role="mouse-val">${st.mouseSensitivity.toFixed(1)}</strong></label>
          <input id="settings-mouse-slider" name="mouseSensitivity" type="range" min="0.3" max="2.5" step="0.1" value="${st.mouseSensitivity}" data-role="mouse-slider" />
        </div>
        <div class="field-group">
          <label for="settings-touch-slider">${t.touchSensitivity}: <strong data-role="touch-val">${st.touchSensitivity.toFixed(1)}</strong></label>
          <input id="settings-touch-slider" name="touchSensitivity" type="range" min="0.3" max="2.5" step="0.1" value="${st.touchSensitivity}" data-role="touch-slider" />
        </div>
        <div class="field-group">
          <label for="settings-vol-slider">${t.masterVolume}: <strong data-role="vol-val">${Math.round(st.masterVolume * 100)}%</strong></label>
          <input id="settings-vol-slider" name="masterVolume" type="range" min="0" max="1" step="0.05" value="${st.masterVolume}" data-role="vol-slider" />
        </div>
        <div class="field-group inline-check">
          <label for="settings-mute-check"><input id="settings-mute-check" name="muted" type="checkbox" ${st.muted ? 'checked' : ''} data-role="mute-check" /> ${t.muteAudio}</label>
        </div>
        <div class="modal-actions">
          <button type="button" class="primary" data-action="close">${t.close}</button>
        </div>
      </div>
    `;

    const commitSettings = (partial) => {
      const next = { ...this.session.settings, ...partial };
      this.session = updateSession({ settings: next });
      this.onSettingsChange?.(next);
    };

    this.modalEl.querySelectorAll('[data-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        commitSettings({ graphicsQuality: btn.dataset.q });
        this.renderSettingsModal();
      });
    });

    const mouseSlider = this.modalEl.querySelector('[data-role="mouse-slider"]');
    mouseSlider.addEventListener('input', () => {
      const val = Number(mouseSlider.value);
      this.modalEl.querySelector('[data-role="mouse-val"]').textContent = val.toFixed(1);
      commitSettings({ mouseSensitivity: val });
    });

    const touchSlider = this.modalEl.querySelector('[data-role="touch-slider"]');
    touchSlider.addEventListener('input', () => {
      const val = Number(touchSlider.value);
      this.modalEl.querySelector('[data-role="touch-val"]').textContent = val.toFixed(1);
      commitSettings({ touchSensitivity: val });
    });

    const volSlider = this.modalEl.querySelector('[data-role="vol-slider"]');
    volSlider.addEventListener('input', () => {
      const val = Number(volSlider.value);
      this.modalEl.querySelector('[data-role="vol-val"]').textContent = `${Math.round(val * 100)}%`;
      commitSettings({ masterVolume: val });
    });

    const muteCheck = this.modalEl.querySelector('[data-role="mute-check"]');
    muteCheck.addEventListener('change', () => {
      commitSettings({ muted: muteCheck.checked });
      this.renderLobby();
    });

    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }

  renderHelpModal() {
    const t = this.text;
    this.modalEl.innerHTML = `
      <div class="modal-card glass">
        <h2>${t.helpTitle}</h2>
        <ul class="bullet-list">${t.helpBody.map((line) => `<li>${line}</li>`).join('')}</ul>
        <div class="modal-actions">
          <button type="button" class="primary" data-action="close">${t.close}</button>
        </div>
      </div>
    `;
    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }

  renderChangelogModal() {
    const t = this.text;
    this.modalEl.innerHTML = `
      <div class="modal-card glass">
        <h2>${t.changelogTitle}</h2>
        <ul class="bullet-list">${t.changelogItems.map((line) => `<li>${line}</li>`).join('')}</ul>
        <div class="modal-actions">
          <button type="button" class="primary" data-action="close">${t.close}</button>
        </div>
      </div>
    `;
    this.modalEl.querySelector('[data-action="close"]').addEventListener('click', () => this.closeModal());
  }
}
