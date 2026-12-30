# Phase 3 — Visual Reference Generation Manifest

- **Project**: House of Ravana (`V:\KIR\HoR`)
- **Direction**: Folded Monolith + Carved Crown Landing (Monolith & Ivory)
- **Tool / Model**: `image-generator` subagent (Nano Banana / `gemini-nano-banana-3`)
- **Generation Date**: `2026-12-30`
- **Verified Dimensions**: `1344 × 756` px (PNG, converted losslessly from generated studio sheets)

## Assets

1. **`01_vision_foundation_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Isolated two-tier stepped octagonal obsidian stone foundation plinth (`#141417`, `#1B1B1F`), 45° chamfered edges, thin brushed-graphite (`#9E9A95`) perimeter trim ring, front-left hexagonal stone pedestal, front-right octagonal stone dais, 4 views (Front, Side, Rear, 3/4) on `#2A2A2E` studio background.
   - *Rejected attempts*: None.
   - *Known limitations*: None.

2. **`02_vision_monolith_folded_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Isolated Folded Monolith — three interlocking beveled obsidian ceramic slabs, Warm Bone (`#F4EFE6`) internal bevel planes, brushed graphite joints, recessed front vertical/horizontal channel with restrained crimson (`#A81830`) seam, empty flat recessed hexagonal top socket, 4 views on `#2A2A2E`.
   - *Rejected attempts*: None.
   - *Known limitations*: None.

3. **`03_vision_keystone_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Isolated Keystone Relic — Warm Bone (`#F4EFE6`) faceted tapered prism top, wider flat-bottomed brushed graphite (`#9E9A95`) seating collar with restrained crimson (`#A81830`) inlay seam, narrower hexagonal insertion tenon below, 4 views on `#2A2A2E`.
   - *Rejected attempts*: 1 refinement pass (aimed at flatter orthographic left views + lower 3/4 collar underside angle) failed with `HTTP 503 UNAVAILABLE: No capacity available for model gemini-nano-banana-3`.
   - *Known limitations*: Three left views show slight perspective rather than flat orthographic elevations; tenon/collar proportion and materials are clear for Blender modelling.

4. **`04_vision_conduit_pillars_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Paired Conduit Pillars — tapered 6-sided matte obsidian column with stepped lower collar + brushed graphite cradle (left), slender 4-sided chamfered obsidian obelisk with vertical recessed flute + matching graphite cradle (right), 4 views on `#2A2A2E`.
   - *Rejected attempts*: 1 refinement pass failed with `HTTP 503 UNAVAILABLE`.
   - *Known limitations*: Minor perspective on left views; Warm Bone trim is subtle, easily calibrated in Blender PBR materials.

5. **`05_vision_seal_petal_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Single isolated Seal Petal — triangular-tapered dark obsidian shield plate with central brushed-graphite spine ridge, 45° chamfers, beveled inner face, cylindrical bottom-inner hinge knuckle, 4 views on `#2A2A2E`.
   - *Rejected attempts*: 1 refinement pass failed with `HTTP 503 UNAVAILABLE`.
   - *Known limitations*: None for modelling clarity; exact `h = 0.45` and `halfW(h) <= 0.153 * (1 - h / 0.45)` taper enforced in Blender during Phase 4.

6. **`06_vision_astrolabe_reference.png`** (`1344 × 756`)
   - *Prompt summary*: Isolated Astrolabe Core — outer brushed-pewter ring with cardinal notches, middle Warm Bone (`#F4EFE6`) ceramic ring on dark graphite mechanical pivots, inner suspended faceted core with restrained crimson (`#A81830`) inlay, 4 views on `#2A2A2E`.
   - *Rejected attempts*: 1 refinement pass (aimed at 30° middle-ring tilt) failed with `HTTP 503 UNAVAILABLE`.
   - *Known limitations*: Middle ring rendered coplanar rather than tilted 30°; tilt will be applied cleanly in Blender during Phase 4.
