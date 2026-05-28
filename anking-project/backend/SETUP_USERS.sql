-- ═══════════════════════════════════════════════════════════════════
-- AnKing Setup - Create Test Users
-- ═══════════════════════════════════════════════════════════════════
-- Run this AFTER all 14 migrations have been executed in order

-- 1. Create Regular User
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data
)
VALUES (
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'kiranraja164@gmail.com',
  crypt('password123', gen_salt('bf')),
  now(),
  now(),
  now(),
  jsonb_build_object('username', 'kiranraja164', 'display_name', 'Kiran Raja')
)
ON CONFLICT DO NOTHING;

-- 2. Create corresponding user profile
INSERT INTO public.profiles (user_id, username, display_name, is_admin, is_verified)
VALUES (
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'kiranraja164',
  'Kiran Raja',
  false,
  true
)
ON CONFLICT DO NOTHING;

-- 3. Create Admin User
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data
)
VALUES (
  '550e8400-e29b-41d4-a716-446655440002'::uuid,
  'itsmekiranraja01@gmail.com',
  crypt('adminpass123', gen_salt('bf')),
  now(),
  now(),
  now(),
  jsonb_build_object('username', 'admin_kiran', 'display_name', 'Admin Kiran')
)
ON CONFLICT DO NOTHING;

-- 4. Create corresponding admin profile
INSERT INTO public.profiles (user_id, username, display_name, is_admin, is_verified)
VALUES (
  '550e8400-e29b-41d4-a716-446655440002'::uuid,
  'admin_kiran',
  'Admin Kiran',
  true,
  true
)
ON CONFLICT DO NOTHING;

-- Verify users were created
SELECT 'Regular User' as type, email, id FROM auth.users WHERE email = 'kiranraja164@gmail.com'
UNION ALL
SELECT 'Admin User' as type, email, id FROM auth.users WHERE email = 'itsmekiranraja01@gmail.com';

SELECT 'Regular Profile' as type, username, is_admin FROM public.profiles WHERE username = 'kiranraja164'
UNION ALL
SELECT 'Admin Profile' as type, username, is_admin FROM public.profiles WHERE username = 'admin_kiran';
