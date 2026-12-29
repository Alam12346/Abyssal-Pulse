import { STARTING_COINS } from '../config/balance.js';

export const SESSION_KEY = 'abyssal_pulse_session_v1';

const defaultSession = () => ({
  coins: STARTING_COINS,
  selectedSkinId: 'skin_cyan_default',
  selectedTrailId: 'trail_none',
  ownedSkins: ['skin_cyan_default'],
  ownedTrails: ['trail_none'],
  itemInventory: { heal: 0, extra_stings: 0, speed: 0, radar: 0, magnet: 0 },
  settings: { language: 'en', graphicsQuality: 'medium', mouseSensitivity: 1.0, touchSensitivity: 1.0, masterVolume: 0.7, muted: false },
});

export function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return resetSession();
    return { ...defaultSession(), ...JSON.parse(raw) };
  } catch {
    return resetSession();
  }
}

export function saveSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function resetSession() {
  const session = defaultSession();
  saveSession(session);
  return session;
}

export function updateSession(updates) {
  return saveSession({ ...loadSession(), ...updates });
}
