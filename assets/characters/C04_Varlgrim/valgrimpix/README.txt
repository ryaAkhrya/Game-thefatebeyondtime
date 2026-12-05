VALGRIM — RIGHT-FACING BATTLE SPRITE REFERENCE PACK

ORIENTATION: RIGHT (screen-right).

Contents:
- 00_ORIGINAL_GENERATED_SHEET.png: original generated composite sheet.
- 00_FULL_OVERVIEW_2X.png: full sheet enlarged 2x with nearest-neighbor scaling.
- *_STRIP_4X.png: close-up animation-band references enlarged 4x with nearest-neighbor scaling.
- *_FRAME_CROPS/*_6X.png: approximate equal-width visual crops enlarged 6x. These are for inspecting pose details, NOT guaranteed exact frame extraction or runtime-ready atlas cells.
- MANIFEST.json: crop coordinates and orientation metadata.

Important for implementation:
1. Valgrim faces RIGHT (screen-right). Preserve this orientation; do not flip horizontally.
2. His weapon is the crooked wooden staff from the character reference.
3. His signature magic is frightening meteor/fire magic.
4. Use the original generated sheet and animation strips to understand sequence context. Use individual visual crops only for close inspection.
5. All enlarged images use Nearest Neighbor; no smoothing was applied.
6. The source is an AI-generated composite reference, not a clean production spritesheet. Do not assume exact frame boundaries, identical frame sizes, transparent backgrounds, or export-ready alpha. Rebuild/clean frames carefully and verify alignment before importing into the game.
