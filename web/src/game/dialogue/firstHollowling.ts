import type { DialogueLine, DialogueScript, ExpressionId } from './types';

// Verbatim from DIALOGUE_EVENTS.json (naskah R4 disetujui GD, 3 Des 2026).
function line(id: string, expression: ExpressionId, text: string, pauseMs: number): DialogueLine {
  return { type: 'line', id, speaker: 'C01', expression, text, pauseMs, kind: 'speech', source: 'DIALOGUE_EVENTS', portrait: `assets/characters/C01_Yaric/C01_EXPRESSION_${expression}.png` };
}
export const FIRST_HOLLOWLING_INTRO: DialogueScript = {
  id: 'C1-04-INTRO', nodes: [line('C1-04-L001', 'CONFUSED', 'Eh— apa itu?! Itu… hidup?', 550)],
};
export const FIRST_HOLLOWLING_VICTORY: DialogueScript = {
  id: 'C1-04-VICTORY', nodes: [line('C1-04-L002', 'SURPRISED', 'Aku… bisa bertarung?', 250), line('C1-04-L003', 'CONFUSED', 'Tanganku gerak duluan sebelum aku sempat mikir. Itu kabar baik, kan? …Kan?', 250)],
};
