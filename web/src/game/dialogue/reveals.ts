import type { CharacterId } from '../data/ids';

/**
 * R4 (G5/K13): baris tempat tokoh menyebut namanya di layar (naskah `R4_NASKAH_DRAFT.md` §1). Pemuat data dialog menempelkan
 * `reveals` ke baris ini; sejak baris itu label tokoh berhenti menjadi "???". Yaric (C01) dibuka di batu nama (C2-04, K12).
 */
export const REVEAL_LINES: Readonly<Record<string, CharacterId>> = {
  'C1-02-L011': 'C08', // "Aku Nambo."
  'C1-06-L013': 'C06', // "Aku Talric, kapten penjaga gerbang."
  'C1-07-L002': 'C05', // Talric: "Azie. Orang dari hutan."
  'C1-08-L006': 'C02', // "Velthia. Ya, ratunya."
  'C2-03-L005': 'C07', // "Zira. Semua orang di desa ini memanggilku begitu…"
  'C2-05-L010': 'C03', // "Torvan. Kamu?"
};

export const revealFor = (lineId: string): { reveals?: CharacterId } => (REVEAL_LINES[lineId] ? { reveals: REVEAL_LINES[lineId] } : {});
