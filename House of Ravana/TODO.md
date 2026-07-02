# TODO — Living Experience Engine

## 1) Understand current backend/frontend wiring
- [ ] Inventory existing Cassie endpoints, frontend API services, and UI entry points (Home/Dashboard/Cassie/Relationships/Pathfinding).

## 2) Living Quest Engine backend (models/services/jobs)
- [ ] Add missing quest-related models/services if not already present (QuestTemplate, UserQuest, QuestCompletion, GhostModeSession/Preference, etc.).
- [ ] Implement quest generation service:
  - [ ] Inputs: personality/strengths/interests/emotional state, relationship history, kingdom season/world events, previous quests, community needs.
  - [ ] Constraints: uniqueness + non-repetition (cooldown), member-specific output.
- [ ] Implement scheduled quest assignment (offline progression):
  - [ ] Create/refresh quests for returning members based on last visit / schedule.
  - [ ] Ensure quests progress/expire consistently.

## 3) Living Experience API (single aggregation endpoint)
- [ ] Create new endpoint e.g. `GET /api/cassie/living-experience/<user_id>` (or similar routing consistent with existing urls).
- [ ] Response payload composition (single call):
  - [ ] Cassie memories (recent + upcoming anniversaries/milestones)
  - [ ] Relationship updates + reunion suggestions
  - [ ] Kingdom changes (season, world events, world states)
  - [ ] Personalized quest list (daily purpose)
  - [ ] Personalized recommendations using existing memory + relationship + kingdom signals
  - [ ] Returning member summary ("what changed while away")
- [ ] Add any minimal helper serializers for typing and consistency.

## 4) Offline Kingdom Evolution jobs
- [ ] Implement scheduled jobs that mutate the Kingdom world while members are offline:
  - [ ] Advance season progression + state changes
  - [ ] Activate/complete world events
  - [ ] Produce discoveries/unlocks
  - [ ] Trigger relationship milestones / community rituals (if data exists)

## 5) Frontend integration (minimize API calls)
- [ ] Add a single frontend API client for Living Experience.
- [ ] Update Home/Kingdom Console/Cassie/Relationships/Pathfinding screens to consume the new payload.
- [ ] Replace placeholder/mock quests and recommendations.
- [ ] Ensure Ghost Mode affects which parts of the aggregated payload are rendered.

## 6) QA / Production readiness
- [ ] Run migrations.
- [ ] Run frontend type-check + production build.
- [ ] Run backend unit/integration tests.
- [ ] Document endpoints and response shape.

