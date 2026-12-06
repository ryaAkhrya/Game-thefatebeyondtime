import { BOSS_CHECKPOINT, BOSS_CHECKPOINT_FLAG, CHRONOLITH_REWARD, DUO_REWARD, FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, MOURNFANG_FLAG, MOURNFANG_REWARD, MOURNFANG_VICTORY_SEEN, OATHGUARD_REWARD, TEMPLE_MIXED_REWARD, VEYRATH_REWARD, type EncounterId } from '../combat/encounters';
import { SCENE_KEYS, type SceneKey } from '../data/ids';
import { endingCheckpoint } from '../ending/progress';
import { AEGIS_TRIAL_REWARD, FORTRESS_COURT_REWARD, FORTRESS_GUARD_REWARD, FORTRESS_HALL_REWARD, FORTRESS_RIFT_REWARD, VARLGRIM_REWARD } from '../rpg/chapter4Rewards';
import { HOLLOWLING_REWARD, LEVEL_THRESHOLDS, MAX_LEVEL } from '../rpg/definitions';
import { enterChapter3, enterChapter4, joinTorvan, joinVelthia, restChapter2Party, restChapter3Party, restChapter4Party, returnToAveloria } from '../rpg/party';
import { applyReward, effectiveStats } from '../rpg/progression';
import { CITY_FLAG, CITY_SPAWN } from '../story/aveloriaFlags';
import { C2, LIORA_SPAWN } from '../story/chapter2Flags';
import { C3 } from '../story/chapter3Flags';
import { C4 } from '../story/chapter4Flags';
import { FORT } from '../story/c4/fortressFlags';
import { IDENTITY_FLAG } from '../story/identity';
import { AVELORIA_C4_SPAWN } from '../world/aveloriaC4';
import { FORTRESS_BATTLE_RETURN, FORTRESS_SPAWN } from '../world/fortressMaps';
import { TEMPLE_BATTLE_RETURN, TEMPLE_FROM_FOREST } from '../world/templeMaps';
import { createNewGameData, validateGameStateData, type GameState, type GameStateData } from './GameState';
import { WEST_FROM_AVELORIA } from '../world/westRoad';

export interface DevPreset {
  id: string;
  label: string;
  scene: SceneKey;
  encounter?: EncounterId;
  endingReplay?: boolean;
  build: () => GameStateData;
}

