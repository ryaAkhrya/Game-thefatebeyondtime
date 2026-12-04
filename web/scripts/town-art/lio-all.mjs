import * as S from './lio-sprites.mjs';
import * as P from './lio-props.mjs';
import { lioR5dFrames } from './lio-r5d.mjs';
export function lioraFrames() {
  return [S.lioHouseNW(), S.lioHouseNE(), S.lioHouseSW(), S.lioHouseSE(), S.lioWorkshop(), P.lioRackA(), P.lioRackB(), P.lioWell(), P.lioCart(), P.lioWoodpile(), P.lioBarrel(false), P.lioBarrel(true), P.lioHay(), P.lioTrough(), P.lioFence(), P.lioWashline(), P.lioGardenA(), P.lioGardenB(), P.lioLinden(), P.lioApple(), P.lioFir(), P.lioBush(), P.lioFern(), P.lioGate(), P.lioSignpost(), P.lioChair(), P.lioStoryPost(), P.lioLantern(), P.lioBench(), P.lioChop(), P.lioPlanks(), ...lioR5dFrames()];
}
