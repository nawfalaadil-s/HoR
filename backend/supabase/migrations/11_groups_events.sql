-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════════════════
-- 11_GROUPS_EVENTS.sql
-- Groups & Events System with safe table dropping
-- ═══════════════════════════════════════════════════════════════════════

-- ============================================================================
-- SECTION 1: DROP EXISTING TABLES (if they exist)
-- ============================================================================

-- Drop tables in correct order (child tables first, then parent tables)
DROP TABLE IF EXISTS public.event_attendees CASCADE;
DROP TABLE IF EXISTS public.events CASCADE;
DROP TABLE IF EXISTS public.group_members CASCADE;
DROP TABLE IF EXISTS public.groups CASCADE;

-- ============================================================================
-- SECTION 2: CREATE GROUPS TABLE
-- ============================================================================

CREATE TABLE public.groups (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id       UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  description    TEXT,
  cover_url      TEXT,
  is_private     BOOLEAN DEFAULT false,
  members_count  INTEGER DEFAULT 1,
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- SECTION 3: CREATE GROUP MEMBERS TABLE
-- ============================================================================

CREATE TABLE public.group_members (
  group_id       UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id        UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role           TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')) DEFAULT 'member',
  joined_at      TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

-- ============================================================================
-- SECTION 4: CREATE EVENTS TABLE
-- ============================================================================

CREATE TABLE public.events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id          UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  group_id         UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  cover_url        TEXT,
  location         TEXT,
  starts_at        TIMESTAMPTZ NOT NULL,
  ends_at          TIMESTAMPTZ,
  is_online        BOOLEAN DEFAULT false,
  is_private       BOOLEAN DEFAULT false,
  attendees_count  INTEGER DEFAULT 0,
  max_attendees    INTEGER,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- SECTION 5: CREATE EVENT ATTENDEES TABLE
-- ============================================================================

CREATE TABLE public.event_attendees (
  event_id         UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status           TEXT NOT NULL CHECK (status IN ('going', 'maybe', 'not_going')) DEFAULT 'going',
  joined_at        TIMESTAMPTZ DEFAULT now(),
  checked_in_at    TIMESTAMPTZ,
  PRIMARY KEY (event_id, user_id)
);

-- ============================================================================
-- SECTION 6: CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

-- Groups indexes
CREATE INDEX IF NOT EXISTS idx_groups_owner ON public.groups(owner_id);
CREATE INDEX IF NOT EXISTS idx_groups_name ON public.groups(name);
CREATE INDEX IF NOT EXISTS idx_groups_created ON public.groups(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_groups_private ON public.groups(is_private);

-- Group members indexes
CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_role ON public.group_members(role);

-- Events indexes
CREATE INDEX IF NOT EXISTS idx_events_host ON public.events(host_id);
CREATE INDEX IF NOT EXISTS idx_events_group ON public.events(group_id);
CREATE INDEX IF NOT EXISTS idx_events_starts ON public.events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_dates ON public.events(starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_events_online ON public.events(is_online);
CREATE INDEX IF NOT EXISTS idx_events_private ON public.events(is_private);

-- Event attendees indexes
CREATE INDEX IF NOT EXISTS idx_event_attendees_event ON public.event_attendees(event_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_user ON public.event_attendees(user_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_status ON public.event_attendees(status);

-- ============================================================================
-- SECTION 7: ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SECTION 7.1: GROUPS POLICIES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public groups viewable by all" ON public.groups;
DROP POLICY IF EXISTS "Members can view private groups" ON public.groups;
DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.groups;
DROP POLICY IF EXISTS "Owners and admins can update groups" ON public.groups;
DROP POLICY IF EXISTS "Owners can delete groups" ON public.groups;

-- View public groups
CREATE POLICY "Public groups viewable by all"
  ON public.groups FOR SELECT
  USING (is_private = false);

-- Members can view private groups
CREATE POLICY "Members can view private groups"
  ON public.groups FOR SELECT
  USING (
    is_private = true AND
    EXISTS (
      SELECT 1 FROM public.group_members gm 
      WHERE gm.group_id = id AND gm.user_id = auth.uid()
    )
  );

-- Create groups
CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- Update groups (owners and admins only)
CREATE POLICY "Owners and admins can update groups"
  ON public.groups FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = id 
        AND gm.user_id = auth.uid() 
        AND gm.role IN ('owner', 'admin')
    )
  );

-- Delete groups (owners only)
CREATE POLICY "Owners can delete groups"
  ON public.groups FOR DELETE
  USING (auth.uid() = owner_id);

-- ============================================================================
-- SECTION 7.2: GROUP MEMBERS POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Group members viewable" ON public.group_members;
DROP POLICY IF EXISTS "Users can join groups" ON public.group_members;
DROP POLICY IF EXISTS "Users can leave groups" ON public.group_members;
DROP POLICY IF EXISTS "Admins can manage members" ON public.group_members;

-- View group members (anyone can see members of public groups)
CREATE POLICY "Group members viewable"
  ON public.group_members FOR SELECT
  USING (true);

-- Join groups
CREATE POLICY "Users can join groups"
  ON public.group_members FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_id AND g.is_private = false
    )
  );

-- Leave groups
CREATE POLICY "Users can leave groups"
  ON public.group_members FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can manage members
CREATE POLICY "Admins can manage members"
  ON public.group_members FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_id 
        AND gm.user_id = auth.uid() 
        AND gm.role IN ('owner', 'admin')
    )
  );

