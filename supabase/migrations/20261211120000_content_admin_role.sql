-- Content administrators maintain the information base without event approval or moderation powers (D-32).
-- Separate migration: a new enum value must be committed before functions can use it.
alter type public.app_role add value if not exists 'content_admin' before 'admin';
