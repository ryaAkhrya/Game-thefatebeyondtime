import type { GameStateData } from '../systems/GameState';
import type { StoryAction } from './Chapter1Story';
import { MOVE_REMINDER_FORTRESS, MOVE_REMINDER_GREETING, MOVE_REMINDER_NOTHING } from '../dialogue/moveReminderLines';
import { hasRelearnable } from '../rpg/moveReminder';

/** Id interactable NPC Pengingat Jurus (Aveloria Bab I–II dan perkemahan kurir Benteng Bab IV). */
export const MOVE_REMINDER_ID = 'move_reminder';

/** Aksi saat bicara dengan Pengingat Jurus: sapa lalu buka overlay bila ada jurus yang bisa diingat. */
export function moveReminderActions(data: GameStateData, place: 'aveloria' | 'fortress'): StoryAction[] {
  const intro: StoryAction[] = place === 'fortress' ? [{ type: 'dialogue', script: MOVE_REMINDER_FORTRESS }] : [];
  if (!hasRelearnable(data)) return [...intro, { type: 'dialogue', script: MOVE_REMINDER_NOTHING }];
  return [...intro, { type: 'dialogue', script: MOVE_REMINDER_GREETING }, { type: 'moveReminder' }];
}
