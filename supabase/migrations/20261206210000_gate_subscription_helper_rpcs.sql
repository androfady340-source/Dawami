-- Subscription-expiry hardening for SECURITY DEFINER helper functions.
-- company_subscription_access() is installed by the preceding subscription guard migration.
-- Keep has_company_role() unchanged: the company owner must retain access to billing/payment review flows.

CREATE OR REPLACE FUNCTION public.company_permissions_of(_user_id uuid, _company_id uuid)
RETURNS SETOF public.company_permission
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT p
  FROM unnest(enum_range(NULL::public.company_permission)) AS p
  WHERE public.company_subscription_access(_company_id)
    AND EXISTS (
      SELECT 1
      FROM public.company_members m
      WHERE m.user_id = _user_id
        AND m.company_id = _company_id
        AND m.status = 'active'
        AND m.role = 'owner'
    )
  UNION
  SELECT jtp.permission
  FROM public.company_members m
  JOIN public.job_title_permissions jtp
    ON jtp.job_title_id = m.job_title_id
   AND jtp.company_id = m.company_id
  WHERE public.company_subscription_access(_company_id)
    AND m.user_id = _user_id
    AND m.company_id = _company_id
    AND m.status = 'active';
$$;

CREATE OR REPLACE FUNCTION public.is_company_member(_user_id uuid, _company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.company_subscription_access(_company_id)
    AND EXISTS (
      SELECT 1
      FROM public.company_members
      WHERE user_id = _user_id
        AND company_id = _company_id
        AND status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.check_invitation_code(_code text)
RETURNS TABLE(company_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT c.name
  FROM public.company_invite_codes i
  JOIN public.companies c ON c.id = i.company_id
  WHERE i.code = public.normalize_invite_code(_code)
    AND i.is_active
    AND public.company_subscription_access(i.company_id);
$$;
