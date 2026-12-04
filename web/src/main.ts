import { movesUpTo } from './game/rpg/moves';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-400-italic.css';
import '@fontsource/source-sans-3/latin-600.css';
import './ui/styles/page.css';
import Phaser from 'phaser';
import { GAME_TITLE } from './game/config/constants';
import { SCENE_KEYS } from './game/data/ids';
import { createGameConfig } from './game/config/createGameConfig';
import { InputManager } from './game/core/InputManager';
import { AssetRegistry } from './game/systems/AssetRegistry';
import { AudioManager, type SoundBackend } from './game/systems/AudioManager';
import { DisplayController, layoutForWindow, registerDisplay } from './game/systems/DisplayController';
import { Effects } from './game/systems/Effects';
import { FullscreenController } from './game/systems/FullscreenController';
import { GameState } from './game/systems/GameState';
import { SaveRepository } from './game/systems/SaveRepository';
import { SceneRouter } from './game/systems/SceneRouter';
import { registerServices, type Services } from './game/systems/Services';
import { SettingsRepository } from './game/systems/SettingsRepository';
import { probeStorage } from './game/systems/StorageAdapter';
import { SaveCoordinator } from './game/systems/SaveCoordinator';
import { DevModeService, DEV_PRESETS } from './game/systems/DevMode';
import { effectiveStats, applyReward, baseStatsAt } from './game/rpg/progression';
import { HOLLOWLING_REWARD } from './game/rpg/definitions';
import { CHRONOLITH_REWARD, OATHGUARD_REWARD, TEMPLE_MIXED_REWARD, BOSS_CHECKPOINT, BOSS_CHECKPOINT_FLAG, DUO_REWARD, FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, MOURNFANG_FLAG, MOURNFANG_REWARD, MOURNFANG_VICTORY_SEEN, VEYRATH_REWARD, type EncounterId } from './game/combat/encounters';
import { CITY_FLAG } from './game/story/aveloriaFlags';
import { C2, FOREST2_SPAWN, LIORA_SPAWN } from './game/story/chapter2Flags';
import { IDENTITY_FLAG } from './game/story/identity';
import { enterChapter3, enterChapter4, joinTorvan, joinVelthia, restChapter4Party, returnToAveloria } from './game/rpg/party';
import { C4 } from './game/story/chapter4Flags';
import { FORT } from './game/story/c4/fortressFlags';
import { AEGIS_TRIAL_REWARD, FORTRESS_COURT_REWARD, FORTRESS_GUARD_REWARD, FORTRESS_HALL_REWARD, FORTRESS_RIFT_REWARD, VARLGRIM_REWARD } from './game/rpg/chapter4Rewards';
import { FORTRESS_BATTLE_RETURN, FORTRESS_SPAWN } from './game/world/fortressMaps';
import { AVELORIA_C4_SPAWN } from './game/world/aveloriaC4';
import { C3 } from './game/story/chapter3Flags';
import { TEMPLE_BATTLE_RETURN, TEMPLE_FROM_FOREST } from './game/world/templeMaps';
import type { GameStateData } from './game/systems/GameState';
import { equip } from './game/rpg/actions';

/**
 * QA saja: bentuk "pemain yang wajar" memakai aksi RPG asli game (sama dengan menu Perlengkapan/Pohon Jurus): pakai zirah Benteng yang dimiliki
 * dan belanjakan semua poin jurus pada pasif yang dapat dibuka. Tidak mengubah angka apa pun di luar aturan permainan.
 */
function qaBuildData(data: GameStateData): GameStateData {
  let d = data;
  for (const [id, item] of [['C01', 'warden_plate'], ['C02', 'keeper_robe']] as const) {
    if ((d.items[item] ?? 0) > 0 && d.rpg.characters[id]) { const r = equip(d, 'armor', item, id); if (r.ok) d = r.data; }
  }
  // R2 (K8): poin jurus sudah dihapus; pasif dilebur ke stat level, jadi tidak ada yang perlu dibelanjakan.
  return d;
}

