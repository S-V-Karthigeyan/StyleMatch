import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  Shirt,
  Sparkles,
  Bookmark,
  User,
  MessageSquareHeart,
  LogOut,
} from "lucide-react";

const NAV = [
  { to: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { to: "/match", label: "Match", icon: Sparkles },
  { to: "/stylist", label: "Stylist", icon: MessageSquareHeart },
  { to: "/saved", label: "Saved", icon: Bookmark },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const path = location.pathname;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-gray-900">
      <header className="fixed top-0 inset-x-0 h-16 bg-white/80 backdrop-blur border-b border-gray-200 z-40 flex items-center justify-between px-4 lg:px-8">
        <Link to="/" className="flex items-center gap-2 font-bold" style={{ fontFamily: "var(--font-display)" }}>
          <span className="text-primary-500 text-2xl leading-none">◆</span>
          <span className="text-lg">StyleMatch</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {NAV.map(({ to, label }) => {
            const active = path === to || path.startsWith(to + "/");
            return (
              <Link
                key={to}
                to={to}
                className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                  active
                    ? "bg-primary-50 text-primary-600 font-medium"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {label}
              </Link>
            );
          })}
          <button
            onClick={signOut}
            className="ml-2 p-2 text-gray-500 hover:text-primary-500 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </nav>
      </header>

      <main className="pt-16 pb-24 md:pb-8 px-4 lg:px-8 max-w-6xl mx-auto">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-white border-t border-gray-200 z-40">
        <div className="grid grid-cols-5 h-full">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = path === to || path.startsWith(to + "/");
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                  active ? "text-primary-500" : "text-gray-400"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
