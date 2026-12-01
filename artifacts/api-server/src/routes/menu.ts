import { Router } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { readJSON, writeJSON } from "../lib/gcs";
import { MENU_DEFAULTS } from "./menu-defaults";

const JWT_SECRET = process.env.SESSION_SECRET ?? "quindici-admin-secret-2024";
const MENU_KEY = "menu";

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  /** Freitext, z. B. "14,50 €" oder "2,90 € / 5,90 €" */
  price: string;
  /** false = auf der Website ausgeblendet. Fehlt das Feld, gilt der Eintrag als aktiv. */
  active?: boolean;
}

export interface MenuCategory {
  id: string;
  kind: "food" | "drink";
  title: string;
  subtitle?: string;
  image?: string;
  items: MenuItem[];
}

const LIMITS = { name: 120, description: 400, price: 40 };

const isActive = (i: MenuItem) => i.active !== false;

function authMiddleware(req: any, res: any, next: any) {
  const token = req.headers["authorization"]?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Nicht autorisiert" });
  try { jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: "Token ungültig oder abgelaufen" }); }
}

/** Liest die Karte; legt beim allerersten Aufruf die Startdaten in der Datenbank an. */
async function readMenu(): Promise<MenuCategory[]> {
  const stored = await readJSON<MenuCategory[]>(MENU_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  const seeded = structuredClone(MENU_DEFAULTS);
  await writeJSON(MENU_KEY, seeded);
  return seeded;
}

const writeMenu = (menu: MenuCategory[]) => writeJSON(MENU_KEY, menu);

type Fields = { name: string; description: string; price: string };

/** Validiert Name/Beschreibung/Preis. Liefert eine Fehlermeldung oder die bereinigten Felder. */
function parseFields(body: any, current?: MenuItem): { error: string } | { fields: Fields } {
  const pick = (key: keyof Fields, fallback: string) =>
    typeof body?.[key] === "string" ? body[key].trim() : fallback;

  const name = pick("name", current?.name ?? "");
  const description = pick("description", current?.description ?? "");
  const price = pick("price", current?.price ?? "");

  if (!name) return { error: "Name ist erforderlich" };
  if (!price) return { error: "Preis ist erforderlich" };
  if (name.length > LIMITS.name) return { error: `Name ist zu lang (max. ${LIMITS.name} Zeichen)` };
  if (description.length > LIMITS.description) return { error: `Beschreibung ist zu lang (max. ${LIMITS.description} Zeichen)` };
  if (price.length > LIMITS.price) return { error: `Preis ist zu lang (max. ${LIMITS.price} Zeichen)` };
  return { fields: { name, description, price } };
}

const router = Router();

// ── Public: nur aktive Einträge, leere Kategorien entfallen ───────────────────

router.get("/menu", async (_req, res) => {
  const menu = await readMenu();
  const visible = menu
    .map((c) => ({ ...c, items: c.items.filter(isActive).map(({ active: _a, ...item }) => item) }))
    .filter((c) => c.items.length > 0);
  res.json(visible);
});

// ── Admin ─────────────────────────────────────────────────────────────────────

router.get("/admin/menu", authMiddleware, async (_req, res) => {
  res.json(await readMenu());
});

router.post("/admin/menu/:categoryId/items", authMiddleware, async (req, res) => {
  const menu = await readMenu();
  const cat = menu.find((c) => c.id === req.params.categoryId);
  if (!cat) return res.status(404).json({ error: "Kategorie nicht gefunden" });

  const parsed = parseFields(req.body);
  if ("error" in parsed) return res.status(400).json({ error: parsed.error });

  const item: MenuItem = {
    id: randomUUID(),
    name: parsed.fields.name,
    ...(parsed.fields.description ? { description: parsed.fields.description } : {}),
    price: parsed.fields.price,
    active: req.body?.active === false ? false : true,
  };
  cat.items.push(item);
  await writeMenu(menu);
  return res.status(201).json(cat);
});

// Reihenfolge — muss vor den "/:itemId"-Routen stehen
router.put("/admin/menu/:categoryId/reorder", authMiddleware, async (req, res) => {
  const { ids } = req.body ?? {};
  if (!Array.isArray(ids)) return res.status(400).json({ error: "ids erwartet" });
  const menu = await readMenu();
  const cat = menu.find((c) => c.id === req.params.categoryId);
  if (!cat) return res.status(404).json({ error: "Kategorie nicht gefunden" });

  const byId = new Map(cat.items.map((i) => [i.id, i]));
  const reordered: MenuItem[] = [];
  for (const id of ids) {
    const item = byId.get(id);
    if (item) { reordered.push(item); byId.delete(id); }
  }
  // Einträge, die nicht in ids vorkommen, bleiben erhalten (am Ende)
  reordered.push(...byId.values());
  cat.items = reordered;
  await writeMenu(menu);
  return res.json(cat);
});

router.put("/admin/menu/:categoryId/items/:itemId", authMiddleware, async (req, res) => {
  const menu = await readMenu();
  const cat = menu.find((c) => c.id === req.params.categoryId);
  const idx = cat ? cat.items.findIndex((i) => i.id === req.params.itemId) : -1;
  if (!cat || idx === -1) return res.status(404).json({ error: "Nicht gefunden" });

  const current = cat.items[idx];
  const parsed = parseFields(req.body, current);
  if ("error" in parsed) return res.status(400).json({ error: parsed.error });

  const { description, ...rest } = parsed.fields;
  const { description: _old, ...withoutDescription } = current;
  cat.items[idx] = {
    ...withoutDescription,
    ...rest,
    ...(description ? { description } : {}),
    active: typeof req.body?.active === "boolean" ? req.body.active : isActive(current),
  };
  await writeMenu(menu);
  return res.json(cat);
});

router.patch("/admin/menu/:categoryId/items/:itemId/active", authMiddleware, async (req, res) => {
  const { active } = req.body ?? {};
  if (typeof active !== "boolean") return res.status(400).json({ error: "active (boolean) erwartet" });
  const menu = await readMenu();
  const cat = menu.find((c) => c.id === req.params.categoryId);
  const item = cat?.items.find((i) => i.id === req.params.itemId);
  if (!cat || !item) return res.status(404).json({ error: "Nicht gefunden" });
  item.active = active;
  await writeMenu(menu);
  return res.json(cat);
});

router.delete("/admin/menu/:categoryId/items/:itemId", authMiddleware, async (req, res) => {
  const menu = await readMenu();
  const cat = menu.find((c) => c.id === req.params.categoryId);
  const idx = cat ? cat.items.findIndex((i) => i.id === req.params.itemId) : -1;
  if (!cat || idx === -1) return res.status(404).json({ error: "Nicht gefunden" });
  cat.items.splice(idx, 1);
  await writeMenu(menu);
  return res.json(cat);
});

export default router;
