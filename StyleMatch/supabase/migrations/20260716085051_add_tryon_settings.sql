-- Photoreal virtual try-on (Beta) settings.
-- tryon_endpoint_url: the current public Gradio URL from the user's self-hosted
--   IDM-VTON Colab session. This changes every time they restart Colab, so it's
--   just a plain editable text field, not a secret.
-- tryon_avatar_male_path / tryon_avatar_female_path: storage paths (in the
--   existing "wardrobe" bucket, reusing the same per-user folder + RLS policies)
--   for the fixed base model photos used as the "person" input to the try-on model.
ALTER TABLE public.profiles
  ADD COLUMN tryon_endpoint_url TEXT,
  ADD COLUMN tryon_avatar_male_path TEXT,
  ADD COLUMN tryon_avatar_female_path TEXT;