-- ============================================================================
-- SECTION 7.3: EVENTS POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Public events viewable" ON public.events;
DROP POLICY IF EXISTS "Group events viewable by members" ON public.events;
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
DROP POLICY IF EXISTS "Hosts can update events" ON public.events;
DROP POLICY IF EXISTS "Hosts can delete events" ON public.events;

-- View public events
CREATE POLICY "Public events viewable"
  ON public.events FOR SELECT
  USING (
    is_private = false OR 
    auth.uid() = host_id OR
    EXISTS (
      SELECT 1 FROM public.event_attendees ea
      WHERE ea.event_id = id AND ea.user_id = auth.uid()
    )
  );

-- Group events viewable by members
CREATE POLICY "Group events viewable by members"
  ON public.events FOR SELECT
  USING (
    group_id IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = events.group_id AND gm.user_id = auth.uid()
    )
  );

-- Create events
CREATE POLICY "Authenticated users can create events"
  ON public.events FOR INSERT
  WITH CHECK (auth.uid() = host_id);

-- Update events
CREATE POLICY "Hosts can update events"
  ON public.events FOR UPDATE
  USING (auth.uid() = host_id);

-- Delete events
CREATE POLICY "Hosts can delete events"
  ON public.events FOR DELETE
  USING (auth.uid() = host_id);

-- ============================================================================
-- SECTION 7.4: EVENT ATTENDEES POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Event attendees viewable" ON public.event_attendees;
DROP POLICY IF EXISTS "Users can RSVP" ON public.event_attendees;
DROP POLICY IF EXISTS "Users can update RSVP" ON public.event_attendees;
DROP POLICY IF EXISTS "Users can cancel RSVP" ON public.event_attendees;

-- View attendees
CREATE POLICY "Event attendees viewable"
  ON public.event_attendees FOR SELECT
  USING (true);

-- RSVP to events
CREATE POLICY "Users can RSVP"
  ON public.event_attendees FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id 
        AND (e.max_attendees IS NULL OR e.attendees_count < e.max_attendees)
    )
  );

-- Update RSVP status
CREATE POLICY "Users can update RSVP"
  ON public.event_attendees FOR UPDATE
  USING (auth.uid() = user_id);

-- Cancel RSVP
CREATE POLICY "Users can cancel RSVP"
  ON public.event_attendees FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- SECTION 8: TRIGGERS AND FUNCTIONS
-- ============================================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
DROP TRIGGER IF EXISTS groups_updated_at ON public.groups;
CREATE TRIGGER groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW 
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS events_updated_at ON public.events;
CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW 
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- SECTION 9: AUTOMATIC COUNTERS (Triggers)
-- ============================================================================

-- Update members_count when someone joins/leaves a group
CREATE OR REPLACE FUNCTION public.update_group_members_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.groups 
    SET members_count = members_count + 1 
    WHERE id = NEW.group_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.groups 
    SET members_count = members_count - 1 
    WHERE id = OLD.group_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_group_members_count_trigger ON public.group_members;
CREATE TRIGGER update_group_members_count_trigger
  AFTER INSERT OR DELETE ON public.group_members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_group_members_count();

-- Update attendees_count when someone RSVPs to an event
CREATE OR REPLACE FUNCTION public.update_event_attendees_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'going' THEN
    UPDATE public.events 
    SET attendees_count = attendees_count + 1 
    WHERE id = NEW.event_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status != 'going' AND NEW.status = 'going' THEN
    UPDATE public.events 
    SET attendees_count = attendees_count + 1 
    WHERE id = NEW.event_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'going' AND NEW.status != 'going' THEN
    UPDATE public.events 
    SET attendees_count = attendees_count - 1 
    WHERE id = NEW.event_id;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'going' THEN
    UPDATE public.events 
    SET attendees_count = attendees_count - 1 
    WHERE id = OLD.event_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_event_attendees_count_trigger ON public.event_attendees;
