ALTER TABLE public.platform_settings
  ADD COLUMN instapay_address text NOT NULL DEFAULT '01208744830';

CREATE OR REPLACE FUNCTION public.set_instapay_address(_address text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT public.is_platform_owner(auth.uid()) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;
  IF _address IS NULL
     OR char_length(btrim(_address)) NOT BETWEEN 3 AND 80
     OR btrim(_address) !~ '^[A-Za-z0-9@._+-]{3,80}$' THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_ADDRESS' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.platform_settings (
    id, trial_days, trial_max_employees, payment_instructions_en, payment_instructions_ar,
    instapay_address, updated_by, updated_at
  )
  VALUES (1, 14, 10, '', '', btrim(_address), auth.uid(), now())
  ON CONFLICT (id) DO UPDATE SET
    instapay_address = EXCLUDED.instapay_address,
    updated_by = EXCLUDED.updated_by,
    updated_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION public.set_instapay_address(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_instapay_address(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  _lang text := NEW.raw_user_meta_data ->> 'preferred_language';
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, preferred_language)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'), 120),
    left(NEW.raw_user_meta_data ->> 'avatar_url', 2048),
    CASE WHEN _lang IN ('ar', 'en') THEN _lang::public.app_language ELSE 'ar'::public.app_language END
  )
  ON CONFLICT (id) DO NOTHING;

  IF NEW.email_confirmed_at IS NOT NULL THEN
    PERFORM public.apply_signup_invitation(NEW.id, NEW.raw_user_meta_data);
    IF lower(coalesce(NEW.email, '')) = 'androfady340@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, 'platform_owner'::public.platform_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_user_email_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
    PERFORM public.apply_signup_invitation(NEW.id, NEW.raw_user_meta_data);
    IF lower(coalesce(NEW.email, '')) = 'androfady340@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, 'platform_owner'::public.platform_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;