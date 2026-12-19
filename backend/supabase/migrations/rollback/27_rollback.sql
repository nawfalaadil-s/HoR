-- Developer: Nawfal Aadil S (Co-Founder)
-- Rollback script for 27_remediation_rls_and_security.sql
-- Non-destructive: preserves user data columns while reverting policy/function changes if required.

DROP FUNCTION IF EXISTS public.create_direct_conversation(UUID);
DROP FUNCTION IF EXISTS public.get_my_profile();
DROP FUNCTION IF EXISTS public.admin_list_profiles(TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.is_blocked_between(UUID, UUID);

DROP POLICY IF EXISTS "Users can delete own cassie chats" ON public.cassie_chats;

DROP POLICY IF EXISTS "Users can view own blocks" ON public.user_blocks;
DROP POLICY IF EXISTS "Users can block others" ON public.user_blocks;
DROP POLICY IF EXISTS "Users can unblock others" ON public.user_blocks;

-- Restore broad authenticated SELECT on profiles if rolling back frontend callers
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
