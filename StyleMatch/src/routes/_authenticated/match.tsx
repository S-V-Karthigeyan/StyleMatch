import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMemo, useState } from "react";
import { Shuffle, Bookmark, User, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { OutfitAvatar } from "@/components/avatar/OutfitAvatar";
import type { Gender } from "@/components/avatar/body-paths";
import { runVirtualTryOn, TryOnError } from "@/lib/tryon";

type Item = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  image_url: string | null;
};

const SLOTS = ["Tops", "Bottoms", "Outerwear", "Shoes"];
const OCCASIONS = ["Casual", "Work", "Date", "Formal", "Weekend"];

export const Route = createFileRoute("/_authenticated/match")({
  head: () => ({ meta: [{ title: "Match — StyleMatch" }] }),
  component: MatchPage,
});

function useSignedUrl(path: string | null) {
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

function SlotCard({ item }: { item: Item | null }) {
  const { data: url } = useSignedUrl(item?.image_url ?? null);
  if (!item) {
    return (
      <div className="aspect-square bg-white rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-300 text-4xl">
        ◆
      </div>
    );
  }
  return (
    <div className="aspect-square bg-white rounded-2xl overflow-hidden border border-gray-100 relative">
      {url ? (
        <img src={url} alt={item.name} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-primary-300 text-4xl bg-gradient-to-br from-primary-50 to-accent-50">◆</div>
      )}
      <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/60 to-transparent text-white text-xs">
        {item.name}
      </div>
    </div>
  );
}

function AvatarPreview({ gender, outfit }: { gender: Gender; outfit: Record<string, Item | null> }) {
  const { data: topsUrl } = useSignedUrl(outfit["Tops"]?.image_url ?? null);
  const { data: bottomsUrl } = useSignedUrl(outfit["Bottoms"]?.image_url ?? null);
  const { data: outerwearUrl } = useSignedUrl(outfit["Outerwear"]?.image_url ?? null);
  const { data: shoesUrl } = useSignedUrl(outfit["Shoes"]?.image_url ?? null);

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-4 flex items-center justify-center">
      <OutfitAvatar
        gender={gender}
        tops={topsUrl}
        bottoms={bottomsUrl}
        outerwear={outerwearUrl}
        shoes={shoesUrl}
        className="w-full max-w-[240px] h-auto"
      />
    </div>
  );
}

function PhotorealPreview({ gender, topItem }: { gender: Gender; topItem: Item | null }) {
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const { data: profileSettings } = useQuery({
    queryKey: ["profile-tryon-settings"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("tryon_endpoint_url, tryon_avatar_male_path, tryon_avatar_female_path")
        .eq("id", u.user.id)
        .maybeSingle();
      return data;
    },
  });

  const generate = useMutation({
    mutationFn: async () => {
      if (!topItem?.image_url) throw new Error("Pick a top to try on first");
      const avatarPath =
        gender === "male" ? profileSettings?.tryon_avatar_male_path : profileSettings?.tryon_avatar_female_path;
      if (!avatarPath) throw new Error(`Upload a ${gender} base photo in Profile settings first`);
      const endpointUrl = profileSettings?.tryon_endpoint_url;
      if (!endpointUrl) throw new Error("Paste your live Colab endpoint URL in Profile settings first");

      const [{ data: avatarSigned }, { data: garmentSigned }] = await Promise.all([
        supabase.storage.from("wardrobe").createSignedUrl(avatarPath, 3600),
        supabase.storage.from("wardrobe").createSignedUrl(topItem.image_url, 3600),
      ]);
      if (!avatarSigned?.signedUrl || !garmentSigned?.signedUrl) throw new Error("Couldn't load images");

      const [personImage, garmentImage] = await Promise.all([
        fetch(avatarSigned.signedUrl).then((r) => r.blob()),
        fetch(garmentSigned.signedUrl).then((r) => r.blob()),
      ]);

      const { imageUrl } = await runVirtualTryOn({
        endpointUrl,
        personImage,
        garmentImage,
        garmentDescription: topItem.name,
      });
      return imageUrl;
    },
    onSuccess: (url) => {
      setResultUrl(url);
      setOpen(true);
    },
    onError: (e) => toast.error(e instanceof TryOnError || e instanceof Error ? e.message : "Generation failed"),
  });

  return (
    <>
      <button
        onClick={() => generate.mutate()}
        disabled={generate.isPending}
        className="w-full mt-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-sm font-medium hover:border-primary-300 disabled:opacity-50"
      >
        <Sparkles className="w-4 h-4 text-primary-500" />
        {generate.isPending ? "Generating (can take a minute)…" : "Generate photoreal look"}
      </button>
      <p className="text-xs text-gray-400 mt-2 text-center">Beta — tries on your top only, via your own Colab session.</p>

      {open && resultUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-3xl p-3 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={resultUrl} alt="Photoreal try-on result" className="w-full rounded-2xl" />
          </div>
        </div>
      )}
    </>
  );
}

