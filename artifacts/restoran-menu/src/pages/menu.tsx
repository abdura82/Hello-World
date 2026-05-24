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
      <header className="px-6 pt-8 pb-6 bg-background sticky top-0 z-20 border-b border-border/40 backdrop-blur-xl bg-background/90">
        <div className="flex justify-between items-center mb-6">
          <img src="/logo.png" alt="Sofra Logo" className="h-20 object-contain drop-shadow-sm" />
          
          <div className="relative">
            <button
              onClick={() => {
                const order: Lang[] = ["tr", "en", "or", "am"];
                setLang(order[(order.indexOf(lang) + 1) % order.length]);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/60 hover:bg-secondary border border-border/50 rounded-full text-xs font-bold uppercase text-foreground transition-colors shadow-sm"
            >
              <span className="w-4 text-center">{lang === "tr" ? "🇹🇷" : lang === "en" ? "🇬🇧" : lang === "or" ? "🇪🇹" : "🇪🇹"}</span>
              <span>{lang}</span>
            </button>
          </div>
        </div>
        
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl font-bold text-primary tracking-tight">Sofra</h1>
            <p className="text-muted-foreground text-sm mt-1 font-medium tracking-wide">Menü</p>
          </div>
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative p-3 bg-secondary/50 hover:bg-secondary/80 text-foreground rounded-full transition-colors border border-border/50 shadow-sm"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartTotalItems > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                {cartTotalItems}
              </span>
            )}
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-6 px-6 no-scrollbar snap-x">
          {allTabs.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  "snap-start relative px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 flex-shrink-0 flex items-center gap-2",
                  isActive ? "text-primary-foreground shadow-md shadow-primary/25" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-primary rounded-full -z-10"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <span>{getLocalized(category.name, lang)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Menu Grid */}
      <main className="flex-1 px-4 py-6 overflow-y-auto pb-32 bg-[#F8F5F2]">
        <motion.div 
          layout
          className="grid grid-cols-2 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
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
                  
                  <button
                    onClick={() => toggleFavorite(item.id)}
                    className="absolute top-2 right-2 p-2 bg-background/80 backdrop-blur-md rounded-full text-muted-foreground hover:text-red-500 transition-colors shadow-sm"
                  >
                    <Heart 
                      className={cn("w-4 h-4 transition-transform active:scale-75", favorites.has(item.id) && "fill-red-500 text-red-500")} 
                    />
                  </button>
                </div>
                
                <div className="p-3 flex flex-col flex-1">
                  <h3 className="font-serif font-bold text-foreground leading-tight text-sm mb-1">{getLocalized(item.name, lang)}</h3>
                  <p className="text-[11px] text-muted-foreground leading-snug line-clamp-2 flex-1 mb-2">
                    {getLocalized(item.description, lang)}
                  </p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="font-semibold text-primary">Br {item.price}</span>
                    <button 
                      onClick={() => addToCart(item.id)}
                      className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-foreground hover:bg-primary hover:text-white transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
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
        {cartTotalItems > 0 && (
          <button 
            onClick={() => setIsCartOpen(true)}
            className="pointer-events-auto flex-1 flex items-center justify-center gap-3 bg-primary text-white py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[0.98] active:scale-95 transition-all"
          >
            <span className="text-sm tracking-wide uppercase">Sepet ({cartTotalItems})</span>
          </button>
        )}
      </div>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="absolute inset-0 bg-black/60 z-40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute bottom-0 inset-x-0 bg-background rounded-t-3xl z-50 flex flex-col max-h-[85dvh]"
            >
              <div className="p-4 border-b border-border/40 flex justify-between items-center bg-background rounded-t-3xl sticky top-0">
                <h2 className="font-serif text-xl font-bold text-foreground">Siparişiniz</h2>
                <button onClick={() => setIsCartOpen(false)} className="p-2 bg-secondary rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {Object.entries(cart).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingBag className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p>Sepetiniz boş</p>
                  </div>
                ) : (
                  Object.entries(cart).map(([id, qty]) => {
                    const item = menuData.find(i => i.id === id);
                    if (!item) return null;
                    return (
                      <div key={id} className="flex items-center gap-4 bg-card p-3 rounded-2xl border border-border/40">
                        <img src={item.image} alt={getLocalized(item.name, lang)} className="w-16 h-16 rounded-xl object-cover" />
                        <div className="flex-1">
                          <h4 className="font-bold text-sm">{getLocalized(item.name, lang)}</h4>
                          <p className="text-primary font-semibold text-sm">Br {item.price * qty}</p>
                        </div>
                        <div className="flex items-center gap-3 bg-secondary rounded-full p-1">
                          <button onClick={() => removeFromCart(id)} className="w-7 h-7 rounded-full bg-background flex items-center justify-center shadow-sm">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold text-sm w-4 text-center">{qty}</span>
                          <button onClick={() => addToCart(id)} className="w-7 h-7 rounded-full bg-background flex items-center justify-center shadow-sm">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              
              {cartTotalItems > 0 && (
                <div className="p-6 bg-background border-t border-border/40 sticky bottom-0">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-muted-foreground font-medium">Toplam</span>
                    <span className="font-serif text-2xl font-bold text-foreground">Br {cartTotalPrice}</span>
                  </div>
                  <button 
                    onClick={() => createOrder.mutate()}
                    disabled={createOrder.isPending}
                    className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-[0.98] active:scale-95 transition-all"
                  >
                    {createOrder.isPending ? "Sipariş İletiliyor..." : "Siparişi Onayla"}
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
