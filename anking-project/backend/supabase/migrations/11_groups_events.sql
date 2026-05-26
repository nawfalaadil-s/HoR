-- ═══════════════════════════════════════════════
-- 11 · GROUPS & EVENTS  (new)
-- ═══════════════════════════════════════════════

-- ── Groups ────────────────────────────────────
CREATE TABLE public.groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  cover_url   TEXT,
  is_private  BOOLEAN DEFAULT false,
  members_count INTEGER DEFAULT 1,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.group_members (
  group_id   UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('owner','admin','member')) DEFAULT 'member',
  joined_at  TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE INDEX idx_groups_owner      ON public.groups(owner_id);
CREATE INDEX idx_group_members_user ON public.group_members(user_id);

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public groups viewable by all"
  ON public.groups FOR SELECT USING (is_private = false);

CREATE POLICY "Members can view private groups"
  ON public.groups FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.group_members gm WHERE gm.group_id = id AND gm.user_id = auth.uid())
  );

CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners and admins can update groups"
  ON public.groups FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = id AND gm.user_id = auth.uid() AND gm.role IN ('owner','admin')
    )
  );

CREATE POLICY "Group members viewable"
  ON public.group_members FOR SELECT USING (true);

CREATE POLICY "Users can join groups"
  ON public.group_members FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups"
  ON public.group_members FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── Events ────────────────────────────────────
CREATE TABLE public.events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id       UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  cover_url     TEXT,
  location      TEXT,
  starts_at     TIMESTAMPTZ NOT NULL,
  ends_at       TIMESTAMPTZ,
  is_online     BOOLEAN DEFAULT false,
  is_private    BOOLEAN DEFAULT false,
  attendees_count INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.event_attendees (
  event_id   UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status     TEXT NOT NULL CHECK (status IN ('going','maybe','not_going')) DEFAULT 'going',
  joined_at  TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public events viewable"
  ON public.events FOR SELECT USING (is_private = false OR auth.uid() = host_id);

CREATE POLICY "Authenticated users can create events"
  ON public.events FOR INSERT WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can update events"
  ON public.events FOR UPDATE USING (auth.uid() = host_id);

CREATE POLICY "Event attendees viewable"
  ON public.event_attendees FOR SELECT USING (true);

CREATE POLICY "Users can RSVP"
  ON public.event_attendees FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update RSVP"
  ON public.event_attendees FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can cancel RSVP"
  ON public.event_attendees FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
