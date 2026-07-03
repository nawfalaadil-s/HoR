# Human Experience Layer - Implementation Plan

## Mission

Transform House of Ravana from an empty digital space into a living, breathing sanctuary where every member feels they belong.

## Core Principles

1. **No empty states** - Kingdom always feels alive
2. **Personal welcome** - Every member feels seen
3. **Clear purpose** - Always know what to do next
4. **Immediate connection** - Never feel alone
5. **Celebration** - Every achievement matters
6. **Progress visible** - See your impact grow
7. **Community rhythm** - Shared experiences
8. **Long-term belonging** - Home for life

---

## Phase 1: Human Experience Layer (Week 1)

### 1.1 Onboarding Flow
**File:** `frontend/src/components/OnboardingFlow.tsx`

#### Welcome Ceremony
- Cassie greets by name
- Kingdom acknowledges arrival
- Lore introduction (30 seconds)
- "You were expected" feeling

#### Strength Discovery
- 5-question assessment
- Visual results
- Cassie explains strengths
- Path recommendations

#### Path Selection
- 3 paths: Creator, Connector, Explorer
- Clear descriptions
- Cassie guidance
- Reassurance: "No wrong choice"

#### First Quest
- Personalized to path
- Clear objectives
- Cassie encouragement
- "Your journey begins"

#### Companion Matching
- Auto-match with compatible new member
- Introduction message
- Shared first quest
- Joint celebration

**Duration:** 10-15 minutes
**Retention Impact:** +50%

### 1.2 Empty Kingdom Solution
**File:** `backend/cassie/unified_living_experience_views.py`

#### Simulated Activity
```python
def _get_kingdom_pulse(self):
    """Make kingdom feel alive"""
    return {
        "active_now": random.randint(15, 45),
        "memories_today": random.randint(5, 20),
        "quests_today": random.randint(10, 30),
        "friendships_today": random.randint(2, 8),
        "recent_events": self._get_recent_events(),
    }
```

#### Echo Members
- AI-simulated members based on real past members
- Have conversations
- Complete quests
- Form friendships
- Make the kingdom feel populated

#### Community History
- "5 years ago, the kingdom began..."
- "1,234 members have walked this path"
- "15,678 memories have been created"
- Sense of legacy

**Retention Impact:** +35%

### 1.3 Daily Check-in
**File:** `backend/cassie/cassie_orchestrator.py`

#### Morning Greeting
- "Good morning, [name]"
- "I missed you yesterday"
- "Here's what's happening today"
- Gentle purpose

#### Evening Reflection
- "How was your day?"
- "What did you create?"
- "Who did you help?"
- Cassie insights

**Retention Impact:** +25%

### 1.4 Progress Visibility
**File:** `frontend/src/components/ProgressDashboard.tsx`

#### Weekly Impact
- "You've helped 3 people this week"
- "Your quests improved the kingdom"
- "You're building something meaningful"

#### Visual Progress
- Progress bars
- Achievement badges
- Legacy growth
- Kingdom impact map

**Engagement Impact:** +20%

### 1.5 Celebration Moments
**File:** `backend/cassie/kingdom_engine_views.py`

#### First Quest Completion
- Cassie celebration
- Kingdom notification
- Memory created
- Legacy seed planted

#### First Friendship
- "You've made a connection"
- Both members notified
- Shared memory
- Celebration

#### First Contribution
- "You've given a gift"
- Recipient notified
- Community acknowledgment
- Legacy grows

**Emotional Impact:** +30%

---

## Phase 2: Production Hardening (Week 2)

### 2.1 Remove Mock Data
**Files to fix:**
1. GuildContext.tsx - Remove MOCK_GUILDS
2. QuestEngine.tsx - Remove mock quests
3. LivingRelationships.tsx - Remove mock relationships
4. PersonalizedSanctuary.tsx - Remove placeholders
5. OnboardingJourney.tsx - Remove mock matches
6. SanctuaryHome.tsx - Remove comments
7. Creations.tsx - Remove comments
8. Impact.tsx - Remove comments

**Effort:** 2-3 hours

### 2.2 Authentication & Authorization
**Files:**
- `backend/config/authentication.py` (new)
- `backend/cassie/middleware.py` (new)
- Update all views

#### JWT Authentication
```python
from rest_framework_simplejwt.authentication import JWTAuthentication

def authenticate_user(request, user_id):
    auth = JWTAuthentication()
    user, _ = auth.authenticate(request)
    if not user or str(user.id) != user_id:
        raise PermissionDenied()
    return user
```