function boot(): void {
  document.title = GAME_TITLE;
  const root = document.getElementById('game-root');
  const guard = document.getElementById('desktop-guard');
  if (!root || !guard) throw new Error('index.html tidak memuat #game-root / #desktop-guard');

  // Storage: diprobe aman. null -> semua repository bekerja di memori + peringatan di UI.
  const storage = probeStorage();
  const settings = new SettingsRepository(storage);
  const saves = new SaveRepository(storage);
  const input = new InputManager(window);
  const fullscreen = new FullscreenController(document, root);
  // Keadaan fullscreen sebenarnya menang atas nilai tersimpan (browser butuh gesture untuk masuk).
  if (settings.get('fullscreen') !== fullscreen.isFullscreen) settings.set('fullscreen', fullscreen.isFullscreen);

  const layout = layoutForWindow(window, settings.get('screen_scale'));
  const game = new Phaser.Game(createGameConfig(root, layout));
  registerDisplay(game, layout);

  // Backend audio: tanpa file komposer tidak ada yang dimuat, jadi semua pemanggilan senyap.
  const backend: SoundBackend = {
    has: (key) => game.cache.audio.exists(key),
    playLoop: (key, volume, loop) => {
      game.sound.play(key, { volume, loop });
    },
    // SFX: volume per cue (gain) dan laju (rate) berlaku; BGM tidak melewati jalur ini.
    playSfx: (key, volume, rate) => {
      game.sound.play(key, { volume, rate });
    },
    stop: () => game.sound.stopAll(),
    setBgmVolume: (volume) => {
      for (const s of game.sound.getAllPlaying()) if (!s.key.startsWith('SFX_')) (s as Phaser.Sound.WebAudioSound).setVolume(volume);
    },
    setSfxVolume: volume => {
      // Hanya SFX yang sedang berbunyi dan belum punya gain per-cue; efek singkat selesai sendiri.
      for (const s of game.sound.getAllPlaying()) if (s.key.startsWith('SFX_') && !s.key.includes('#') && s.duration > 1) (s as Phaser.Sound.WebAudioSound).setVolume(volume);
    },
    resume: () => {
      const ctx = (game.sound as Phaser.Sound.WebAudioSoundManager).context;
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    },
  };
  const audio = new AudioManager(settings, backend, (m) => console.info(m));
  input.onFirstGesture(() => audio.unlock());

  const gameState = new GameState();
  const dev = new DevModeService();
  const services: Services = {
    storage,
    settings,
    saves,
    gameState,
    checkpoints: new SaveCoordinator(gameState, saves),
    input,
    audio,
    assets: new AssetRegistry(),
    fullscreen,
    router: new SceneRouter(),
    effects: new Effects(settings),
    dev,
  };
  registerServices(game, services);

  input.onDevHotkey(() => {
    const overlays = services.router.debug().overlays;
    if (overlays.at(-1) === SCENE_KEYS.DevMenu) {
      const devScene = game.scene.getScene(SCENE_KEYS.DevMenu) as import('./game/scenes/DevMenuScene').DevMenuScene;
      devScene.close();
      return;
    }
    if (overlays.length > 0) {
      const topOverlay = overlays.at(-1)!;
      const s = game.scene.getScene(topOverlay);
      if (s) services.router.openOverlay(s, SCENE_KEYS.DevMenu);
      return;
    }
    const primary = [SCENE_KEYS.Battle, SCENE_KEYS.World, SCENE_KEYS.Ending, SCENE_KEYS.Title].find(k => game.scene.isActive(k));
    if (primary) services.router.openOverlay(game.scene.getScene(primary), SCENE_KEYS.DevMenu);
  });

  game.events.once(Phaser.Core.Events.READY, () => {
    new DisplayController(window, game, guard, settings, input);
  });

  const visibleScenes = (): string[] => game.scene.getScenes(false)
    .filter(s => s.sys.settings.visible && (s.sys.isActive() || s.sys.isPaused())).map(s => s.scene.key);
  // Read-only diagnostic snapshots for browser QA; no renderer objects enter serialized gameplay state.
  (window as unknown as { __tfbt?: unknown }).__tfbt = {
    activeScenes: () => game.scene.getScenes(true).map((s) => s.scene.key),
    sceneStatus: (key: string) => (game.scene.getScene(key) as Phaser.Scene | null)?.sys.settings.status ?? null,
    visibleScenes,
    endingResources: () => ({ textures: game.textures.getTextureKeys().filter(k => k.startsWith('ending-art-')).length, photos: game.textures.getTextureKeys().filter(k => k.startsWith('ending-private-')).length, inputLayers: input.layerCount }),
    ending: () => (game.scene.isActive(SCENE_KEYS.Ending) || game.scene.isPaused(SCENE_KEYS.Ending) ? (game.scene.getScene(SCENE_KEYS.Ending) as import('./game/scenes/EndingScene').EndingScene).debugState() : null),
    inputLayer: () => input.topLayerId,
    settings: () => settings.snapshot(),
    battle: () => (game.scene.isActive('BattleScene') || game.scene.isPaused('BattleScene') ? (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).debugState() : null),
    persistent: () => settings.isPersistent,
    state: () => gameState.snapshot(),
    stats: () => gameState.isActive ? effectiveStats(gameState.snapshot()!) : null,
    saveStatus: () => ({ safe: services.checkpoints.isSafe, pending: services.checkpoints.hasPendingAutosave, message: services.checkpoints.lastMessage }),
    interior: () => (game.scene.isActive('InteriorScene') ? (game.scene.getScene('InteriorScene') as import('./game/scenes/InteriorScene').InteriorScene).debugState() : null),
    shop: () => game.scene.isActive('ShopScene') ? (game.scene.getScene('ShopScene') as import('./game/scenes/ShopScene').ShopScene).debugState() : null,
    /** R9: sprite warga beratlas town_residents di World/Interior (diagnostik baca-saja). */
    residents: () => ['WorldScene', 'InteriorScene'].filter(k => game.scene.isActive(k)).flatMap(k => (game.scene.getScene(k) as Phaser.Scene).children.list
      .filter((o): o is Phaser.GameObjects.Sprite => (o as Phaser.GameObjects.Sprite).texture?.key === 'town_residents')
      .map(o => ({ scene: k, x: Math.round(o.x), y: Math.round(o.y), frame: String(o.frame.name), visible: o.visible }))),
    world: () => (game.scene.isActive('WorldScene') || game.scene.isPaused('WorldScene') ? (game.scene.getScene('WorldScene') as import('./game/scenes/WorldScene').WorldScene).debugState() : null),
    qa: new URLSearchParams(location.search).has('qa')
      ? {
        teleport: (x: number, y: number) => (game.scene.getScene('WorldScene') as import('./game/scenes/WorldScene').WorldScene).qaTeleport(x, y),
        // R3 sisa: autopilot playthrough (hanya baca; berjalan tetap dengan tombol)
        grid: (cell = 8) => (game.scene.getScene('WorldScene') as import('./game/scenes/WorldScene').WorldScene).qaGrid(cell),
        mapInfo: () => (game.scene.getScene('WorldScene') as import('./game/scenes/WorldScene').WorldScene).qaMap(),
        encounter: () => {
          services.checkpoints.reset();
          services.gameState.startNewGame();
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed']) services.gameState.setFlag(flag);
          services.gameState.setPosition(832, 100, 'down', 'forest_1');
          services.gameState.addItem('potion', 1);
          services.gameState.setFlag('reward.c1_chest_potion.claimed');
          game.scene.getScene('TitleScene').scene.start('BattleScene');
        },
        /** Hutan 1 sesudah jalur berulang, 160 px di selatan pemicu Hollowling (untuk uji trigger pada kecepatan lari). */
        forest1Late: () => {
          services.checkpoints.reset();
          services.gameState.startNewGame();
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed']) services.gameState.setFlag(flag);
          services.gameState.setPosition(832, 280, 'up', 'forest_1');
          services.gameState.addItem('potion', 1);
          services.gameState.setFlag('reward.c1_chest_potion.claimed');
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        /** R5c (F6): Bab II pulang (Torvan + fragmen) di Jalan Barat dekat gerobak bandit. */
        banditEvent: () => {
          services.checkpoints.reset();
          const d = DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build();
          for (const f of ['boss.veyrath', 'c2.veyrath_seen', 'c2.fragment_a', 'story.c2_fragments']) d.flags[f] = true;
          d.area = 'west_road'; d.position = { x: 1330, y: 500, facing: 'right' };
          services.gameState.load(d);
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        /** R5c (K5): langsung ke battle tertentu (mis. wild_m01e) dengan party Bab II pulang. */
        battleR5c: (encounter: string) => {
          services.checkpoints.reset();
          const d = DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build();
          d.area = 'west_road'; d.position = { x: 1330, y: 500, facing: 'right' };
          services.gameState.load(d);
          game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter });
        },
        /** R5c (H2): pasang armor Yaric (uji tampilan pakaian; hanya ?qa=1). Barang ditambahkan dulu bila belum punya. */
        equipYaric: (id: string) => {
          const d = services.gameState.snapshot();
          if (!d) return 'no game';
          if (id !== 'travel_coat' && !d.items[id]) d.items[id] = 1;
          services.gameState.load(d);
          return services.gameState.apply(equip(services.gameState.snapshot()!, 'armor', id, 'C01'));
        },
        /** R5b: party Yaric+Torvan (Bab II, sesudah Torvan bergabung) di pos istirahat Jalan Barat — uji follower lari & duduk. */
        westRestParty: () => {
          services.checkpoints.reset();
          const data = DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build();
          data.area = 'west_road'; data.position = { x: 600, y: 480, facing: 'up' };
          services.gameState.load(data);
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        mournfang: () => {
          services.checkpoints.reset();
          const data = applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG]) data.flags[flag] = true;
          data.area = 'forest_edge'; data.position = { ...BOSS_CHECKPOINT }; data.items.potion = 1;
          services.gameState.load(data);
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        aveloria: () => {
          services.checkpoints.reset();
          const data = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN]) data.flags[flag] = true;
          data.area = 'forest_edge'; data.position = { x: 1312, y: 400, facing: 'right' };
          services.gameState.load(data);
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        chapter1Complete: () => {
          services.checkpoints.reset();
          const data = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG)]) data.flags[flag] = true;
          data.area = 'aveloria'; data.position = { x: 648, y: 552, facing: 'right' };
          services.gameState.load(data);
          game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        /** Battle Mournfang langsung (hanya QA, untuk tangkapan layar boss). */
        bossBattle: () => {
          services.checkpoints.reset();
          const data = applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG]) data.flags[flag] = true;
          data.area = 'forest_edge'; data.position = { ...BOSS_CHECKPOINT }; data.items.potion = 1;
          services.gameState.load(data);
          game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: 'mournfang' });
        },
        /** Bab II: 'liora' | 'forest2' | 'duo' (Torvan bergabung). Hanya QA. */
        chapter2: (stage: 'liora' | 'forest2' | 'duo', battle?: 'duo_tutorial' | 'veyrath' | 'forest2_patrol') => {
          services.checkpoints.reset();
          const data = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell]) data.flags[flag] = true;
          data.chapter = 'II';
          data.area = stage === 'liora' ? 'liora' : 'forest_2';
          data.position = stage === 'liora' ? { ...LIORA_SPAWN } : { ...FOREST2_SPAWN };
          if (stage !== 'liora') data.flags[C2.zira] = true;
          let next = data;
          if (stage === 'duo') { data.flags[C2.forest] = true; data.flags[IDENTITY_FLAG] = true; data.position = { x: 744, y: 544, facing: 'right' }; next = joinTorvan(data); if (battle === 'veyrath') { next.flags[C2.tutorial] = true; next.flags[C2.secondMarker] = true; } }
          services.gameState.load(next);
          if (battle) game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: battle });
          else game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        /**
         * Bab III (hanya QA): 'start' = Aveloria krisis setelah Bab II selesai; 'temple' = Yaric+Velthia di gerbang Kuil;
         * 'hall' = semua teka-teki selesai, gerbang terbuka, di depan aula Chronolith. `battle` langsung membuka battle.
         */
        chapter3: (stage: 'c2end' | 'start' | 'temple' | 'hall', battle?: EncounterId, hp?: Partial<Record<'C01' | 'C02', number>>) => {
          services.checkpoints.reset();
          let d: GameStateData = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          d.chapter = 'II'; d.area = 'forest_2';
          for (const f of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell, C2.zira, C2.forest, IDENTITY_FLAG]) d.flags[f] = true;
          d = joinTorvan(d);
          for (const f of [C2.secondMarker, C2.tutorial, C2.veyrath, C2.fragmentA, C2.fragments, C2.complete]) d.flags[f] = true;
          d = applyReward(applyReward(d, DUO_REWARD).data, VEYRATH_REWARD).data;
          d.items.potion = 3;
          if (stage === 'c2end') {
            d.chapter = 'II'; d.area = 'aveloria'; d.position = { x: 640, y: 616, facing: 'up' };
            services.gameState.load(d);
            game.scene.getScene('TitleScene').scene.start('WorldScene');
            return;
          }
          d = enterChapter3(d); d.area = 'aveloria'; d.position = { x: 640, y: 616, facing: 'up' };
          if (stage !== 'start') {
            d = joinVelthia(d);
            for (const f of [C3.crisisSeen, C3.azieDemand, C3.velthiaRefuses, C3.evacOrdered, C3.evacDone, C3.decision, C3.torvanStays, C3.departed, C3.templeEntered]) d.flags[f] = true;
            d.area = 'temple'; d.position = { ...TEMPLE_FROM_FOREST };
          }
          if (stage === 'hall') {
            for (const f of [C3.puzzleA, C3.puzzleB, C3.puzzleC, C3.gateOpen, C3.checkpoint]) d.flags[f] = true;
            d.position = { ...TEMPLE_BATTLE_RETURN.chronolith };
          }
          if (hp?.C01 !== undefined) d.vitals = { ...d.vitals, hp: hp.C01 };
          if (hp?.C02 !== undefined && d.partyVitals?.C02) d.partyVitals = { ...d.partyVitals, C02: { ...d.partyVitals.C02, hp: hp.C02 } };
          services.gameState.load(d);
          if (battle) { game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: battle }); }
          else game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        /**
         * Bab IV (hanya QA, build produksi publik tidak memuat hook ini): menyusun save Bab III selesai dengan hadiah nyata lalu maju ke tahap.
         * start | trial | checkpoint | boss | heart | echo | return. `battle` langsung membuka battle; `opts.hp/mp` mengubah vitals.
         */
        chapter4: (stage: 'c3end' | 'start' | 'trial' | 'checkpoint' | 'boss' | 'heart' | 'echo' | 'return' | 'camp' | 'complete', battle?: EncounterId, opts?: { hp?: Partial<Record<'C01' | 'C02', number>>; mp?: Partial<Record<'C01' | 'C02', number>>; endingPreview?: boolean; dragon?: boolean; bandit?: boolean }) => {
          services.checkpoints.reset();
          let d: GameStateData = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          d.chapter = 'II'; d.area = 'forest_2';
          for (const f of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell, C2.zira, C2.forest, IDENTITY_FLAG]) d.flags[f] = true;
          d = joinTorvan(d);
          for (const f of [C2.secondMarker, C2.tutorial, C2.veyrath, C2.fragmentA, C2.fragments, C2.complete]) d.flags[f] = true;
          d = applyReward(applyReward(d, DUO_REWARD).data, VEYRATH_REWARD).data;
          d = enterChapter3(d); d = joinVelthia(d);
          for (const f of [C3.crisisSeen, C3.azieDemand, C3.velthiaRefuses, C3.evacOrdered, C3.evacDone, C3.decision, C3.torvanStays, C3.departed, C3.templeEntered, C3.puzzleA, C3.puzzleB, C3.puzzleC, C3.gateOpen, C3.checkpoint, C3.chronolithIntroSeen]) d.flags[f] = true;
          d = applyReward(applyReward(d, OATHGUARD_REWARD).data, TEMPLE_MIXED_REWARD).data;
          for (const f of [C3.templeFight1, C3.templeFight2, C3.chronolith, C3.chronolithOutroSeen, C3.hiddenName, C3.promise, C3.complete]) d.flags[f] = true;
          d = applyReward(d, CHRONOLITH_REWARD).data;
          d.items.potion = 3;
          if (opts?.dragon) d.flags['r3.dragon_tamed'] = true; // R6 QA: naga Bab II sudah dijinakkan (U1)
          if (opts?.bandit) d.flags['r5c.bandit_done'] = true; // R6 QA: event bandit Bab II selesai (U2)
          d.area = 'temple'; d.position = { ...TEMPLE_BATTLE_RETURN.chronolith };
          if (stage === 'c3end') { services.gameState.load(d); game.scene.getScene('TitleScene').scene.start('WorldScene'); return; }
          d = enterChapter4(d); d.position = { ...FORTRESS_SPAWN };
          const order = ['c3end', 'start', 'trial', 'checkpoint', 'boss', 'heart', 'echo', 'return', 'camp', 'complete'] as const;
          const at = (name: (typeof order)[number]): boolean => order.indexOf(stage) >= order.indexOf(name);
          if (at('trial')) { d.flags[C4.entered] = true; d.flags[C4.aegisLearned] = true; d.position = { ...FORTRESS_BATTLE_RETURN.fortress_aegis_trial }; }
          if (at('checkpoint')) {
            for (const f of [C4.fightCourt, C4.fightHall, C4.fightGuard, C4.fightRift, C4.aegisTrial, FORT.sealsSolved, FORT.logRead, FORT.riftAligned, FORT.shortcutOpen, FORT.trialIntroSeen, FORT.trialDoneSeen, FORT.riftbornSeen, FORT.sealHintSeen, FORT.riftHintSeen, C4.reportA, C4.reportB]) d.flags[f] = true;
            for (const r of [FORTRESS_COURT_REWARD, FORTRESS_HALL_REWARD, FORTRESS_GUARD_REWARD, FORTRESS_RIFT_REWARD, AEGIS_TRIAL_REWARD]) d = applyReward(d, r).data;
            for (const f of [FORT.chestPotion, FORT.chestPlate, FORT.chestRobe]) d.flags[f] = true;
            d.items.warden_plate = 1; d.items.keeper_robe = 1;
            d = qaBuildData(d); // equivalen pemain yang membuka peti Benteng, memakai zirahnya, dan membelanjakan poin jurus
            d = restChapter4Party(d); d.flags[C4.checkpoint] = true; d.items.potion = 3; d.position = { ...FORTRESS_BATTLE_RETURN.varlgrim };
          }
          if (at('boss')) { d.flags[C4.confront] = true; d.flags[FORT.bossIntroSeen] = true; d.flags[FORT.heartApproachSeen] = true; }
          if (at('heart')) { d.flags[C4.varlgrim] = true; d.flags[C4.leanSeen] = true; d = applyReward(d, VARLGRIM_REWARD).data; }
          if (at('echo')) { for (const f of [C4.unlockYaric, C4.unlockVelthia, C4.heartOpen, C4.towerFallen, FORT.echoEntered]) d.flags[f] = true; }
          if (at('return')) {
            for (const f of [C4.memoryA, C4.memoryB, C4.oldMemory, C4.varlgrimTruth, C4.creatorReveal, C4.varlgrimStays, FORT.torvanLeft]) d.flags[f] = true;
            d = returnToAveloria(d, { ...AVELORIA_C4_SPAWN });
          }
          if (at('camp')) d.flags[C4.returnSeen] = true;
          if (stage === 'complete') d.flags[C4.complete] = true;
          if (opts?.hp?.C01 !== undefined) d.vitals = { ...d.vitals, hp: opts.hp.C01 };
          if (opts?.mp?.C01 !== undefined) d.vitals = { ...d.vitals, mp: opts.mp.C01 };
          if (d.partyVitals?.C02) d.partyVitals = { ...d.partyVitals, C02: { hp: opts?.hp?.C02 ?? d.partyVitals.C02.hp, mp: opts?.mp?.C02 ?? d.partyVitals.C02.mp } };
          services.gameState.load(d);
          if (opts?.endingPreview && import.meta.env.DEV) game.scene.getScene('TitleScene').scene.start(SCENE_KEYS.Ending, { replay: true });
          else if (battle) game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: battle });
          else game.scene.getScene('TitleScene').scene.start('WorldScene');
        },
        personalFrame: (memory: import('./game/ending/memorySchema').PersonalMemory, size: { width: number; height: number }, message?: import('./game/ending/memorySchema').AnniversaryContent['message']) => (game.scene.getScene(SCENE_KEYS.Ending) as import('./game/scenes/EndingScene').EndingScene).qaPersonalFrame(memory,size,message),
        titleStorageNotice: () => (game.scene.getScene(SCENE_KEYS.Title) as import('./game/scenes/TitleScene').TitleScene).qaStorageNotice(),
        /** QA: pakai zirah Benteng yang dimiliki dan belanjakan poin jurus (aksi RPG asli); kembalikan ringkasan. */
        build: () => {
          const d = qaBuildData(services.gameState.snapshot()!); services.gameState.load(d);
          const c = (id: string): unknown => ({ equipment: d.rpg.characters[id]?.equipment, moves: d.rpg.characters[id]?.moves, pending: d.rpg.characters[id]?.pendingMoves });
          return { C01: c('C01'), C02: c('C02') };
        },
        /** QA: ubah HP satu aktor battle (mis. Varlgrim ke 30% untuk menguji fase meteor tanpa memainkan seluruh pertarungan). */
        battleHp: (id: string, hp: number) => (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaPatchHp(id, hp),
        /** QA: pasang gauge Gema Takdir pada satu aktor battle untuk menguji cut-in Gema. */
        battleGema: (id: string, value = 100) =>
          (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaPatchGema(id, value),
        /** QA: pasang status pada satu aktor battle untuk menguji ikon status 7x7 tanpa mengubah RNG/mesin. */
        battleStatus: (id: string, statusId: import('./game/combat/BattleEngine').StatusId, turns = 3) =>
          (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaPatchStatus(id, statusId, turns),
        /** QA: picu popup battle untuk menguji animasi lompat-jatuh KRITIS!/MELESET/status. */
        battlePopup: (effect: import('./game/combat/BattleEngine').EffectResult, slot = 0) =>
          (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaTriggerPopup(effect, slot),
        /** QA: menangkan battle aktif secara instan untuk menuju struk MENANG & layar Jurus Baru. */
        /**
         * QA R2 (P2) NPC Pengingat Jurus: siapkan jurus terlupa pada save yang sedang jalan (tanpa restart scene).
         * 'free' = 1 jurus aktif + 1 terlupa (slot kosong); 'full' = 3 aktif + 1 terlupa (wajib pilih yang dilupakan).
         */
        reminderPrep: (charId: 'C01' | 'C02' | 'C03', mode: 'free' | 'full') => {
          const d = structuredClone(services.gameState.snapshot()!);
          const c = d.rpg.characters[charId]!;
          const all = movesUpTo(charId, c.level);
          const moves = mode === 'free' ? all.slice(0, 1) : all.slice(1, 4);
          const knownMoves = mode === 'free' ? all.slice(0, 2) : all.slice(0, 4);
          d.rpg.characters[charId] = { ...c, moves, knownMoves, pendingMoves: [] };
          services.gameState.load(d);
          return { level: c.level, moves, knownMoves };
        },
        moveReminder: () => (game.scene.isActive('MoveReminderScene') ? (game.scene.getScene('MoveReminderScene') as import('./game/scenes/MoveReminderScene').MoveReminderScene).debugState() : null),
        battleForceCrit: (on: boolean) =>
          (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaForceCrit(on),
        battleWin: () =>
          (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).devInstantWin(),
        /**
         * QA R2b Poin 5: battle nyata satu kemenangan sebelum jurus tertunda muncul (slot jurus penuh).
         * 'yaric_anon'  = Bab I solo, nama belum dikenal, C01 Lv6 -> Lv7 (Pecah Zirah) lawan Hollowling.
         * 'duo'         = Bab II duo, nama dikenal, C01 Lv6 -> Lv7 (Pecah Zirah) + Torvan Lv1 -> Lv2 (Getah Lengket).
         * 'torvan'      = Bab II duo, hanya Torvan yang dapat jurus tertunda.
         */
        newMoveBattle: (scenario: 'yaric_anon' | 'duo' | 'torvan' = 'duo') => {
          services.checkpoints.reset();
          const fullYaric = (d: GameStateData): void => {
            const c1 = d.rpg.characters.C01!;
            const moves = ['ground_slam', 'tebas_kembar', 'tangkis_balik'];
            d.rpg.characters.C01 = { ...c1, level: 6, exp: 388, baseStats: baseStatsAt(6), moves: [...moves], knownMoves: [...moves], pendingMoves: [] };
          };
          if (scenario === 'yaric_anon') {
            const d = services.gameState.startNewGame();
            for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed']) d.flags[flag] = true;
            d.position = { x: 832, y: 100, facing: 'down' };
            fullYaric(d);
            services.gameState.load(d);
            game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: 'hollowling' });
            return;
          }
          const data = applyReward(applyReward(services.gameState.startNewGame(), HOLLOWLING_REWARD).data, MOURNFANG_REWARD).data;
          for (const flag of ['c1.intro_seen', 'story.c1_awake', 'story.c1_nambo', 'story.c1_loop', 'c1.loop_noticed', 'c1.hollowling_victory_seen', FIRST_HOLLOWLING_FLAG, FOREST_EDGE_FLAG, BOSS_CHECKPOINT_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell, C2.zira, C2.forest, IDENTITY_FLAG]) data.flags[flag] = true;
          data.chapter = 'II'; data.area = 'forest_2'; data.position = { x: 744, y: 544, facing: 'right' };
          const next = joinTorvan(data);
          if (scenario === 'duo') fullYaric(next);
          services.gameState.load(next);
          game.scene.getScene('TitleScene').scene.start('BattleScene', { encounter: 'duo_tutorial' });
        },
        /** Uji transisi besar tanpa battle: tutup layar dengan kategori tertentu, lalu `revealTransition`. */
        coverTransition: (kind: 'normal' | 'scripted' | 'boss' | 'temporal' | 'final' | 'return', label?: string) => (game.scene.getScene('TransitionScene') as import('./game/scenes/TransitionScene').TransitionScene).cover(kind, label).then(() => true),
        openSliceEnd: () => services.router.openOverlay(game.scene.getScene('WorldScene'), 'SliceEndScene'),
        revealTransition: () => (game.scene.getScene('TransitionScene') as import('./game/scenes/TransitionScene').TransitionScene).reveal().then(() => true),
        shop: () => {
          const data = services.gameState.startNewGame(); data.rpg.gold = 48;
          data.items.qa_staff = 1; data.items.qa_key = 1;
          services.gameState.load(data);
          services.router.openOverlay(game.scene.getScene('TitleScene'), 'ShopScene', { shop: { id: 'qa_supply', name: 'Toko Uji', stock: { potion: 3, travel_coat: 1, qa_staff: 1 } } });
        },
      }
      : undefined,
    focus: () => game.registry.get('debug.focus') as string | undefined,
    layoutIssues: () => {
      // Semua Text pada scene aktif harus berada di dalam kanvas dan tidak saling menimpa. Dunia (kamera bergulir) dilewati;
      // satuan = piksel kanvas (= piksel perangkat). Toleransi tumpang-tindih mengikuti skala UI.
      const issues: string[] = [];
      const layout = game.registry.get('display') as { pixelWidth: number; pixelHeight: number; uiScale: number };
      const s = layout.uiScale;
      const overlays: Record<string, string> = { pause: SCENE_KEYS.Pause, settings: SCENE_KEYS.Settings, 'save-load': SCENE_KEYS.SaveLoad,
        'rpg-menu': SCENE_KEYS.RpgMenu, shop: SCENE_KEYS.Shop, 'slice-end': SCENE_KEYS.SliceEnd, journal: SCENE_KEYS.Journal, controls: SCENE_KEYS.Controls };
      const expectedTop = overlays[input.topLayerId ?? ''];
      if (expectedTop && visibleScenes().at(-1) !== expectedTop) issues.push(`${expectedTop}: overlay tertutup scene lain`);
      for (const scene of game.scene.getScenes(true)) {
        if (scene.scene.key === 'WorldScene') continue; // world coordinates use a scrolling camera
        const texts = scene.children.list.filter(
          (o): o is Phaser.GameObjects.Text => o instanceof Phaser.GameObjects.Text && o.visible && o.text.length > 0 && o.alpha > 0.2,
        );
        const rects = texts.map((t) => ({ t, b: t.getBounds() }));
        for (const { t, b } of rects) {
          if (b.left < -1 || b.top < -1 || b.right > layout.pixelWidth + 1 || b.bottom > layout.pixelHeight + 1) {
            issues.push(`${scene.scene.key}: di luar layar "${t.text.slice(0, 24)}" [${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}]`);
          }
        }
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i]!;
            const c = rects[j]!;
            if (a.t.depth !== c.t.depth) continue;
            const ox = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left);
            const oy = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top);
            if (ox > 2 * s && oy > 6 * s) issues.push(`${scene.scene.key}: tumpang tindih "${a.t.text.slice(0, 18)}" x "${c.t.text.slice(0, 18)}"`);
          }
        }
      }
      return issues;
    },
    display: () => game.registry.get('display'),
    router: () => services.router.debug(),
    transition: () => (game.scene.getScene('TransitionScene') as import('./game/scenes/TransitionScene').TransitionScene | null)?.debug() ?? null,
    audio: () => services.audio.debug(),
    battleProbe: (id: string) => (game.scene.isActive('BattleScene') ? (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaProbe(id) : null),
    battleHide: (id: string, hidden: boolean) => { if (game.scene.isActive('BattleScene')) (game.scene.getScene('BattleScene') as import('./game/scenes/BattleScene').BattleScene).qaHide(id, hidden); },
    /** Kotak piksel buram (alpha > 0) sebuah frame spritesheet pada tekstur yang BENAR-BENAR dimuat browser. */
    frameBounds: (key: string, index: number, fw = 32, fh = 48) => {
      const img = game.textures.get(key).getSourceImage() as HTMLImageElement;
      const cols = Math.floor(img.width / fw);
      const c = document.createElement('canvas'); c.width = fw; c.height = fh;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, (index % cols) * fw, Math.floor(index / cols) * fh, fw, fh, 0, 0, fw, fh);
      const d = ctx.getImageData(0, 0, fw, fh).data;
      let top = fh, bottom = -1, left = fw, right = -1;
      let topRowWidth = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (d[(y * fw + x) * 4 + 3]! > 0) { top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
      if (bottom >= 0) for (let x = 0; x < fw; x++) if (d[(top * fw + x) * 4 + 3]! > 0) topRowWidth++;
      return { top, bottom, left, right, height: bottom - top + 1, topRowWidth, src: img.src };
    },
    /** Teks yang sedang terlihat pada sebuah scene (termasuk di dalam container). Hanya diagnostik QA. */
    sceneTexts: (key: string): string[] => {
      const out: string[] = [];
      const visit = (o: Phaser.GameObjects.GameObject): void => {
        if (o instanceof Phaser.GameObjects.Text) { if (o.visible && o.text.length > 0 && o.alpha > 0.05) out.push(o.text); return; }
        if (o instanceof Phaser.GameObjects.Container) { if (o.visible) o.list.forEach(visit); }
      };
      if (game.scene.isActive(key) || game.scene.isPaused(key)) game.scene.getScene(key).children.list.forEach(visit);
      return out;
    },
    sceneTextBounds: (key: string, value: string): object | null => {
      const scene=game.scene.getScene(key);
      const text=scene.children.list.find(o=>o instanceof Phaser.GameObjects.Text&&o.text===value) as Phaser.GameObjects.Text|undefined;
      return text ? { ...text.getBounds(), canvasWidth:game.canvas.width, canvasHeight:game.canvas.height } : null;
    },
    canvasCss: () => ({ w: game.canvas.clientWidth, h: game.canvas.clientHeight }),
  };
}

boot();
