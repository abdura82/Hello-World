import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Bell, ShoppingBag, Plus, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const API_BASE = "/api";

type Lang = "tr" | "en" | "or" | "am";

interface LangMap { tr: string; en: string; or: string; am: string; }

interface MenuItem {
  id: string;
  name: LangMap;
  description: LangMap;
  price: number;
  category: string;
  image: string;
}

interface Category {
  id: string;
  name: LangMap;
  order: number;
}

function QrGate({ tableId }: { tableId: string }) {
  return (
    <div className="min-h-[100dvh] bg-[#F8F5F2] flex flex-col items-center justify-center p-8 text-center">
      <img src="/logo.png" alt="Sofra" className="h-20 mx-auto drop-shadow-md mb-6" />
      <h2 className="text-2xl font-serif font-bold text-[#C1440E] mb-3">Masa {tableId}</h2>
      <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-md mb-6 mx-auto border border-stone-200">
        <svg viewBox="0 0 24 24" fill="none" className="w-10 h-10 text-stone-400" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75V16.5zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h.75v.75h-.75v-.75zM13.5 19.5h.75v.75h-.75v-.75zM19.5 13.5h.75v.75h-.75v-.75zM19.5 19.5h.75v.75h-.75v-.75zM16.5 16.5h.75v.75h-.75v-.75z" />
        </svg>
      </div>
      <p className="text-stone-700 font-semibold text-lg mb-2">QR Kod ile Giriş Yapın</p>
      <p className="text-stone-400 text-sm max-w-xs">Menüye erişmek için lütfen masanızdaki QR kodu telefon kameranızla okutunuz.</p>
    </div>
  );
}

