# Phase 3.1 — Discrepancy Log

## 1. Astrolabe Middle-Ring Orientation (RESOLVED)
- **File**: `06_vision_astrolabe_reference.png`
- **Original file**: `astrolabe_core_multiview_sheet_1798612718870.jpg`
- **Defect**: Middle Warm Bone ceramic ring rendered coplanar with the outer brushed-pewter ring (**FAIL**).
- **Correction**: Regenerated `06_vision_astrolabe_reference.png` from `astrolabe_core_4view_sheet_1798613245057.jpg` (preserving `01`–`05` untouched) and updated `contact_sheet.png`.
- **Verification**: Full-res inspection confirms the middle Warm Bone ring is visibly tilted on horizontal dark graphite pivots across Front, Side, Rear, and 3/4 views.
- **Minor residual note**: Side view shows ~30° from horizontal (~60° from vertical) and two small inner pins stop slightly short of the core in the 3/4 view (refinement pass hit `HTTP 503 UNAVAILABLE` on `gemini-nano-banana-3`); exact 30° angle and pin contact are governed by the Phase 2.2.1 specification for Phase 4 Blender modelling.

## 2. Orthographic Perspective & Reference Scope Notes
- `03_vision_keystone_reference.png` & `04_vision_conduit_pillars_reference.png`: Left elevation views exhibit slight perspective rather than strictly flat orthographic projections. Authoritative dimensions are governed by the Phase 2.2.1 specification, not pixel measurement.
- `05_vision_seal_petal_reference.png`: Static sheet confirms tapered silhouette and bottom hinge knuckle; runtime collision-free unfolding (`+0.36 → -1.35 rad`) remains gated on Phase 4 Blender export and Three.js verification.
