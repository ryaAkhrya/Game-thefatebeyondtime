import { BattleSession } from '../../src/game/combat/BattleSession';

/**
 * R2: BattleSession di game memakai RNG ber-seed acak (kena/meleset/kritis, AI kroco). Tes unit memakai RNG tetap 0.5
 * agar hasil dapat diulang: selalu kena, tidak pernah kritis, kroco memakai serangan biasa ke anggota pertama.
 * Tes yang menguji seed sendiri memberi `seed` eksplisit (seed mengalahkan override ini).
 */
BattleSession.defaultRandom = () => 0.5;