export default function MenuPage() {
  const params = useParams();
  const tableId = params.tableId || "1";

  // QR gate: allow access only if ?qr=true in URL or sessionStorage flag is set
  const hasQrParam = new URLSearchParams(window.location.search).get("qr") === "true";
  if (hasQrParam) {
    try { sessionStorage.setItem("qr_" + tableId, "true"); } catch {}
  }
  const hasSession = (() => { try { return sessionStorage.getItem("qr_" + tableId) === "true"; } catch { return false; } })();
  if (!hasQrParam && !hasSession) {
    return <QrGate tableId={tableId} />;
  }
  
  const [lang, setLang] = useState<Lang>("tr");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [cart, setCart] = useState<Record<string, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [restaurantLogo] = useState<string | null>(() => { try { return localStorage.getItem("restaurant_logo"); } catch { return null; } });
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: menuData = [] } = useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/menu`);
      if (!res.ok) return [];
      return res.json() as Promise<MenuItem[]>;
    }
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/categories`);
      if (!res.ok) return [];
      return res.json() as Promise<Category[]>;
    }
  });

  const callWaiter = useMutation({
    mutationFn: async () => {
      await fetch(`${API_BASE}/waiter-call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId })
      });
    },
    onSuccess: () => alert("Garson çağrıldı!")
  });

  const createOrder = useMutation({
    mutationFn: async () => {
      const items = Object.entries(cart).map(([menuItemId, quantity]) => ({
        menuItemId,
        quantity,
        note: ""
      }));
      await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId, items })
      });
    },
    onSuccess: () => {
      setCart({});
      setIsCartOpen(false);
      alert("Siparişiniz alındı!");
    }
  });

  const addToCart = (id: string) => {
    setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => {
      const next = { ...prev };
      if (next[id] > 1) {
        next[id]--;
      } else {
        delete next[id];
      }
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allCategory: Category = {
    id: "all",
    name: { tr: "Tümü", en: "All", or: "Hundumaa", am: "ሁሉም" },
    order: 0
  };

  const allTabs = [allCategory, ...categories];

  const filteredItems = activeCategory === "all" 
    ? menuData 
    : menuData.filter(item => item.category === activeCategory);

  const getCategoryCount = (catId: string) => {
    if (catId === "all") return menuData.length;
    return menuData.filter(item => item.category === catId).length;
  };

  const cartTotalItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotalPrice = Object.entries(cart).reduce((total, [id, qty]) => {
    const item = menuData.find(i => i.id === id);
    return total + (item?.price || 0) * qty;
  }, 0);

  const getLocalized = (map: LangMap | undefined, l: Lang) => {
    if (!map) return "";
    return map[l] || map.tr || "";
  };

  return (
    <div className="min-h-[100dvh] bg-background max-w-[430px] mx-auto w-full flex flex-col relative shadow-2xl shadow-foreground/5 md:my-4 md:rounded-[2rem] overflow-hidden border border-border/50">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-border/40 backdrop-blur-xl bg-background/95">
        {/* Logo Banner */}
        <div className="relative w-full flex flex-col items-center justify-center py-8 px-6 overflow-hidden" style={{minHeight: "160px"}}>
          {/* Background image */}
          <div className="absolute inset-0 bg-cover bg-center" style={{backgroundImage: "url('/images/banner-bg.png')"}} />
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-[#1a0a00]/75" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C1440E]/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C1440E]/60 to-transparent" />

          {/* Arabic top label */}
          <p className="relative text-[#C1440E]/80 text-[10px] tracking-[0.35em] font-bold mb-1">مطعم</p>

          {/* Logo image (if uploaded) */}
          {restaurantLogo && (
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#C1440E]/40 shadow-lg mb-2 bg-white/5">
              <img src={restaurantLogo} alt="Restoran Logosu" className="w-full h-full object-contain p-1" />
            </div>
          )}

          {/* Restaurant name */}
          <h1 className="relative font-serif text-3xl font-bold text-white tracking-[0.15em] uppercase drop-shadow-lg">AL-RISALA</h1>

          {/* Arabic subtitle */}
          <p className="relative text-[#C1440E] text-sm font-bold tracking-[0.3em] mt-1">الرسالة</p>

          {/* Language button */}
          <div className="absolute top-4 right-4">
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen(o => !o)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full text-xs font-bold uppercase text-white transition-colors"
              >
                <span>{lang === "tr" ? "🇹🇷" : lang === "en" ? "🇬🇧" : "🇪🇹"}</span>
                <span>{lang.toUpperCase()}</span>
                <span className="text-white/60 text-[10px]">▾</span>
              </button>
              {langMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setLangMenuOpen(false)} />
                  <div className="absolute right-0 top-9 z-50 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden w-44 py-1">
                    {([
                      { code: "tr", flag: "🇹🇷", label: "Türkçe" },
                      { code: "en", flag: "🇬🇧", label: "English" },
                      { code: "or", flag: "🇪🇹", label: "Afaan Oromoo" },
                      { code: "am", flag: "🇪🇹", label: "አማርኛ" },
                    ] as { code: Lang; flag: string; label: string }[]).map(({ code, flag, label }) => (
                      <button
                        key={code}
                        onClick={() => { setLang(code); setLangMenuOpen(false); }}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors",
                          lang === code
                            ? "bg-primary/10 text-primary font-semibold"
                            : "text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        <span className="text-base">{flag}</span>
                        <span className="flex-1 text-left">{label}</span>
                        {lang === code && <span className="text-primary text-xs">✓</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto py-3 px-6 no-scrollbar snap-x bg-background">
          {allTabs.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  "snap-start px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 flex-shrink-0",
                  isActive
                    ? "bg-primary text-white shadow-md shadow-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
              >
                {getLocalized(category.name, lang)}
              </button>
            );
          })}
        </div>
      </header>

      {/* Menu Grid */}
      <main className="flex-1 px-4 py-6 overflow-y-auto pb-32 bg-[#F8F5F2]">
        <div
          key={activeCategory}
          className="grid grid-cols-2 gap-4"
        >
          {filteredItems.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col bg-card rounded-[1.25rem] overflow-hidden shadow-sm border border-border/40 hover:shadow-md transition-shadow relative"
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <img 
                    src={item.image} 
                    alt={getLocalized(item.name, lang)} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                </div>
                
                <div className="p-3 flex flex-col flex-1">
                  <h3 className="font-serif font-bold text-foreground leading-tight text-sm mb-1">{getLocalized(item.name, lang)}</h3>
                  <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2 flex-1 mb-2">
                    {getLocalized(item.description, lang)}
                  </p>
                  <div className="mt-auto">
                    <span className="font-semibold text-primary">{item.price} Br</span>
                  </div>
                </div>
              </div>
          ))}
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-background via-background/95 to-transparent pointer-events-none pb-8 flex gap-4">
        <button 
          onClick={() => callWaiter.mutate()}
          disabled={callWaiter.isPending}
          className="pointer-events-auto flex-1 flex items-center justify-center gap-3 bg-secondary text-foreground py-4 rounded-2xl font-bold shadow-lg hover:scale-[0.98] active:scale-95 transition-all border border-border/50"
        >
          <Bell className="w-5 h-5" />
          <span className="text-sm tracking-wide uppercase">Garson Çağır</span>
        </button>
      </div>
    </div>
  );
}