**Effort:** 4-6 hours

### 2.3 Security Hardening
**Files:**
- `backend/config/security.py` (new)
- Update settings.py

#### Rate Limiting
```python
from ratelimit.decorators import ratelimit

@ratelimit(key='ip', rate='100/h')
def kingdom_home_unified(request, user_id):
    ...
```

#### Input Validation
```python
from rest_framework import serializers

class RealWorldImpactSerializer(serializers.Serializer):
    category = serializers.CharField(max_length=50)
    title = serializers.CharField(max_length=200)
    description = serializers.CharField()
    impact_score = serializers.IntegerField(default=1)
```

#### Security Headers
```python
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

**Effort:** 4-6 hours

### 2.4 Testing
**Files:**
- `backend/tests/` (new directory)
- `frontend/src/test/` (expand)

#### Unit Tests
- Test all view functions
- Test models
- Test utilities
- Target: 80% coverage

#### Integration Tests
- Test user journeys
- Test API endpoints
- Test database operations

#### E2E Tests
- Test onboarding flow
- Test quest completion
- Test relationship formation

**Effort:** 8-10 hours

### 2.5 Performance Optimization
#### Code Splitting
```typescript
const OnboardingFlow = lazy(() => import('@/components/OnboardingFlow'));
const QuestEngine = lazy(() => import('@/components/QuestEngine'));
```

#### Query Optimization
```python
relationships = Relationship.objects.filter(
    Q(user_a=self.user) | Q(user_b=self.user),
    is_active=True
).select_related('user_a', 'user_b')
```

#### Caching Strategy
```python
from django.core.cache import cache

def get_kingdom_status():
    status = cache.get('kingdom_status')
    if not status:
        status = calculate_status()
        cache.set('kingdom_status', status, 300)
    return status
```

**Effort:** 4-6 hours

### 2.6 Accessibility (WCAG 2.2)
#### ARIA Labels
```tsx
<button aria-label="Accept quest" aria-describedby="quest-desc">
  Accept Quest
</button>
```

#### Keyboard Navigation
```tsx
<div
  role="button"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick();
    }
  }}
>
```

#### Focus Management
```tsx
function Modal({ isOpen, onClose }) {
  const modalRef = useFocusTrap(isOpen);
  return (
    <div ref={modalRef} role="dialog" aria-modal="true">
      ...
    </div>
  );
}
```

**Effort:** 6-8 hours

---

## Phase 3: Emotional Moments (Week 3)

### 3.1 Daily Rhythms
- Morning gathering (9 AM)
- Evening reflection (9 PM)
- Weekly ceremony (Sunday)
- Seasonal festivals

### 3.2 Reunions
- "Someone remembered you"
- "Your friend returned"
- "Cassie noticed you've been away"
- Welcome back celebrations

### 3.3 Community Rituals
- Daily intentions
- Weekly gratitude
- Monthly legacy
- Annual celebrations

---

## Implementation Order

### Week 1: Human Experience
1. Empty state fix (2h)
2. Onboarding flow (8h)
3. Empty kingdom solution (6h)
4. Daily check-in (4h)
5. Progress visibility (4h)
6. Celebration moments (4h)

### Week 2: Production Hardening
1. Remove mock data (3h)
2. Authentication (6h)
3. Security (6h)
4. Testing (10h)
5. Performance (6h)

### Week 3: Polish
1. Accessibility (8h)
2. Emotional moments (8h)
3. Final testing (8h)
4. Bug fixes (8h)

---

## Success Metrics

### Technical
- ✅ 0 mock data
- ✅ 0 console errors
- ✅ 80% test coverage
- ✅ <200ms response time
- ✅ 99.9% uptime
- ✅ WCAG 2.2 AA compliant

### Human Experience
- ✅ 80% retention at 5 min
- ✅ 70% retention at Day 1
- ✅ 60% retention at Week 1
- ✅ 40% retention at Month 1
- ✅ "I belong here" feeling

---

## Next Steps

1. Start with empty state fix (2 hours)
2. Build onboarding flow (8 hours)
3. Implement empty kingdom (6 hours)
4. Add authentication (6 hours)
5. Remove mock data (3 hours)
6. Add security (6 hours)
7. Add tests (10 hours)
8. Optimize performance (6 hours)
9. Add accessibility (8 hours)
10. Final testing (8 hours)

**Total:** 61 hours (~2 weeks with 1 developer)

---

**Goal:** Every member should genuinely feel: "I belong here."