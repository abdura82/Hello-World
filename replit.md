# Sofra — Restoran Menüsü

Müşterilerin QR kod ile masadan sipariş verebildiği, garsonların anlık takip edebildiği ve yöneticilerin menüyü yönetebildiği dijital restoran menüsü uygulaması.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API sunucusunu çalıştır (port 8080)
- `pnpm --filter @workspace/restoran-menu run dev` — Frontend'i çalıştır (port 24236)
- `pnpm run typecheck` — tüm paketler için tip kontrolü
- `pnpm run build` — typecheck + build tüm paketler

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS v4
- UI: Radix UI + Framer Motion + Lucide React
- Routing: Wouter
- API: Express 5 (in-memory store, no DB)
- Fonts: Playfair Display (serif) + DM Sans (sans-serif)

## Where things live

- Frontend: `artifacts/restoran-menu/src/`
  - `pages/menu.tsx` — Müşteri menü sayfası (QR ile erişim)
  - `pages/waiter.tsx` — Garson paneli (PIN: 1234)
  - `pages/admin.tsx` — Yönetici paneli (PIN: 9999)
- Backend: `artifacts/api-server/src/`
  - `lib/store.ts` — In-memory veri deposu (menü, siparişler, kategoriler, tablolar)
  - `routes/index.ts` — Tüm API rotaları
- Public assets: `artifacts/restoran-menu/public/`
  - `public/images/` — Yemek görselleri
  - `public/logo.png` — Sofra logosu

## Architecture decisions

- In-memory store kullanıldı — veritabanı gerektirmez, sunucu yeniden başlatıldığında veriler sıfırlanır.
- QR giriş kapısı: Müşteriler menüye yalnızca `?qr=true` parametresiyle erişebilir; sessionStorage ile oturum tutulur.
- Çok dilli destek: Türkçe, İngilizce, Oromca, Amharca (LangMap sistemi).
- JWT benzeri token sistemi: Base64 kodlu payload, 24 saatlik süre.
- Garson ekranı 5 saniyede bir otomatik yenilenir.

## Product

- **Müşteri Menüsü** (`/masa/:tableId?qr=true`): Kategoriye göre filtreleme, sepete ekleme, garson çağırma, sipariş verme, çok dil desteği.
- **Garson Paneli** (`/garson`, PIN: 1234): Canlı sipariş ve garson çağrısı takibi, sipariş durumu güncelleme.
- **Yönetici Paneli** (`/admin`, PIN: 9999): Dashboard, sipariş listesi, menü yönetimi (CRUD), kategori yönetimi, QR kod oluşturma ve indirme.

## User preferences

- Proje Türkçe olarak geliştirilmektedir.

## Gotchas

- Menüye müşteri erişimi için URL'e `?qr=true` parametresi eklenmelidir (veya `/admin` > QR Kodlar sekmesinden QR indirilmelidir).
- In-memory store: sunucu yeniden başlatılırsa siparişler kaybolur.
- API sunucusu port 8080'de, frontend port 24236'da çalışır; proxy üzerinden `/api` ve `/` rotaları ayrıştırılır.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
