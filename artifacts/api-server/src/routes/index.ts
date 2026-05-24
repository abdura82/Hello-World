import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import healthRouter from "./health";
import { store, type OrderStatus } from "../lib/store";

const router: IRouter = Router();

router.use(healthRouter);

// --- Auth Helpers ---
const generateToken = (role: string) => {
  const exp = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  const payload = JSON.stringify({ role, exp });
  return Buffer.from(payload).toString("base64");
};

const verifyToken = (token: string) => {
  try {
    const payload = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
};

const authMiddleware = (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.split(" ")[1];
  const payload = verifyToken(token);
  if (!payload || !roles.includes(payload.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  (req as any).user = payload;
  next();
};

// --- Auth ---
router.post("/auth/login", (req, res) => {
  const { role, pin } = req.body;
  if (role === "waiter" && pin === "1234") {
    res.json({ token: generateToken("waiter"), role: "waiter" });
  } else if (role === "admin" && pin === "9999") {
    res.json({ token: generateToken("admin"), role: "admin" });
  } else {
    res.status(401).json({ error: "Invalid PIN" });
  }
});

// --- Tables ---
router.get("/tables", (req, res) => {
  store.updateTableStats();
  res.json(store.tables);
});

router.get("/tables/:id", (req, res) => {
  const table = store.tables.find(t => t.id === req.params.id);
  if (!table) {
    res.status(404).json({ error: "Table not found" });
    return;
  }
  
  const activeOrders = store.orders.filter(o => o.tableId === req.params.id && o.status !== "teslim edildi" && o.status !== "iptal");
  res.json({ ...table, activeOrders });
});

// --- Orders ---
router.get("/orders", (req, res) => {
  const { tableId } = req.query;
  let orders = store.orders;
  if (tableId) {
    orders = orders.filter(o => o.tableId === tableId);
  }
  res.json(orders);
});

router.post("/orders", (req, res) => {
  const { tableId, items } = req.body;
  if (!tableId || !items || !Array.isArray(items)) {
    res.status(400).json({ error: "Invalid order data" });
    return;
  }

  const orderItems = items.map((item: any) => {
    const menuItem = store.menu.find(m => m.id === item.menuItemId);
    const cachedName = menuItem?.name?.tr || menuItem?.name || "Unknown";
    return {
      ...item,
      name: cachedName,
      price: menuItem?.price || 0
    };
  });

  const totalPrice = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const newOrder = {
    id: Math.random().toString(36).substr(2, 9),
    tableId,
    items: orderItems,
    status: "bekliyor" as OrderStatus,
    createdAt: new Date().toISOString(),
    totalPrice
  };

  store.orders.push(newOrder);
  store.updateTableStats();
  res.status(201).json(newOrder);
});

router.patch("/orders/:id", (req, res) => {
  const { status } = req.body;
  const order = store.orders.find(o => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  order.status = status;
  store.updateTableStats();
  res.json(order);
});

router.delete("/orders/:id", (req, res) => {
  const index = store.orders.findIndex(o => o.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  store.orders.splice(index, 1);
  store.updateTableStats();
  res.status(204).send();
});

// --- Menu ---
router.get("/menu", (req, res) => {
  res.json(store.menu);
});

// --- Categories ---
router.get("/categories", (req, res) => {
  const categories = store.categories
    .filter(c => c.id !== "all")
    .sort((a, b) => a.order - b.order);
  res.json(categories);
});

router.put("/categories/:id", authMiddleware(["admin"]), (req, res) => {
  const index = store.categories.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  store.categories[index] = { ...req.body, id: req.params.id };
  res.json(store.categories[index]);
});

router.post("/menu", authMiddleware(["admin"]), (req, res) => {
  const newItem = { ...req.body, id: req.body.id || Math.random().toString(36).substr(2, 9) };
  store.menu.push(newItem);
  res.status(201).json(newItem);
});

router.put("/menu/:id", authMiddleware(["admin"]), (req, res) => {
  const index = store.menu.findIndex(m => m.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Menu item not found" });
    return;
  }

  store.menu[index] = { ...req.body, id: req.params.id };
  res.json(store.menu[index]);
});

router.delete("/menu/:id", authMiddleware(["admin"]), (req, res) => {
  const index = store.menu.findIndex(m => m.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Menu item not found" });
    return;
  }

  store.menu.splice(index, 1);
  res.status(204).send();
});

// --- Waiter Calls ---
router.post("/waiter-call", (req, res) => {
  const { tableId } = req.body;
  if (!tableId) {
    res.status(400).json({ error: "tableId is required" });
    return;
  }

  // Prevent duplicates
  if (!store.waiterCalls.some(c => c.tableId === tableId)) {
    store.waiterCalls.push({ tableId, createdAt: new Date().toISOString() });
  }
  res.status(201).json({ success: true });
});

router.get("/waiter-calls", (req, res) => {
  res.json(store.waiterCalls);
});

router.delete("/waiter-calls/:tableId", (req, res) => {
  const index = store.waiterCalls.findIndex(c => c.tableId === req.params.tableId);
  if (index === -1) {
    res.status(404).json({ error: "Call not found" });
    return;
  }

  store.waiterCalls.splice(index, 1);
  res.status(204).send();
});

// --- QR Codes ---
router.get("/qr", (req, res) => {
  const origin = req.headers.origin || "";
  const qrCodes = store.tables.map(t => ({
    tableId: t.id,
    tableNumber: t.number,
    url: `${origin}/masa/${t.id}`
  }));
  res.json(qrCodes);
});

export default router;
