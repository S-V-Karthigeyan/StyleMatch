import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — StyleMatch" }] }),
  component: ProfilePage,
});

function useSignedUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["signed", path],
    enabled: !!path,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      if (!path) return null;
      const { data } = await supabase.storage.from("wardrobe").createSignedUrl(path, 3600);
      return data?.signedUrl ?? null;
    },
  });
}

function AvatarPhotoSlot({
  label,
  path,
  onUploaded,
}: {
  label: string;
  path: string | null | undefined;
  onUploaded: (path: string) => void;
}) {
  const { data: url } = useSignedUrl(path);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Not signed in");
      const ext = file.name.split(".").pop() ?? "jpg";
      const newPath = `${userId}/avatar/${label.toLowerCase()}-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("wardrobe").upload(newPath, file);
      if (error) throw error;
      onUploaded(newPath);
      toast.success(`${label} base photo updated`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-gray-400 mb-2">{label}</div>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full aspect-[3/4] rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center text-gray-400 hover:border-primary-300 relative"
      >
        {url ? (
          <img src={url} alt={`${label} base`} className="w-full h-full object-cover" />
        ) : (
          <span className="text-sm px-3 text-center">{uploading ? "Uploading…" : "Upload photo"}</span>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
    </div>
  );
}

function ProfilePage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState("");
  const [saving, setSaving] = useState(false);
  const [endpointUrl, setEndpointUrl] = useState("");
  const [savingEndpoint, setSavingEndpoint] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return { user: u.user, profile: data };
    },
  });

  const { data: counts } = useQuery({
    queryKey: ["profile-counts"],
    queryFn: async () => {
      const [items, outfits] = await Promise.all([
        supabase.from("wardrobe_items").select("id", { count: "exact", head: true }),
        supabase.from("saved_outfits").select("id", { count: "exact", head: true }),
      ]);
      return { items: items.count ?? 0, outfits: outfits.count ?? 0 };
    },
  });

  useEffect(() => {
    if (profile?.profile?.nickname) setNickname(profile.profile.nickname);
    if (profile?.profile?.tryon_endpoint_url) setEndpointUrl(profile.profile.tryon_endpoint_url);
  }, [profile]);

  async function save() {
    if (!profile?.user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: profile.user.id, nickname: nickname.trim() || null });
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Saved");
      qc.invalidateQueries({ queryKey: ["profile"] });
    }
  }

  async function saveEndpoint() {
    if (!profile?.user) return;
    setSavingEndpoint(true);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: profile.user.id, tryon_endpoint_url: endpointUrl.trim() || null });
    setSavingEndpoint(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Endpoint saved");
      qc.invalidateQueries({ queryKey: ["profile"] });
    }
  }

  async function saveAvatarPath(field: "tryon_avatar_male_path" | "tryon_avatar_female_path", path: string) {
    if (!profile?.user) return;
    const { error } = await supabase.from("profiles").upsert({ id: profile.user.id, [field]: path });
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["profile"] });
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="py-6 md:py-10 max-w-lg mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold mb-6" style={{ fontFamily: "var(--font-display)" }}>
        Profile
      </h1>

      <div className="bg-white rounded-3xl border border-gray-100 p-6 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
            style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
          >
            {(nickname || profile?.user?.email || "?").charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold">{nickname || "Stylist"}</div>
            <div className="text-sm text-gray-500 truncate">{profile?.user?.email}</div>
          </div>
        </div>

        <label className="block text-sm font-medium text-gray-700 mb-1.5">Nickname</label>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          className="input mb-3"
          placeholder="Your nickname"
        />
        <button
          onClick={save}
          disabled={saving}
          className="px-5 py-2.5 text-white font-semibold rounded-2xl disabled:opacity-50"
          style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 p-6 mb-6">
        <h2 className="font-semibold mb-1">Photoreal Try-On (Beta)</h2>
        <p className="text-sm text-gray-500 mb-4">
          Powered by your own self-hosted IDM-VTON Colab session — free, but personal-use only under its
          license, and the URL below changes every time you restart Colab.
        </p>

        <label className="block text-sm font-medium text-gray-700 mb-1.5">Live Colab endpoint URL</label>
        <input
          value={endpointUrl}
          onChange={(e) => setEndpointUrl(e.target.value)}
          className="input mb-3"
          placeholder="https://xxxxxxxxxxxxxxxx.gradio.live"
        />
        <button
          onClick={saveEndpoint}
          disabled={savingEndpoint}
          className="px-5 py-2.5 text-white font-semibold rounded-2xl disabled:opacity-50 mb-6"
          style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
        >
          {savingEndpoint ? "Saving…" : "Save endpoint"}
        </button>

        <label className="block text-sm font-medium text-gray-700 mb-2">Base model photos</label>
        <div className="grid grid-cols-2 gap-4">
          <AvatarPhotoSlot
            label="Female"
            path={profile?.profile?.tryon_avatar_female_path}
            onUploaded={(path) => saveAvatarPath("tryon_avatar_female_path", path)}
          />
          <AvatarPhotoSlot
            label="Male"
            path={profile?.profile?.tryon_avatar_male_path}
            onUploaded={(path) => saveAvatarPath("tryon_avatar_male_path", path)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Stat label="Items" value={counts?.items ?? 0} />
        <Stat label="Saved looks" value={counts?.outfits ?? 0} />
      </div>

      <button
        onClick={signOut}
        className="w-full px-5 py-3 bg-white border border-gray-200 text-gray-700 font-medium rounded-2xl hover:border-error-300 hover:text-error-500"
      >
        Sign out
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 text-center">
      <div className="text-3xl font-bold text-primary-500" style={{ fontFamily: "var(--font-display)" }}>
        {value}
      </div>
      <div className="text-xs uppercase tracking-wide text-gray-500 mt-1">{label}</div>
    </div>
  );
}