function GenderToggle({ gender, onChange }: { gender: Gender; onChange: (g: Gender) => void }) {
  return (
    <div className="inline-flex bg-white border border-gray-200 rounded-full p-1 gap-1">
      {(["female", "male"] as Gender[]).map((g) => (
        <button
          key={g}
          onClick={() => onChange(g)}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm capitalize transition-colors ${
            gender === g ? "bg-primary-500 text-white" : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          <User className="w-3.5 h-3.5" /> {g}
        </button>
      ))}
    </div>
  );
}

function MatchPage() {
  const qc = useQueryClient();
  const [occasion, setOccasion] = useState("Casual");
  const [seed, setSeed] = useState(0);
  const [gender, setGender] = useState<Gender>("female");

  const { data: items = [] } = useQuery({
    queryKey: ["wardrobe"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wardrobe_items").select("*");
      if (error) throw error;
      return data as Item[];
    },
  });

  const outfit = useMemo(() => {
    const pick = (cat: string) => {
      const pool = items.filter((i) => i.category === cat);
      if (pool.length === 0) return null;
      return pool[(seed + cat.length) % pool.length];
    };
    return Object.fromEntries(SLOTS.map((s) => [s, pick(s)])) as Record<string, Item | null>;
  }, [items, seed]);

  const save = useMutation({
    mutationFn: async () => {
      const ids = SLOTS.map((s) => outfit[s]?.id).filter(Boolean) as string[];
      if (ids.length === 0) throw new Error("Add items first");
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Not signed in");
      const { error } = await supabase.from("saved_outfits").insert({
        user_id: userId,
        name: `${occasion} look`,
        occasion,
        item_ids: ids,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outfits"] });
      toast.success("Outfit saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  return (
    <div className="py-6 md:py-10">
      <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
        Match today's look
      </h1>
      <p className="text-gray-500 mt-1 mb-6">Pick an occasion, tap shuffle, save what you love.</p>

      <div className="flex flex-wrap items-center gap-2 mb-6 justify-between">
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              onClick={() => setOccasion(o)}
              className={`px-4 py-2 rounded-full text-sm transition-colors ${
                occasion === o
                  ? "bg-primary-500 text-white"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
              }`}
            >
              {o}
            </button>
          ))}
        </div>
        <GenderToggle gender={gender} onChange={setGender} />
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
          <div className="text-5xl mb-3">🧺</div>
          <h3 className="text-lg font-semibold mb-2">No items yet</h3>
          <p className="text-gray-500">Add pieces to your wardrobe to start matching.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-[240px_1fr] gap-6">
          <div className="md:sticky md:top-20 h-fit">
            <AvatarPreview gender={gender} outfit={outfit} />
            <PhotorealPreview gender={gender} topItem={outfit["Tops"]} />
          </div>

          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {SLOTS.map((slot) => (
                <div key={slot}>
                  <div className="text-xs uppercase tracking-wide text-gray-400 mb-2">{slot}</div>
                  <SlotCard item={outfit[slot]} />
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSeed((s) => s + 1)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-gray-200 rounded-2xl font-medium hover:border-primary-300"
              >
                <Shuffle className="w-4 h-4" /> Shuffle
              </button>
              <button
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-white font-semibold rounded-2xl disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
              >
                <Bookmark className="w-4 h-4" /> Save look
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
