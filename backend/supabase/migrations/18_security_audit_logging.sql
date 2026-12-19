-- Developer: Nawfal Aadil S (Co-Founder)
-- ═══════════════════════════════════════════════════════════
-- 18 · SECURITY AUDIT LOGGING
-- Tracks admin role changes and privilege escalations
-- ═══════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────
-- 1. ADMIN ROLE CHANGE LOG TABLE
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.admin_role_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id  UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  changed_by      UUID NOT NULL REFERENCES public.profiles(user_id),
  action          TEXT NOT NULL CHECK (action IN (
    'grant_admin', 'revoke_admin', 
    'grant_moderator', 'revoke_moderator'
  )),
  previous_state  JSONB NOT NULL DEFAULT '{}',
  new_state       JSONB NOT NULL DEFAULT '{}',
  reason          TEXT,
  ip_address      TEXT,
  user_agent      TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_role_log_target ON public.admin_role_log(target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_role_log_actor ON public.admin_role_log(changed_by, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_role_log_action ON public.admin_role_log(action);

ALTER TABLE public.admin_role_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view admin role change logs
CREATE POLICY "Admins can view role change logs"
  ON public.admin_role_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND is_admin = true
    )
  );

-- ──────────────────────────────────────────────────────────
-- 2. TRIGGER FUNCTION TO LOG ROLE CHANGES
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.log_admin_role_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_action TEXT;
  v_changed_by UUID := auth.uid();
BEGIN
  -- Detect admin role changes
  IF OLD.is_admin IS DISTINCT FROM NEW.is_admin THEN
    IF NEW.is_admin THEN
      v_action := 'grant_admin';
    ELSE
      v_action := 'revoke_admin';
    END IF;
    
    INSERT INTO public.admin_role_log (
      target_user_id, changed_by, action, 
      previous_state, new_state, reason
    ) VALUES (
      NEW.user_id, 
      COALESCE(v_changed_by, NEW.user_id), 
      v_action,
      jsonb_build_object('is_admin', OLD.is_admin, 'is_moderator', OLD.is_moderator),
      jsonb_build_object('is_admin', NEW.is_admin, 'is_moderator', NEW.is_moderator),
      'Role change detected via profile update'
    );
  END IF;
  
  -- Detect moderator role changes
  IF OLD.is_moderator IS DISTINCT FROM NEW.is_moderator THEN
    IF NEW.is_moderator THEN
      v_action := 'grant_moderator';
    ELSE
      v_action := 'revoke_moderator';
    END IF;
    
    INSERT INTO public.admin_role_log (
      target_user_id, changed_by, action, 
      previous_state, new_state, reason
    ) VALUES (
      NEW.user_id, 
      COALESCE(v_changed_by, NEW.user_id), 
      v_action,
      jsonb_build_object('is_admin', OLD.is_admin, 'is_moderator', OLD.is_moderator),
      jsonb_build_object('is_admin', NEW.is_admin, 'is_moderator', NEW.is_moderator),
      'Role change detected via profile update'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- ──────────────────────────────────────────────────────────
-- 3. APPLY TRIGGER TO PROFILES TABLE
-- ──────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS log_admin_role_changes ON public.profiles;
CREATE TRIGGER log_admin_role_changes
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_admin_role_change();

-- ──────────────────────────────────────────────────────────
-- 4. SECURE ADMIN ROLE UPDATE FUNCTION
-- Only existing admins can grant/revoke admin or moderator roles
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_user_role(
  p_user_id UUID,
  p_is_admin BOOLEAN DEFAULT NULL,
  p_is_moderator BOOLEAN DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_is_caller_admin BOOLEAN;
  v_old_state JSONB;
  v_new_state JSONB;
BEGIN
  -- Check if caller is admin
  SELECT is_admin INTO v_is_caller_admin
  FROM public.profiles
  WHERE user_id = v_caller_id;
  
  IF NOT v_is_caller_admin THEN
    RAISE EXCEPTION 'Only admins can update user roles';
  END IF;
  
  -- Prevent self-demotion (admin cannot remove their own admin status)
  IF v_caller_id = p_user_id AND p_is_admin = false THEN
    RAISE EXCEPTION 'Admins cannot revoke their own admin status';
  END IF;
  
  -- Get current state
  SELECT jsonb_build_object('is_admin', is_admin, 'is_moderator', is_moderator)
  INTO v_old_state
  FROM public.profiles
  WHERE user_id = p_user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Update roles
  UPDATE public.profiles
  SET 
    is_admin = COALESCE(p_is_admin, is_admin),
    is_moderator = COALESCE(p_is_moderator, is_moderator),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Get new state
  SELECT jsonb_build_object('is_admin', is_admin, 'is_moderator', is_moderator)
  INTO v_new_state
  FROM public.profiles
  WHERE user_id = p_user_id;
  
  -- Log the change
  IF p_is_admin IS NOT NULL AND p_is_admin IS DISTINCT FROM (v_old_state->>'is_admin')::boolean THEN
    INSERT INTO public.admin_role_log (
      target_user_id, changed_by, action,
      previous_state, new_state, reason
    ) VALUES (
      p_user_id, v_caller_id,
      CASE WHEN p_is_admin THEN 'grant_admin' ELSE 'revoke_admin' END,
      v_old_state, v_new_state, p_reason
    );
  END IF;
  
  IF p_is_moderator IS NOT NULL AND p_is_moderator IS DISTINCT FROM (v_old_state->>'is_moderator')::boolean THEN
    INSERT INTO public.admin_role_log (
      target_user_id, changed_by, action,
      previous_state, new_state, reason
    ) VALUES (
      p_user_id, v_caller_id,
      CASE WHEN p_is_moderator THEN 'grant_moderator' ELSE 'revoke_moderator' END,
      v_old_state, v_new_state, p_reason
    );
  END IF;
END;
$$;

-- Grant execute to authenticated users (function has internal security checks)
GRANT EXECUTE ON FUNCTION public.update_user_role TO authenticated;

-- ──────────────────────────────────────────────────────────
-- 5. ADMIN DASHBOARD VIEW FOR ROLE LOGS
-- ──────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW public.admin_role_log_view AS
SELECT 
  arl.id,
  arl.target_user_id,
  target.username as target_username,
  arl.changed_by,
  changer.username as changer_username,
  arl.action,
  arl.previous_state,
  arl.new_state,
  arl.reason,
  arl.created_at
FROM public.admin_role_log arl
LEFT JOIN public.profiles target ON arl.target_user_id = target.user_id
LEFT JOIN public.profiles changer ON arl.changed_by = changer.user_id
ORDER BY arl.created_at DESC;

GRANT SELECT ON public.admin_role_log_view TO authenticated;

-- ═══════════════════════════════════════════════════════════
-- END OF SECURITY AUDIT LOGGING MIGRATION
-- ═══════════════════════════════════════════════════════════