function c1HollowlingReady(): GameStateData {
  const d = createNewGameData();
  for (const f of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed']) d.flags[f] = true;
  d.position = { x: 832, y: 280, facing: 'up' };
  d.items.potion = 2;
  d.flags['reward.c1_chest_potion.claimed'] = true;
  return d;
}

function c1MournfangReady(): GameStateData {
  const d = applyReward(c1HollowlingReady(), HOLLOWLING_REWARD).data;
  for (const f of ['c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG]) d.flags[f] = true;
  d.area = 'forest_edge';
  d.position = { ...BOSS_CHECKPOINT };
  return d;
}

function c1AveloriaStart(): GameStateData {
  const d = applyReward(c1MournfangReady(), MOURNFANG_REWARD).data;
  for (const f of [MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN]) d.flags[f] = true;
  d.area = 'aveloria';
  d.position = { ...CITY_SPAWN };
  return d;
}

function c2Start(): GameStateData {
  const d = c1AveloriaStart();
  for (const f of Object.values(CITY_FLAG)) d.flags[f] = true;
  d.chapter = 'II';
  d.flags[C2.start] = true;
  d.area = 'aveloria';
  d.position = { x: 856, y: 824, facing: 'right' };
  return d;
}

function c2Liora(): GameStateData {
  const d = c2Start();
  for (const f of [C2.depart, C2.farewell]) d.flags[f] = true;
  d.area = 'liora';
  d.position = { ...LIORA_SPAWN };
  return d;
}

/** R3b: Jalan Barat (Aveloria ⇄ Liora), tiba dari gerbang selatan Aveloria. */
function c2WestRoad(): GameStateData {
  const d = c2Liora();
  d.area = 'west_road';
  d.position = { ...WEST_FROM_AVELORIA };
  return d;
}

function c2Forest2Torvan(): GameStateData {
  let d = c2Liora();
  for (const f of [C2.zira, C2.forest, IDENTITY_FLAG]) d.flags[f] = true;
  d.area = 'forest_2';
  d.position = { x: 744, y: 544, facing: 'right' };
  return joinTorvan(d);
}

function c2VeyrathReady(): GameStateData {
  let d = c2Forest2Torvan();
  d = applyReward(d, DUO_REWARD).data;
  for (const f of [C2.tutorial, C2.tutorialSeen, C2.secondMarker]) d.flags[f] = true;
  d = restChapter2Party(d);
  d.position = { x: 928, y: 320, facing: 'right' };
  return d;
}

function c3Start(): GameStateData {
  let d = c2VeyrathReady();
  d = applyReward(d, VEYRATH_REWARD).data;
  for (const f of [C2.veyrath, C2.veyrathSeen, C2.fragmentA, C2.fragments, C2.complete]) d.flags[f] = true;
  d = enterChapter3(d);
  d.area = 'aveloria';
  d.position = { x: 640, y: 616, facing: 'up' };
  d.items.potion = 3;
  return d;
}

function c3Temple(): GameStateData {
  let d = c3Start();
  d = joinVelthia(d);
  for (const f of [C3.crisisSeen, C3.azieDemand, C3.velthiaRefuses, C3.evacOrdered, C3.evacDone, C3.decision, C3.torvanStays, C3.departed, C3.templeEntered]) d.flags[f] = true;
  d.area = 'temple';
  d.position = { ...TEMPLE_FROM_FOREST };
  return d;
}

/** R2d: Kuil Jejak di kanan pemicu Oathguard (jalan ke kiri = dialog Oathguard lalu battle). */
function c3OathguardReady(): GameStateData {
  const d = c3Temple();
  d.position = { x: 548, y: 1052, facing: 'left' };
  return d;
}

function c3ChronolithReady(): GameStateData {
  let d = c3Temple();
  d = applyReward(applyReward(d, OATHGUARD_REWARD).data, TEMPLE_MIXED_REWARD).data;
  for (const f of [C3.templeFight1, C3.templeFight2, C3.puzzleA, C3.puzzleB, C3.puzzleC, C3.gateOpen]) d.flags[f] = true;
  d = restChapter3Party(d);
  d.position = { ...TEMPLE_BATTLE_RETURN.chronolith };
  return d;
}

function c4FortressStart(): GameStateData {
  let d = c3ChronolithReady();
  d = applyReward(d, CHRONOLITH_REWARD).data;
  for (const f of [C3.chronolithIntroSeen, C3.chronolith, C3.chronolithOutroSeen, C3.hiddenName, C3.promise, C3.complete]) d.flags[f] = true;
  d = enterChapter4(d);
  d.position = { ...FORTRESS_SPAWN };
  return d;
}

function c4VarlgrimReady(): GameStateData {
  let d = c4FortressStart();
  for (const f of [C4.entered, C4.aegisLearned, C4.fightCourt, C4.fightHall, C4.fightGuard, C4.fightRift, C4.aegisTrial,
    FORT.sealsSolved, FORT.logRead, FORT.riftAligned, FORT.shortcutOpen, FORT.trialIntroSeen, FORT.trialDoneSeen, FORT.riftbornSeen, FORT.sealHintSeen, FORT.riftHintSeen, C4.reportA, C4.reportB, FORT.chestPotion, FORT.chestPlate, FORT.chestRobe]) d.flags[f] = true;
  for (const r of [FORTRESS_COURT_REWARD, FORTRESS_HALL_REWARD, FORTRESS_GUARD_REWARD, FORTRESS_RIFT_REWARD, AEGIS_TRIAL_REWARD]) d = applyReward(d, r).data;
  d.items.warden_plate = 1;
  d.items.keeper_robe = 1;
  d = restChapter4Party(d);
  d.flags[C4.checkpoint] = true;
  // Preset ini langsung masuk BattleScene: konfrontasi pra-boss dianggap sudah terjadi (BattleSession mewajibkannya).
  d.flags[C4.confront] = true;
  d.flags[FORT.bossIntroSeen] = true;
  d.items.potion = 4;
  d.position = { ...FORTRESS_BATTLE_RETURN.varlgrim };
  return d;
}

/** R11e: battle bandit langsung (party Bab II pulang: Yaric + Torvan, berdiri di Jalan Barat; menang/kalah kembali ke Jalan Barat). */
function c2BanditReady(): GameStateData {
  const d = c2VeyrathReady();
  d.area = 'west_road';
  d.position = { x: 1330, y: 500, facing: 'right' };
  return d;
}

function c4AveloriaReturn(): GameStateData {
  let d = c4VarlgrimReady();
  d = applyReward(d, VARLGRIM_REWARD).data;
  for (const f of [C4.confront, FORT.bossIntroSeen, FORT.heartApproachSeen, C4.varlgrim, C4.leanSeen, C4.unlockYaric, C4.unlockVelthia, C4.heartOpen, C4.towerFallen, FORT.echoEntered, C4.memoryA, C4.memoryB, C4.oldMemory, C4.varlgrimTruth, C4.creatorReveal, C4.varlgrimStays, FORT.torvanLeft]) d.flags[f] = true;
  return returnToAveloria(d, { ...AVELORIA_C4_SPAWN });
}

function endingStart(): GameStateData {
  const d = c4AveloriaReturn();
  d.flags[C4.returnSeen] = true;
  d.flags[C4.complete] = true;
  return endingCheckpoint(d, 'era');
}

export const DEV_PRESETS: readonly DevPreset[] = [
  // R11e: shortcut battle bandit di PALING ATAS daftar lompat (GD: dulu tersembunyi di bawah, perlu scroll)
  { id: 'c2_bandit_ambush', label: 'BATTLE Bandit (Golok + Pisau)', scene: SCENE_KEYS.Battle, encounter: 'bandit_ambush', build: c2BanditReady },
  { id: 'c2_bandit_chief', label: 'BATTLE Kepala Bandit (Pemanah) + Golok', scene: SCENE_KEYS.Battle, encounter: 'bandit_chief', build: c2BanditReady },
  { id: 'c1_start', label: 'Bab I · Hutan 1 (Awal)', scene: SCENE_KEYS.World, build: () => createNewGameData() },
  { id: 'c1_hollowling', label: 'Bab I · Sebelum Hollowling', scene: SCENE_KEYS.World, build: c1HollowlingReady },
  { id: 'c1_mournfang', label: 'Bab I · Tepi Hutan / Mournfang', scene: SCENE_KEYS.World, build: c1MournfangReady },
  { id: 'c1_aveloria', label: 'Bab I · Aveloria (Gerbang)', scene: SCENE_KEYS.World, build: c1AveloriaStart },
  { id: 'c2_start', label: 'Bab II · Aveloria (Arsip Azie)', scene: SCENE_KEYS.World, build: c2Start },
  { id: 'c2_west_road', label: 'Bab II · Jalan Barat (Aveloria ⇄ Liora)', scene: SCENE_KEYS.World, build: c2WestRoad },
  { id: 'c2_liora', label: 'Bab II · Desa Liora', scene: SCENE_KEYS.World, build: c2Liora },
  { id: 'c2_forest2', label: 'Bab II · Hutan 2 (Torvan)', scene: SCENE_KEYS.World, build: c2Forest2Torvan },
  { id: 'c2_veyrath_intro', label: 'Bab II · Sebelum Veyrath (intro sinematik)', scene: SCENE_KEYS.World, build: c2VeyrathReady },
  { id: 'c2_veyrath', label: 'Bab II · Boss Veyrath (Battle)', scene: SCENE_KEYS.Battle, encounter: 'veyrath', build: c2VeyrathReady },
  { id: 'c3_start', label: 'Bab III · Aveloria Krisis', scene: SCENE_KEYS.World, build: c3Start },
  { id: 'c3_temple', label: 'Bab III · Kuil Jejak', scene: SCENE_KEYS.World, build: c3Temple },
  { id: 'c3_oathguard', label: 'Bab III · Kuil Jejak · Sebelum Oathguard', scene: SCENE_KEYS.World, build: c3OathguardReady },
  { id: 'c3_chronolith', label: 'Bab III · Boss Chronolith (Battle)', scene: SCENE_KEYS.Battle, encounter: 'chronolith', build: c3ChronolithReady },
  { id: 'c4_start', label: 'Bab IV · Benteng Penjaga', scene: SCENE_KEYS.World, build: c4FortressStart },
  { id: 'c4_varlgrim', label: 'Bab IV · Boss Varlgrim (Battle)', scene: SCENE_KEYS.Battle, encounter: 'varlgrim', build: c4VarlgrimReady },
  { id: 'c4_return', label: 'Bab IV · Aveloria Kembali', scene: SCENE_KEYS.World, build: c4AveloriaReturn },
  { id: 'ending', label: 'Ending · Tebing & Epilog', scene: SCENE_KEYS.Ending, endingReplay: true, build: endingStart },
];

export class DevModeService {
  godMode = false;
  /** R3: matikan random encounter di rumput tinggi (uji cerita tanpa gangguan battle liar). */
  noEncounters = false;

  toggleGodMode(): boolean {
    this.godMode = !this.godMode;
    return this.godMode;
  }

  buildPreset(id: string): { preset: DevPreset; data: GameStateData } {
    const preset = DEV_PRESETS.find(p => p.id === id);
    if (!preset) throw new Error(`Preset dev tidak dikenal: ${id}`);
    const data = validateGameStateData(preset.build());
    if (!data) throw new Error(`Preset dev tidak valid: ${id}`);
    return { preset, data };
  }

  healParty(gameState: GameState): boolean {
    const snap = gameState.snapshot();
    if (!snap) return false;
    const yaric = effectiveStats(snap, 'C01');
    snap.vitals = { hp: yaric.HP, mp: yaric.MP };
    if (snap.partyVitals) {
      for (const id of ['C02', 'C03'] as const) {
        if (!snap.partyVitals[id] || !snap.rpg.characters[id]) continue;
        const st = effectiveStats(snap, id);
        snap.partyVitals[id] = { hp: st.HP, mp: st.MP };
      }
    }
    gameState.load(snap);
    return true;
  }

  grantLevel(gameState: GameState): boolean {
    const snap = gameState.snapshot();
    if (!snap) return false;
    const lv = snap.rpg.characters.C01?.level ?? 1;
    if (lv >= MAX_LEVEL) return false;
    const nextThresh = LEVEL_THRESHOLDS[lv] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1]!;
    const needed = Math.max(1, nextThresh - (snap.rpg.characters.C01?.exp ?? 0));
    const res = applyReward(snap, { id: `dev.lv.${Date.now()}.${Math.random()}`, exp: needed, gold: 0 });
    gameState.load(res.data);
    return this.healParty(gameState);
  }

  grantSupplies(gameState: GameState): boolean {
    const snap = gameState.snapshot();
    if (!snap) return false;
    const res = applyReward(snap, { id: `dev.sup.${Date.now()}.${Math.random()}`, exp: 0, gold: 500, items: { potion: 5 } });
    gameState.load(res.data);
    return true;
  }
}
