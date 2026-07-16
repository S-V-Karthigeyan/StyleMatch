import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useRef } from "react";
import { Plus, Trash2, Upload, Search } from "lucide-react";
import { toast } from "sonner";

type Item = {
  id: string;
  name: string;
  category: string;
  color: string | null;
  image_url: string | null;
  brand: string | null;
  tags: string[] | null;
  seasons: string[] | null;
};

const CATEGORIES = ["Tops", "Bottoms", "Outerwear", "Dresses", "Shoes", "Accessories"];

export const Route = createFileRoute("/_authenticated/wardrobe")({
  head: () => ({
    meta: [
      { title: "Wardrobe — StyleMatch" },
      { name: "description", content: "Your digital closet — every piece you own, one tap away." },
    ],
  }),
  component: WardrobePage,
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

function ItemImage({ path, alt }: { path: string | null; alt: string }) {
  const { data: url } = useSignedUrl(path);
  if (!url) {
    return (
      <div className="w-full aspect-square bg-gradient-to-br from-primary-50 to-accent-50 flex items-center justify-center text-primary-300 text-3xl">
        ◆
      </div>
    );
  }
  return <img src={url} alt={alt} className="w-full aspect-square object-cover" />;
}

function WardrobePage() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["wardrobe"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wardrobe_items")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Item[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wardrobe_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wardrobe"] });
      toast.success("Removed");
    },
  });

  const filtered = items.filter((i) => {
    if (filter !== "All" && i.category !== filter) return false;
    if (search && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="py-6 md:py-10">
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
            My Wardrobe
          </h1>
          <p className="text-gray-500 mt-1">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-5 py-3 text-white font-semibold rounded-2xl hover:-translate-y-0.5 transition-all"
          style={{
            background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)",
            boxShadow: "0 4px 14px rgba(212,56,106,0.25)",
          }}
        >
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {["All", ...CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
              filter === c
                ? "bg-primary-500 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-square bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState onAdd={() => setShowAdd(true)} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg transition-shadow">
              <Link to="/wardrobe" className="block">
                <ItemImage path={item.image_url} alt={item.name} />
              </Link>
              <div className="p-3">
                <div className="text-sm font-medium truncate">{item.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {item.category}
                  {item.color ? ` · ${item.color}` : ""}
                </div>
              </div>
              <button
                onClick={() => {
                  if (confirm(`Remove "${item.name}"?`)) del.mutate(item.id);
                }}
                className="absolute top-2 right-2 p-2 bg-white/90 backdrop-blur rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:text-error-500"
                aria-label="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddItemModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="text-center py-20 bg-white rounded-3xl border border-gray-100">
      <div className="text-6xl mb-4">👗</div>
      <h3 className="text-xl font-semibold mb-2">Your closet is empty</h3>
      <p className="text-gray-500 mb-6">Add your first piece to start matching outfits.</p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-2xl"
        style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
      >
        <Plus className="w-4 h-4" /> Add your first item
      </button>
    </div>
  );
}

function AddItemModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [color, setColor] = useState("");
  const [brand, setBrand] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickFile(f: File | null) {
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Not signed in");

      let image_url: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("wardrobe").upload(path, file);
        if (upErr) throw upErr;
        image_url = path;
      }

      const { error } = await supabase.from("wardrobe_items").insert({
        user_id: userId,
        name: name.trim(),
        category,
        color: color.trim() || null,
        brand: brand.trim() || null,
        image_url,
      });
      if (error) throw error;

      qc.invalidateQueries({ queryKey: ["wardrobe"] });
      toast.success("Item added");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>
          Add item
        </h2>
        <p className="text-gray-500 mb-6 text-sm">A photo helps the stylist match better.</p>
        <form onSubmit={submit} className="space-y-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full aspect-video border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center hover:border-primary-300 hover:bg-primary-50/30 transition-colors overflow-hidden"
          >
            {preview ? (
              <img src={preview} alt="preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-gray-400">
                <Upload className="w-6 h-6" />
                <span className="text-sm">Upload photo</span>
              </div>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />

          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. White linen shirt"
              className="input"
            />
          </Field>
          <Field label="Category">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Color">
              <input value={color} onChange={(e) => setColor(e.target.value)} placeholder="White" className="input" />
            </Field>
            <Field label="Brand">
              <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Optional" className="input" />
            </Field>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-3 rounded-2xl border border-gray-200 font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-3 text-white font-semibold rounded-2xl disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
            >
              {saving ? "Saving…" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
