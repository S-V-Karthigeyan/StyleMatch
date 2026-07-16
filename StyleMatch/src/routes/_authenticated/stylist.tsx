import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { stylistChat } from "@/lib/stylist.functions";



type Msg = { role: "user" | "assistant"; content: string };

export const Route = createFileRoute("/_authenticated/stylist")({
  head: () => ({ meta: [{ title: "AI Stylist — StyleMatch" }] }),
  component: StylistPage,
});

function StylistPage() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your AI stylist. Tell me the occasion, weather, or vibe — I'll suggest looks from your wardrobe or help you shop smarter.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const { data: items } = await supabase.from("wardrobe_items").select("name, category, color").limit(50);
      const wardrobe = items && items.length
        ? items.map((i) => `${i.color ?? ""} ${i.name} (${i.category})`.trim()).join("; ")
        : "";
      const { reply } = await stylistChat({
        data: {
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          wardrobe,
        },
      });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "I couldn't reach the stylist right now. Please try again in a moment — or ask me a shorter question.",
        },
      ]);
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="py-6 md:py-10 max-w-2xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4">
        <h1 className="text-3xl md:text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
          AI Stylist
        </h1>
        <p className="text-gray-500 mt-1">Ask anything. Get looks tailored to your closet.</p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "text-white rounded-br-md"
                  : "bg-white border border-gray-100 rounded-bl-md"
              }`}
              style={
                m.role === "user"
                  ? { background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }
                  : undefined
              }
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-bl-md text-gray-400 text-sm">
              Styling…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-2 bg-white p-2 border border-gray-100 rounded-2xl shadow-sm"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="What should I wear tonight?"
          className="flex-1 px-3 py-2 bg-transparent focus:outline-none text-sm"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-2.5 rounded-xl text-white disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, #D4386A 0%, #E96A92 100%)" }}
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
