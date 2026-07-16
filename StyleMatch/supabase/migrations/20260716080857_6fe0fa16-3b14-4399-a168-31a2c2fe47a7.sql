
ALTER TABLE public.wardrobe_items ADD COLUMN tags TEXT[], ADD COLUMN seasons TEXT[];
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
