import { BASE_RADIUS, rewardCoinsForRank } from '../config/balance.js';
import { catalog } from '../config/catalog.js';
import { translations } from '../config/i18n.js';
import { AudioManager } from './AudioManager.js';
import { InputManager } from './InputManager.js';
import { PlayerController } from './PlayerController.js';
import { loadSession, updateSession } from './StorageManager.js';
import { SceneManager } from '../world/SceneManager.js';
import { ArenaManager } from '../world/ArenaManager.js';
import { PlanktonManager } from '../world/PlanktonManager.js';
import { PickupManager } from '../world/PickupManager.js';
import { JellyfishFactory } from '../entities/JellyfishFactory.js';
import { EntityManager } from '../entities/EntityManager.js';
import { CombatSystem } from '../entities/CombatSystem.js';
import { BotAI } from '../entities/BotAI.js';
import { LobbyUI } from '../ui/LobbyUI.js';
import { HUD } from '../ui/HUD.js';
import { MatchSummaryUI } from '../ui/MatchSummaryUI.js';

export class GameEngine {
  constructor(root) {
    this.root = root;
    this.session = loadSession();
    this.text = translations[this.session.settings.language] || translations.en;
    this.state = 'LOBBY';
    this.matchConfig = { durationMinutes: 10, botCount: 29 };
    this.matchDurationSec = 600;
    this.matchElapsed = 0;

    this.sceneContainer = document.createElement('div');
    this.sceneContainer.className = 'scene';
    this.sceneContainer.setAttribute('aria-label', 'Abyssal Pulse 3D ocean scene');
    this.root.appendChild(this.sceneContainer);

    this.sceneManager = new SceneManager(this.sceneContainer, this.session.settings.graphicsQuality);
    this.audioManager = new AudioManager(this.session.settings.masterVolume, this.session.settings.muted);
    this.inputManager = new InputManager(this.sceneManager.renderer.domElement);
    this.jellyfishFactory = new JellyfishFactory(this.sceneManager.world);

    this.arena = null;
    this.plankton = null;
    this.pickups = null;
    this.entityManager = null;
    this.combat = null;
    this.botAI = null;
    this.playerController = null;
    this.lobbyPreview = null;

    this.initUI();
    this.setupLobbyWorld();
    this.bindGlobalEvents();

    this.previousTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  initUI() {
    this.lobbyUI = new LobbyUI(this.root, {
      onStartMatch: (cfg) => this.startMatch(cfg),
      onSettingsChange: (settings) => this.applySettings(settings),
      onCosmeticChange: (session) => {
        this.session = session;
        if (this.state === 'LOBBY') this.rebuildLobbyPreview();
      },
      onLanguageChange: (_lang, text) => {
        this.text = text;
        this.hud.setLanguage(text);
      },
    });

    this.hud = new HUD(this.root, {
      text: this.text,
      isMobile: this.inputManager.mobile,
      onUseItem: (itemId) => this.useInventoryItem(itemId),
      onTogglePause: (force) => this.togglePause(force),
      onToggleMute: () => {
        const nextMuted = !this.session.settings.muted;
        const nextSettings = { ...this.session.settings, muted: nextMuted };
        this.session = updateSession({ settings: nextSettings });
        this.applySettings(nextSettings);
        this.hud.setMuted(nextMuted);
      },
      onMobileInput: (payload) => {
        if (payload.type === 'joystick') this.inputManager.setJoystick(payload.x, payload.y);
        else if (payload.type === 'look') this.inputManager.addLookDelta(payload.dx, payload.dy);
        else if (payload.type === 'boost') this.inputManager.setBoosting(payload.active);
      },
    });
    this.hud.onOpenSettings = () => this.lobbyUI.openModal('settings');
    this.hud.onQuitToLobby = () => this.returnToLobby();
    this.hud.setMuted(this.session.settings.muted);

    this.summaryUI = new MatchSummaryUI(this.root, {
      text: this.text,
      onPlayAgain: () => this.startMatch(this.matchConfig),
      onBackLobby: () => this.returnToLobby(),
    });
  }

  applySettings(settings) {
    const prevQuality = this.session.settings.graphicsQuality;
    this.session = loadSession();
    if (settings.graphicsQuality && settings.graphicsQuality !== prevQuality) {
      this.sceneManager.setQuality(settings.graphicsQuality);
    }
    this.audioManager.setSettings(settings);
    this.hud.setMuted(settings.muted);
    if (this.playerController) {
      this.playerController.sensitivity = settings.mouseSensitivity;
      this.playerController.touchSensitivity = settings.touchSensitivity;
    }
  }

  setupLobbyWorld() {
    this.clearWorldObjects();
    this.arena = new ArenaManager(this.sceneManager, 10);
    this.plankton = new PlanktonManager(this.sceneManager.world, this.arena, 5);
    this.rebuildLobbyPreview();
    this.sceneManager.setLobbyCamera(true);
  }

  rebuildLobbyPreview() {
    if (this.lobbyPreview) {
      this.jellyfishFactory.disposeJellyfish(this.lobbyPreview);
      this.lobbyPreview = null;
    }
    this.lobbyPreview = this.jellyfishFactory.createJellyfish({
      name: 'Player',
      level: 1,
      kills: 0,
      skinId: this.session.selectedSkinId,
      trailId: this.session.selectedTrailId,
    });
    this.lobbyPreview.position.set(-14, 1.5, 14);
    if (this.lobbyPreview.userData.parts?.label) {
      this.lobbyPreview.userData.parts.label.visible = false;
    }
  }

  clearWorldObjects() {
    this.combat?.dispose();
    this.combat = null;
    this.entityManager?.dispose();
    this.entityManager = null;
    this.botAI = null;
    this.playerController = null;
    if (this.lobbyPreview) {
      this.jellyfishFactory.disposeJellyfish(this.lobbyPreview);
      this.lobbyPreview = null;
    }
    this.pickups?.dispose();
    this.pickups = null;
    this.plankton?.dispose();
    this.plankton = null;
    this.arena?.dispose();
    this.arena = null;
    const keep = [];
    this.sceneManager.world.children.forEach((child) => {
      if (child === this.sceneManager.snow || child === this.sceneManager.shaft) keep.push(child);
    });
    this.sceneManager.world.clear();
    keep.forEach((c) => this.sceneManager.world.add(c));
  }

  startMatch(config) {
    this.session = loadSession();
    this.matchConfig = { ...config };
    this.matchDurationSec = Math.max(60, (config.durationMinutes || 10) * 60);
    this.matchElapsed = 0;

    this.clearWorldObjects();
    this.arena = new ArenaManager(this.sceneManager, config.durationMinutes || 10);
    this.plankton = new PlanktonManager(this.sceneManager.world, this.arena, config.durationMinutes || 10);
    this.pickups = new PickupManager(this.sceneManager.world, this.arena);

    this.entityManager = new EntityManager({
      scene: this.sceneManager.world,
      arena: this.arena,
      planktonManager: this.plankton,
      pickupManager: this.pickups,
      jellyfishFactory: this.jellyfishFactory,
      audioManager: this.audioManager,
      playerSkinId: this.session.selectedSkinId,
      playerTrailId: this.session.selectedTrailId,
      botCount: config.botCount ?? 29,
      onPlayerCoin: (amount) => {
        this.session = updateSession({ coins: this.session.coins + amount });
      },
      onPlayerHit: () => {
        this.sceneManager.triggerShake(0.45);
      },
      onPlayerEliminated: () => {
        this.endMatch(false);
      },
    });

    this.combat = new CombatSystem(this.sceneManager.world, this.arena, this.entityManager, this.audioManager);
    this.botAI = new BotAI(this.arena, this.plankton, this.entityManager);

    this.inputManager.resetLook();
    this.inputManager.setMatchActive(true);
    this.playerController = new PlayerController(
      this.entityManager.player,
      this.inputManager,
      this.arena,
      this.sceneManager.camera,
      this.session.settings.mouseSensitivity,
      this.entityManager,
    );
    this.playerController.touchSensitivity = this.session.settings.touchSensitivity;

    this.sceneManager.setFollowTarget(this.entityManager.player.mesh, 1);
    this.state = 'PLAY';
    this.lobbyUI.setVisible(false);
    this.summaryUI.hide();
    this.hud.setVisible(true);
    this.hud.setPaused(false);
    this.audioManager.ensureContext();
  }

  togglePause(forceState) {
    if (this.state !== 'PLAY' && this.state !== 'PAUSE') return;
    const nextPaused = typeof forceState === 'boolean' ? forceState : this.state === 'PLAY';
    this.state = nextPaused ? 'PAUSE' : 'PLAY';
    this.hud.setPaused(nextPaused);
    this.inputManager.setMatchActive(!nextPaused);
    if (nextPaused && document.pointerLockElement === this.sceneManager.renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  useInventoryItem(itemId) {
    if (this.state !== 'PLAY' || !this.entityManager?.player.alive) return;
    const count = this.session.itemInventory[itemId] || 0;
    if (count <= 0) return;
    const activated = this.entityManager.activateItem(this.entityManager.player, itemId);
    if (!activated) return;
    const nextInv = { ...this.session.itemInventory, [itemId]: count - 1 };
    this.session = updateSession({ itemInventory: nextInv });
  }

  endMatch(survived) {
    if (this.state === 'END') return;
    this.state = 'END';
    this.inputManager.setMatchActive(false);
    if (document.pointerLockElement === this.sceneManager.renderer.domElement) {
      document.exitPointerLock?.();
    }

    const totalParticipants = this.entityManager.entities.length;
    const rank = this.entityManager.getPlayerFinalRank();
    const coinsEarned = rewardCoinsForRank(rank, totalParticipants);
    this.session = updateSession({ coins: this.session.coins + coinsEarned });

    const player = this.entityManager.player;
    this.hud.setVisible(false);
    this.summaryUI.show(
      {
        survived,
        rank,
        totalParticipants,
        kills: player.kills,
        maxLevel: player.maxLevelReached,
        maxBiomass: player.maxBiomassReached,
        survivalSeconds: this.matchElapsed,
        coinsEarned,
      },
      this.text,
    );
  }

  returnToLobby() {
    this.state = 'LOBBY';
    this.inputManager.setMatchActive(false);
    if (document.pointerLockElement === this.sceneManager.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.hud.setVisible(false);
    this.summaryUI.hide();
    this.setupLobbyWorld();
    this.lobbyUI.setVisible(true);
  }

  bindGlobalEvents() {
    this.sceneManager.renderer.domElement.addEventListener('click', () => {
      if (this.state === 'PLAY' && !this.inputManager.mobile) {
        this.inputManager.requestPointerLock();
      }
    });

    window.addEventListener('keydown', (event) => {
      if (this.state === 'PLAY') {
        const hotkeyItem = catalog.items.find(
          (item) => event.code === `Digit${item.hotkey}` || event.code === `Numpad${item.hotkey}`,
        );
        if (hotkeyItem) {
          this.useInventoryItem(hotkeyItem.id);
          return;
        }
        if (event.code === 'Escape' && !document.pointerLockElement) {
          this.togglePause(true);
        }
      } else if (this.state === 'PAUSE' && event.code === 'Escape') {
        if (this.lobbyUI.activeModal) this.lobbyUI.closeModal();
        else this.togglePause(false);
      } else if (this.state === 'LOBBY' && event.code === 'Escape' && this.lobbyUI.activeModal) {
        this.lobbyUI.closeModal();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.sceneManager.renderer.domElement;
      if (!locked && this.state === 'PLAY' && !this.inputManager.mobile) {
        this.togglePause(true);
      }
    });
  }

  loop = (time) => {
    const delta = Math.min(0.1, Math.max(0.001, (time - this.previousTime) / 1000));
    this.previousTime = time;
    const timeSec = time / 1000;

    if (this.state === 'LOBBY') {
      if (this.lobbyPreview) {
        this.lobbyPreview.position.y = 3 + Math.sin(timeSec * 1.4) * 0.9;
        this.lobbyPreview.userData.update(timeSec, this.lobbyPreview.userData.velocity, 0, delta);
      }
      this.plankton?.update(delta);
      this.arena?.update(delta, 0, null);
    } else if (this.state === 'PLAY') {
      this.matchElapsed += delta;
      const progress = Math.min(1, this.matchElapsed / this.matchDurationSec);

      this.playerController.update(delta);
      this.botAI.update(delta);
      this.entityManager.update(delta, timeSec);
      if (this.state === 'PLAY') this.combat.update(delta);
      if (this.state === 'PLAY') {
        this.plankton.update(delta);
        this.pickups.update(delta);
        this.arena.update(delta, progress, this.entityManager.player.position);

        const scale = (this.entityManager.player.radius || BASE_RADIUS) / BASE_RADIUS;
        this.sceneManager.setFollowScale(scale);

        const remaining = Math.max(0, this.matchDurationSec - this.matchElapsed);
        this.hud.update({
          remainingSeconds: remaining,
          totalParticipants: this.entityManager.entities.length,
          entityManager: this.entityManager,
          arena: this.arena,
          planktonManager: this.plankton,
          camera: this.sceneManager.camera,
          session: this.session,
        });

        if (remaining <= 0 || (this.entityManager.entities.length > 1 && this.entityManager.getAliveCount() <= 1 && this.entityManager.player.alive)) {
          this.endMatch(true);
        }
      }
    }

    this.sceneManager.update(delta);
    this.rafId = requestAnimationFrame(this.loop);
  };
}
