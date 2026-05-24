import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Clock, CheckCircle, ChefHat, XCircle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useInterval } from "@/hooks/use-interval";

const API_BASE = "/api";

export default function WaiterPage() {
  const [pin, setPin] = useState("");
  const [isLogged, setIsLogged] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === "1234") {
      setIsLogged(true);
      setError("");
    } else {
      setError("Hatalı PIN");
    }
  };

  if (!isLogged) {
    return (
      <div className="min-h-[100dvh] bg-zinc-950 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl max-w-sm w-full text-center"
        >
          <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <ChefHat className="w-8 h-8 text-zinc-400" />
          </div>
          <h1 className="text-2xl font-semibold text-white mb-2">Garson Paneli</h1>
          <p className="text-zinc-400 text-sm mb-8">Devam etmek için PIN giriniz</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full bg-zinc-950 border border-zinc-800 text-center text-3xl tracking-widest text-white rounded-xl py-4 outline-none focus:border-zinc-600 transition-colors"
              autoFocus
            />
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button
              type="submit"
              className="w-full bg-white text-black font-semibold py-4 rounded-xl hover:bg-zinc-200 transition-colors active:scale-[0.98]"
            >
              Giriş Yap
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return <WaiterDashboard onLogout={() => setIsLogged(false)} />;
}

function WaiterDashboard({ onLogout }: { onLogout: () => void }) {
  const queryClient = useQueryClient();

  const { data: calls = [] } = useQuery({
    queryKey: ["waiter-calls"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/waiter-calls`);
      if (!res.ok) return [];
      return res.json() as Promise<any[]>;
    }
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/orders`);
      if (!res.ok) return [];
      return res.json() as Promise<any[]>;
    }
  });

  useInterval(() => {
    queryClient.invalidateQueries({ queryKey: ["waiter-calls"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
  }, 5000);

  const clearCall = useMutation({
    mutationFn: async (tableId: string) => {
      await fetch(`${API_BASE}/waiter-calls/${tableId}`, { method: "DELETE" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["waiter-calls"] })
  });

  const updateOrder = useMutation({
    mutationFn: async ({ id, status }: { id: string, status: string }) => {
      await fetch(`${API_BASE}/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] })
  });

  const activeOrders = orders.filter(o => o.status !== "teslim edildi" && o.status !== "iptal");
  const groupedOrders = activeOrders.reduce((acc, order) => {
    if (!acc[order.tableId]) acc[order.tableId] = [];
    acc[order.tableId].push(order);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-300 font-sans p-4 md:p-8">
      <header className="flex items-center justify-between mb-8 max-w-6xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Garson Ekranı</h1>
          <p className="text-zinc-500 mt-1">Canlı sipariş ve çağrı takibi</p>
        </div>
        <button 
          onClick={onLogout}
          className="p-3 bg-zinc-900 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Calls — always visible */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <span className="relative flex items-center justify-center">
              <Bell className={`w-5 h-5 ${calls.length > 0 ? "text-amber-400" : "text-zinc-500"}`} />
              {calls.length > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-ping" />
              )}
            </span>
            Garson Çağrıları
            {calls.length > 0 && (
              <span className="ml-1 bg-amber-500 text-amber-950 text-xs font-bold px-2 py-0.5 rounded-full">
                {calls.length}
              </span>
            )}
          </h2>

          {calls.length === 0 ? (
            <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-2xl p-6 text-center">
              <Bell className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
              <p className="text-zinc-600 text-sm">Şu an bekleyen çağrı yok</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <AnimatePresence>
                {calls.map((call) => (
                  <motion.div
                    key={call.tableId}
                    layout
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex items-center justify-between"
                    style={{ boxShadow: "0 0 20px rgba(245,158,11,0.12)" }}
                  >
                    <div>
                      <p className="text-amber-400 font-bold text-xl">Masa {call.tableId}</p>
                      <p className="text-amber-500/70 text-sm flex items-center gap-1">
                        <span className="inline-block w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                        Çağırıyor
                      </p>
                    </div>
                    <button
                      onClick={() => clearCall.mutate(call.tableId)}
                      data-testid={`btn-clear-call-${call.tableId}`}
                      className="p-3 bg-amber-500 text-amber-950 rounded-xl hover:bg-amber-400 transition-colors"
                    >
                      <CheckCircle className="w-6 h-6" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Orders */}
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-zinc-400" />
            Aktif Siparişler
          </h2>
          
          {Object.keys(groupedOrders).length === 0 ? (
            <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-3xl p-12 text-center">
              <ChefHat className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
              <p className="text-zinc-500">Bekleyen sipariş yok</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Object.entries(groupedOrders).map(([tableId, tableOrders]: [string, any[]]) => (
                <div key={tableId} className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-zinc-800 bg-zinc-800/20">
                    <h3 className="text-xl font-bold text-white">Masa {tableId}</h3>
                  </div>
                  <div className="p-4 space-y-4 flex-1">
                    {tableOrders.map(order => (
                      <div key={order.id} className="bg-zinc-950 border border-zinc-800 p-4 rounded-2xl">
                        <div className="flex justify-between items-start mb-3">
                          <span className={cn(
                            "px-2.5 py-1 text-xs font-bold rounded-full uppercase tracking-wider",
                            order.status === "bekliyor" ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-400"
                          )}>
                            {order.status}
                          </span>
                          <span className="text-zinc-500 text-xs">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <ul className="space-y-2 mb-4">
                          {order.items.map((item: any, i: number) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <span className="text-zinc-500 font-medium">{item.quantity}x</span>
                              <span className="text-zinc-300">{item.menuItemName || `Item ${item.menuItemId}`}</span>
                            </li>
                          ))}
                        </ul>
                        
                        <div className="flex gap-2 pt-3 border-t border-zinc-800">
                          {order.status === "bekliyor" && (
                            <button
                              onClick={() => updateOrder.mutate({ id: order.id, status: "hazirlaniyor" })}
                              className="flex-1 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 py-2 rounded-xl text-sm font-semibold transition-colors"
                            >
                              Hazırlanıyor
                            </button>
                          )}
                          {order.status === "hazirlaniyor" && (
                            <button
                              onClick={() => updateOrder.mutate({ id: order.id, status: "teslim edildi" })}
                              className="flex-1 bg-green-500/10 text-green-400 hover:bg-green-500/20 py-2 rounded-xl text-sm font-semibold transition-colors"
                            >
                              Teslim Edildi
                            </button>
                          )}
                          <button
                            onClick={() => updateOrder.mutate({ id: order.id, status: "iptal" })}
                            className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl transition-colors"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
