DROP POLICY IF EXISTS "Signed-in users can read platform settings" ON public.platform_settings;

CREATE POLICY "Platform owners can read platform settings"
ON public.platform_settings
FOR SELECT
TO authenticated
USING (public.is_platform_owner(auth.uid()));

CREATE OR REPLACE FUNCTION public.get_payment_settings(_company_id uuid)
RETURNS TABLE (instapay_address text, payment_instructions_ar text, payment_instructions_en text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;
  IF NOT (public.has_company_role(auth.uid(), _company_id, 'owner') OR public.is_platform_owner(auth.uid())) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  RETURN QUERY
    SELECT s.instapay_address, s.payment_instructions_ar, s.payment_instructions_en
    FROM public.platform_settings s
    WHERE s.id = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_payment_settings(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_payment_settings(uuid) TO authenticated, service_role;