
export interface LangMap { tr: string; en: string; or: string; am: string; }

export interface MenuItem {
  id: string;
  name: LangMap;
  description: LangMap;
  price: number;
  category: string;   // category key e.g. "starters"
  image: string;
}

export interface Category {
  id: string;        // e.g. "starters"
  name: LangMap;
  order: number;
}

export interface Table {
  id: string;
  number: number;
  location: string;
  status: "available" | "occupied";
  activeOrderCount: number;
}

export interface OrderItem {
  menuItemId: string;
  quantity: number;
  note?: string;
  name?: any; // Cache name for easy display (can be string or LangMap)
  price?: number; // Cache price at time of order
}

export type OrderStatus = "bekliyor" | "hazirlaniyor" | "teslim edildi" | "iptal";

export interface Order {
  id: string;
  tableId: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  totalPrice: number;
}

export interface WaiterCall {
  tableId: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  role: "waiter" | "admin";
  expiresAt: number;
}

class Store {
  tables: Table[] = [];
  menu: MenuItem[] = [];
  categories: Category[] = [];
  orders: Order[] = [];
  waiterCalls: WaiterCall[] = [];
  sessions: AuthSession[] = [];

  constructor() {
    this.init();
  }

  private init() {
    // Initialize Categories
    this.categories = [
      { id: "all",      name: { tr: "Tümü",          en: "All",         or: "Hundumaa",           am: "ሁሉም"          }, order: 0 },
      { id: "starters", name: { tr: "Başlangıçlar",  en: "Starters",    or: "Calqabee",           am: "ቀዳሚ ምግቦች"    }, order: 1 },
      { id: "main",     name: { tr: "Ana Yemekler",  en: "Main Dishes", or: "Nyaata Gurguddaa",   am: "ዋና ምግቦች"      }, order: 2 },
      { id: "grill",    name: { tr: "Izgara",         en: "Grill",       or: "Barbacuu",           am: "ጥብስ"          }, order: 3 },
      { id: "drinks",   name: { tr: "İçecekler",      en: "Drinks",      or: "Dhugaatii",          am: "መጠጦች"         }, order: 4 },
      { id: "desserts", name: { tr: "Tatlılar",       en: "Desserts",    or: "Meesha Baasa",       am: "ጣፋጭ ምግቦች"   }, order: 5 },
    ];

    // Initialize 10 tables
    const locations = ["Pencere", "Bahçe", "Bahçe Köşesi", "İç Salon", "Giriş", "Pencere", "İç Salon", "Bahçe", "Balkon", "Balkon"];
    for (let i = 1; i <= 10; i++) {
      this.tables.push({
        id: i.toString(),
        number: i,
        location: locations[i - 1] || "İç Salon",
        status: "available",
        activeOrderCount: 0,
      });
    }

    // Initialize Menu
    this.menu = [
      // Starters
      { id: "mercimek", name: {tr:"Mercimek Çorbası", en:"Lentil Soup", or:"Suuqii Adaamii", am:"ምስር ሾርባ"}, description: {tr:"Geleneksel kırmızı mercimek çorbası", en:"Traditional red lentil soup", or:"Suuqii adaamii aadaa", am:"ባህላዊ ቀይ ምስር ሾርባ"}, price: 45, category: "starters", image: "/images/mercimek.png" },
      { id: "humus", name: {tr:"Humus", en:"Hummus", or:"Humuus", am:"ሆሙስ"}, description: {tr:"Tahinli nohut ezmesi, zeytinyağı", en:"Chickpea dip with tahini and olive oil", or:"Midhaan lafa irra wajjin taahiniifi zayita olive", am:"ከጣሂኒና ወይራ ዘይት ጋር የተዘጋጀ ሽምብራ"}, price: 55, category: "starters", image: "/images/humus.png" },
      { id: "cacik", name: {tr:"Cacık", en:"Cacık", or:"Cacık", am:"ካጃክ"}, description: {tr:"Yoğurt, salatalık, nane", en:"Yogurt with cucumber and mint", or:"Yogurtii, cucumberii, minta", am:"እርጎ፣ ዱባና የናናዓ ቅጠሎች"}, price: 35, category: "starters", image: "/images/cacik.png" },
      { id: "sigara-boregi", name: {tr:"Sigara Böreği", en:"Cheese Rolls", or:"Sigara Böreği", am:"ሲጋራ ቦሬዪ"}, description: {tr:"Çıtır yufkalı peynirli börek", en:"Crispy filo pastry with cheese filling", or:"Burqaa phaylloo danda'aa fi guutuu cheesii", am:"ሂበን ተሞልቶ የተጠበሰ ፓስቲ"}, price: 65, category: "starters", image: "/images/sigara-boregi.png" },
      
      // Main
      { id: "kuzu-guvec", name: {tr:"Kuzu Güveç", en:"Lamb Stew", or:"Suuqii Hoolaa", am:"የበግ ስቱ"}, description: {tr:"Fırında kuzu eti, sebzeler", en:"Oven-baked lamb with vegetables", or:"Hoolaa ovenii fi midhaanota", am:"አትክልቶቻቸው ጋር ምድጃ ላይ የበሰለ የበግ ሥጋ"}, price: 185, category: "main", image: "/images/kuzu-guvec.png" },
      { id: "karniyarik", name: {tr:"Karnıyarık", en:"Stuffed Eggplant", or:"Biqiltu Guutame", am:"የተሞላ ሕምባሻ"}, description: {tr:"Kıymalı patlıcan dolması", en:"Eggplant stuffed with minced meat", or:"Biqiltu foon cirameen guutame", am:"በተፈጨ ሥጋ የተሞላ ሕምባሻ"}, price: 145, category: "main", image: "/images/karniyarik.png" },
      { id: "imam-bayildi", name: {tr:"İmam Bayıldı", en:"İmam Bayıldı", or:"İmam Bayıldı", am:"ኢማም ባይልዲ"}, description: {tr:"Zeytinyağlı patlıcan", en:"Braised eggplant with olive oil", or:"Biqiltu zayita oliveen eegame", am:"በወይራ ዘይት የተዘጋጀ ሕምባሻ"}, price: 125, category: "main", image: "/images/imam-bayildi.png" },
      { id: "manti", name: {tr:"Mantı", en:"Turkish Dumplings", or:"Mantii", am:"ማንቲ"}, description: {tr:"El yapımı Türk mantısı, yoğurt", en:"Handmade Turkish dumplings with yogurt", or:"Mantii Turk harkaan tolche, yogurtii", am:"ከእርጎ ጋር የቱርክ ዱምፕሊንግ"}, price: 135, category: "main", image: "/images/manti.png" },
      
      // Grill
      { id: "adana-kebap", name: {tr:"Adana Kebap", en:"Adana Kebab", or:"Adana Kebap", am:"አዳና ከባብ"}, description: {tr:"Acılı kıyma kebabı, lavaş", en:"Spicy minced meat kebab with lavash", or:"Kebabii foon ciramee fi laavaashii", am:"ስለቻ ሥጋ ቀቤ ኬባብ"}, price: 175, category: "grill", image: "/images/adana-kebap.png" },
      { id: "kofte", name: {tr:"Köfte", en:"Meatballs", or:"Köfte", am:"ኮፍቴ"}, description: {tr:"Izgara köfte, domates, biber", en:"Grilled meatballs with tomato and pepper", or:"Köftee grilii, tomeatii fi bibaraa", am:"ቲማቲምና ፍርፍር ጋር ስለቻ ሥጋ"}, price: 155, category: "grill", image: "/images/kofte.png" },
      { id: "tavuk-sis", name: {tr:"Tavuk Şiş", en:"Chicken Skewer", or:"Lukkuu Shashiif", am:"ሲሽ ዶሮ"}, description: {tr:"Marine edilmiş tavuk şiş", en:"Marinated chicken on skewer", or:"Lukkuu siizamame shashiif", am:"ማሪኔ የተደረገ ሲሽ ዶሮ"}, price: 145, category: "grill", image: "/images/tavuk-sis.png" },
      { id: "kuzu-pirzola", name: {tr:"Kuzu Pirzola", en:"Lamb Chops", or:"Qophii Hoolaa", am:"የበግ ሞቅ"}, description: {tr:"Izgara kuzu pirzola", en:"Grilled lamb chops", or:"Qophii hoolaa grilii", am:"የተጠበሰ የበግ ሞቅ"}, price: 225, category: "grill", image: "/images/kuzu-pirzola.png" },
      
      // Drinks
      { id: "ayran", name: {tr:"Ayran", en:"Ayran", or:"Ayran", am:"አይራን"}, description: {tr:"Soğuk ev yapımı ayran", en:"Cold homemade yogurt drink", or:"Dhugaatii yogurtii manaa qorraa", am:"ቀዝቃዛ ቤት ውስጥ የተሰራ እርጎ መጠጥ"}, price: 25, category: "drinks", image: "/images/ayran.png" },
      { id: "turk-cayi", name: {tr:"Türk Çayı", en:"Turkish Tea", or:"Shaayii Turk", am:"ቱርካዊ ሻይ"}, description: {tr:"Demleme Türk çayı", en:"Brewed Turkish black tea", or:"Shaayii Turk bilcummaa", am:"የቱርክ ጥቁር ሻይ"}, price: 15, category: "drinks", image: "/images/turk-cayi.png" },
      { id: "turk-kahvesi", name: {tr:"Türk Kahvesi", en:"Turkish Coffee", or:"Buna Turk", am:"ቱርካዊ ቡና"}, description: {tr:"Geleneksel Türk kahvesi", en:"Traditional Turkish coffee", or:"Buna Turk aadaa", am:"ባህላዊ ቱርካዊ ቡና"}, price: 35, category: "drinks", image: "/images/turk-kahvesi.png" },
      { id: "limonata", name: {tr:"Limonata", en:"Lemonade", or:"Dhugaatii Liimoo", am:"ሎሚ ጭማቂ"}, description: {tr:"Taze sıkılmış limonata", en:"Freshly squeezed lemonade", or:"Liimoo cuqqaalamee haaraa", am:"ትኩስ ሎሚ ጭማቂ"}, price: 45, category: "drinks", image: "/images/limonata.png" },
      
      // Desserts
      { id: "baklava", name: {tr:"Baklava", en:"Baklava", or:"Baklava", am:"ባቅላዋ"}, description: {tr:"Fıstıklı baklava, kaymak", en:"Pistachio baklava with clotted cream", or:"Baklavaa pistachioo fi kaymakii", am:"ፒስቴቺዮ ባቅላዋ ከዝናብ ቅቤ ጋር"}, price: 85, category: "desserts", image: "/images/baklava.png" },
      { id: "sutlac", name: {tr:"Sütlaç", en:"Rice Pudding", or:"Midhaan Aannan", am:"የሩዝ ብቃ"}, description: {tr:"Fırın sütlaç, tarçın", en:"Baked rice pudding with cinnamon", or:"Midhaan aannan ovenii fi dallacha", am:"ቅርፋፋ ጋር የምድጃ የሩዝ ብቃ"}, price: 65, category: "desserts", image: "/images/sutlac.png" },
      { id: "kunefe", name: {tr:"Künefe", en:"Künefe", or:"Künefe", am:"ኩነፌ"}, description: {tr:"Peynirli künefe, şerbet", en:"Cheese künefe with syrup", or:"Küneefee cheesii fi sirapii", am:"ሺርቤ ጋር ሂበን ኩነፌ"}, price: 95, category: "desserts", image: "/images/kunefe.png" },
      { id: "dondurma", name: {tr:"Dondurma", en:"Ice Cream", or:"Baratukkoo", am:"አይስ ክሬም"}, description: {tr:"El yapımı dondurma", en:"Handmade ice cream", or:"Baratukkoo harkaan tolche", am:"ቤት ውስጥ የተሰራ አይስ ክሬም"}, price: 55, category: "desserts", image: "/images/dondurma.png" },
    ];
  }

  // Helper to update activeOrderCount for tables
  updateTableStats() {
    for (const table of this.tables) {
      const activeOrders = this.orders.filter(o => o.tableId === table.id && o.status !== "teslim edildi" && o.status !== "iptal");
      table.activeOrderCount = activeOrders.length;
      table.status = table.activeOrderCount > 0 ? "occupied" : "available";
    }
  }
}

export const store = new Store();