CREATE TRIGGER update_event_attendees_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.event_attendees
  FOR EACH ROW
  EXECUTE FUNCTION public.update_event_attendees_count();

-- ============================================================================
-- SECTION 10: HELPER FUNCTIONS
-- ============================================================================

-- Check if user is group member
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id UUID, p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = p_group_id AND user_id = p_user_id
  );
END;
$$;

-- Check if user is group admin
CREATE OR REPLACE FUNCTION public.is_group_admin(p_group_id UUID, p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = p_group_id 
      AND user_id = p_user_id 
      AND role IN ('owner', 'admin')
  );
END;
$$;

-- Get user's upcoming events
CREATE OR REPLACE FUNCTION public.get_user_upcoming_events(p_user_id UUID)
RETURNS TABLE(
  event_id UUID,
  title TEXT,
  starts_at TIMESTAMPTZ,
  status TEXT
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT e.id, e.title, e.starts_at, ea.status
  FROM public.events e
  JOIN public.event_attendees ea ON e.id = ea.event_id
  WHERE ea.user_id = p_user_id 
    AND e.starts_at > now()
  ORDER BY e.starts_at ASC
  LIMIT 10;
END;
$$;

-- ============================================================================
-- SECTION 11: VIEWS FOR EASY QUERYING
-- ============================================================================

-- Groups with member info
CREATE OR REPLACE VIEW public.groups_with_members AS
SELECT 
  g.*,
  COUNT(DISTINCT gm.user_id) as total_members,
  p.username as owner_name,
  p.avatar_url as owner_avatar
FROM public.groups g
LEFT JOIN public.group_members gm ON g.id = gm.group_id
LEFT JOIN public.profiles p ON g.owner_id = p.user_id
GROUP BY g.id, p.username, p.avatar_url;

-- Events with attendee info
CREATE OR REPLACE VIEW public.events_with_details AS
SELECT 
  e.*,
  COUNT(DISTINCT ea.user_id) as total_attendees,
  COUNT(DISTINCT CASE WHEN ea.status = 'going' THEN ea.user_id END) as going_count,
  COUNT(DISTINCT CASE WHEN ea.status = 'maybe' THEN ea.user_id END) as maybe_count,
  p.username as host_name,
  p.avatar_url as host_avatar,
  g.name as group_name
FROM public.events e
LEFT JOIN public.event_attendees ea ON e.id = ea.event_id
LEFT JOIN public.profiles p ON e.host_id = p.user_id
LEFT JOIN public.groups g ON e.group_id = g.id
GROUP BY e.id, p.username, p.avatar_url, g.name;

-- ============================================================================
-- SECTION 12: GRANT PERMISSIONS
-- ============================================================================

GRANT ALL ON public.groups TO authenticated;
GRANT ALL ON public.group_members TO authenticated;
GRANT ALL ON public.events TO authenticated;
GRANT ALL ON public.event_attendees TO authenticated;

GRANT SELECT ON public.groups_with_members TO authenticated;
GRANT SELECT ON public.events_with_details TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_group_member TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_upcoming_events TO authenticated;

-- ============================================================================
-- SECTION 13: SAMPLE QUERIES (Commented out)
-- ============================================================================

-- Create a new group
-- INSERT INTO public.groups (owner_id, name, description, is_private)
-- VALUES ('user-id', 'Gaming Community', 'For gamers to connect', false);

-- Join a group
-- INSERT INTO public.group_members (group_id, user_id)
-- VALUES ('group-id', 'user-id');

-- Create an event
-- INSERT INTO public.events (host_id, group_id, title, description, location, starts_at, ends_at)
-- VALUES ('user-id', 'group-id', 'Game Night', 'Join us for games', 'Discord', now() + interval '7 days', now() + interval '8 hours');

-- RSVP to an event
-- INSERT INTO public.event_attendees (event_id, user_id, status)
-- VALUES ('event-id', 'user-id', 'going');

-- Make someone an admin
-- UPDATE public.group_members 
-- SET role = 'admin' 
-- WHERE group_id = 'group-id' AND user_id = 'user-id';

-- ============================================================================
-- END OF GROUPS & EVENTS SQL
-- ============================================================================