import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

type Outfit = {
  id: string;
  name: string;
  occasion: string | null;
  item_ids: string[] | null;
  created_at: string;
};

type Item = { id: string; name: string; image_url: string | null };

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => ({ meta: [{ title: "Saved — StyleMatch" }] }),
  component: SavedPage,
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

function Thumb({ path, alt }: { path: string | null; alt: string }) {
  const { data: url } = useSignedUrl(path);
  if (!url)
    return (
      <div className="aspect-square bg-gradient-to-br from-primary-50 to-accent-50 rounded-lg flex items-center justify-center text-primary-300 text-xl">
        ◆
      </div>
    );
  return <img src={url} alt={alt} className="aspect-square w-full object-cover rounded-lg" />;
}

function SavedPage() {
  const qc = useQueryClient();

  const { data: outfits = [], isLoading } = useQuery({
    queryKey: ["outfits"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_outfits")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Outfit[];
    },
  });

  const allIds = Array.from(new Set(outfits.flatMap((o) => o.item_ids ?? [])));

  const { data: itemMap = {} } = useQuery({
    queryKey: ["items-by-id", allIds.sort().join(",")],
    enabled: allIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wardrobe_items")
        .select("id, name, image_url")
        .in("id", allIds);
      if (error) throw error;
      const map: Record<string, Item> = {};
      for (const i of data as Item[]) map[i.id] = i;
      return map;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_outfits").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outfits"] });
      toast.success("Removed");
    },
  });

  return (
    <div className="py-6 md:py-10">
      <h1 className="text-3xl md:text-4xl font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>
        Saved outfits
      </h1>
      <p className="text-gray-500 mb-6">Looks you've bookmarked.</p>

      {isLoading ? (
        <div className="text-gray-400">Loading…</div>
      ) : outfits.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
          <div className="text-5xl mb-3">🔖</div>
          <h3 className="text-lg font-semibold mb-2">No saved outfits yet</h3>
          <p className="text-gray-500">Save a look from Match to see it here.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {outfits.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold">{o.name}</div>
                  <div className="text-xs text-gray-500">
                    {o.occasion} · {new Date(o.created_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={() => confirm(`Remove "${o.name}"?`) && del.mutate(o.id)}
                  className="p-2 text-gray-400 hover:text-error-500 rounded-lg hover:bg-gray-50"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(o.item_ids ?? []).slice(0, 4).map((id) => {
                  const it = itemMap[id];
                  return <Thumb key={id} path={it?.image_url ?? null} alt={it?.name ?? ""} />;
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
