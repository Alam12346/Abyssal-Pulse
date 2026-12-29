export const ARENA_RADIUS_BY_DURATION = Object.freeze({ 5: 100, 10: 125, 15: 150 });
export const PLANKTON_BY_DURATION = Object.freeze({ 5: 450, 10: 650, 15: 850 });
export const SMALL_PLANKTON_RADIUS = 0.3;
export const LARGE_PLANKTON_RADIUS = 0.9;
export const LARGE_PLANKTON_RATIO = 0.05;
export const SMALL_PLANKTON_EXP = 1;
export const SMALL_PLANKTON_HP = 4;
export const LARGE_PLANKTON_EXP = 10;
export const LARGE_PLANKTON_HP = 25;
export const PLANKTON_RESPAWN_SECONDS = 10;
export const CORPSE_DROP_RATIO = 0.6;
export const CORPSE_DROP_MIN_ORBS = 40;
export const CORPSE_DROP_MAX_ORBS = 60;
export const BASE_RADIUS = 1.5;
export const BASE_MAX_HP = 100;
export const BASE_STING_DPS = 18;
export const BASE_SWIM_SPEED = 12.0;
export const BASE_BOOST_MULT = 1.35;
export const BOOST_EXP_COST_PER_SECOND = 1;
export const MOUSE_PITCH_LIMIT = Math.PI * 0.49;
export const SPAWN_PROTECTION_SECONDS = 5.0;
export const SAFE_ZONE_DAMAGE_RATE = 0.03;
export const SEAWEED_SPEED_MULT = 0.95;

export const STAGE_MAX_TARGETS = Object.freeze({
  small: 1,
  medium: 2,
  large: 3,
  large_plus: 3,
});

export const STAGE_SPEED_MULT = Object.freeze({
  small: 1.0,
  medium: 0.98,
  large: 0.96,
  large_plus: 0.94,
});

export const MAGNET_PULL_RATIO = Object.freeze({
  small: 3.5,
  medium: 2.2,
  large: 1.3,
  large_plus: 1.0,
});

export const expToNextLevel = (level) => 10 * level;
export const radiusForLevel = (level) => BASE_RADIUS * (1 + 0.25 * (level - 1));
export const maxHpForLevel = (level) => BASE_MAX_HP * (1 + 0.05 * (level - 1));
export const stingDpsForLevel = (level) => BASE_STING_DPS * (1 + 0.04 * (level - 1));
export const stingReachForLevel = (level) => 1.5 + 0.15 * (level - 1);
export const growthStageForLevel = (level) => (level >= 9 ? 'large_plus' : level >= 7 ? 'large' : level >= 4 ? 'medium' : 'small');

export const MAX_PARTICIPANTS = 30;
export const STARTING_COINS = 30;
export const COIN_VALUE = 1;
export const COIN_SPAWN_COUNT = 8;
export const COIN_RESPAWN_SECONDS = 20;
export const SPECIAL_ITEM_SPAWN_COUNT = 2;
export const SPECIAL_ITEM_RESPAWN_SECONDS = 40;
export const CORPSE_DROP_INTERVAL_ORB_VALUE = 1;

export const SAFE_ZONE_STAGES = Object.freeze([
  { start: 0, end: 0.35, multiplier: 1 },
  { start: 0.35, end: 0.65, multiplier: 0.65 },
  { start: 0.65, end: 0.85, multiplier: 0.38 },
  { start: 0.85, end: 1, multiplier: 0.2 },
]);

export const arenaRadiusForDuration = (minutes) =>
  ARENA_RADIUS_BY_DURATION[minutes] || Math.min(160, Math.max(90, 80 + minutes * 4.5));

export const planktonCountForDuration = (minutes) => {
  if (PLANKTON_BY_DURATION[minutes]) return PLANKTON_BY_DURATION[minutes];
  return Math.round(Math.min(850, Math.max(450, 250 + minutes * 40)));
};

export const rewardCoinsForRank = (rank, totalParticipants = MAX_PARTICIPANTS) => {
  const ratio = Math.max(1, totalParticipants) / MAX_PARTICIPANTS;
  let base = 2;
  if (rank <= 1) base = 30;
  else if (rank === 2) base = 20;
  else if (rank <= 4) base = 15;
  else if (rank <= 9) base = 11;
  else if (rank <= 19) base = 5;
  return Math.max(1, Math.round(base * ratio));
};
