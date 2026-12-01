import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";

// In-memory stand-in for the PostgreSQL-backed storage layer
const store = new Map<string, unknown>();
vi.mock("../lib/gcs", () => ({
  readJSON: async (key: string) => (store.has(key) ? structuredClone(store.get(key)) : null),
  writeJSON: async (key: string, data: unknown) => { store.set(key, structuredClone(data)); },
}));

import menuRouter, { type MenuCategory } from "./menu";
import { MENU_DEFAULTS } from "./menu-defaults";

const token = jwt.sign({ sub: "admin" }, process.env.SESSION_SECRET ?? "quindici-admin-secret-2024");
const auth = { Authorization: `Bearer ${token}` };

const app = express();
app.use(express.json());
app.use("/api", menuRouter);

const publicMenu = async (): Promise<MenuCategory[]> => (await request(app).get("/api/menu")).body;
const adminMenu = async (): Promise<MenuCategory[]> => (await request(app).get("/api/admin/menu").set(auth)).body;
const cat = (menu: MenuCategory[], id: string) => menu.find((c) => c.id === id)!;

describe("menu: seeding", () => {
  beforeEach(() => store.clear());

  it("first read seeds the current menu into storage and serves it unchanged", async () => {
    const menu = await publicMenu();
    expect(menu).toHaveLength(13);
    expect(menu.reduce((n, c) => n + c.items.length, 0)).toBe(82);
    expect(store.has("menu")).toBe(true);
    expect(cat(menu, "pizza").items[0]).toEqual({ id: "pizza-1", name: "Margherita", description: "Tomatensauce und Mozzarella", price: "12,50 €" });
  });

  it("once stored, edits win over the code defaults", async () => {
    await publicMenu();
    await request(app).delete("/api/admin/menu/pesce/items/pesce-1").set(auth);
    const menu = await publicMenu();
    expect(cat(menu, "pesce").items.map((i) => i.id)).toEqual(["pesce-2"]);
  });

  it("defaults have unique ids per category and a price on every item", () => {
    for (const c of MENU_DEFAULTS) {
      const ids = c.items.map((i) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const i of c.items) expect(i.price.length).toBeGreaterThan(0);
    }
  });
});

describe("menu: admin CRUD", () => {
  beforeEach(() => store.clear());

  it("admin endpoints require auth", async () => {
    expect((await request(app).get("/api/admin/menu")).status).toBe(401);
    expect((await request(app).post("/api/admin/menu/pizza/items").send({ name: "x", price: "1" })).status).toBe(401);
    expect((await request(app).delete("/api/admin/menu/pizza/items/pizza-1")).status).toBe(401);
  });

  it("adds an item (appended, active by default, trimmed) and it shows on the public menu", async () => {
    const r = await request(app).post("/api/admin/menu/pizza/items").set(auth)
      .send({ name: "  Salsiccia e Friarielli ", description: " Mozzarella, Wurst und Brokkoli ", price: " 17,50 € " });
    expect(r.status).toBe(201);
    const added = r.body.items.at(-1);
    expect(added).toMatchObject({ name: "Salsiccia e Friarielli", description: "Mozzarella, Wurst und Brokkoli", price: "17,50 €", active: true });
    expect(added.id).toBeTruthy();

    const pub = cat(await publicMenu(), "pizza").items.at(-1)!;
    expect(pub.name).toBe("Salsiccia e Friarielli");
    expect("active" in pub).toBe(false); // internal flag is not leaked
  });

  it("can add an item as inactive (prepared, not yet visible)", async () => {
    const r = await request(app).post("/api/admin/menu/dolci/items").set(auth).send({ name: "Cassata", price: "7,90 €", active: false });
    expect(r.body.items.at(-1).active).toBe(false);
    expect(cat(await publicMenu(), "dolci").items.map((i) => i.name)).not.toContain("Cassata");
    expect(cat(await adminMenu(), "dolci").items.map((i) => i.name)).toContain("Cassata");
  });

  it("validates name/price/length and unknown category", async () => {
    const post = (cid: string, body: object) => request(app).post(`/api/admin/menu/${cid}/items`).set(auth).send(body);
    expect((await post("pizza", { name: "  ", price: "1 €" })).status).toBe(400);
    expect((await post("pizza", { name: "X", price: "" })).status).toBe(400);
    expect((await post("pizza", { name: "X".repeat(121), price: "1 €" })).status).toBe(400);
    expect((await post("pizza", { name: "X", price: "1 €", description: "d".repeat(401) })).status).toBe(400);
    expect((await post("nope", { name: "X", price: "1 €" })).status).toBe(404);
    expect(cat(await adminMenu(), "pizza").items).toHaveLength(14); // nothing was added
  });

  it("edits an item, keeps its position + active state, and can clear the description", async () => {
    await request(app).patch("/api/admin/menu/pizza/items/pizza-2/active").set(auth).send({ active: false });
    const r = await request(app).put("/api/admin/menu/pizza/items/pizza-2").set(auth).send({ name: "Bufalina", description: "", price: "17,00 €" });
    expect(r.status).toBe(200);
    expect(r.body.items[1]).toEqual({ id: "pizza-2", name: "Bufalina", price: "17,00 €", active: false });
    expect((await request(app).put("/api/admin/menu/pizza/items/pizza-2").set(auth).send({ name: "", price: "1" })).status).toBe(400);
    expect((await request(app).put("/api/admin/menu/pizza/items/zzz").set(auth).send({ name: "a", price: "1" })).status).toBe(404);
  });

  it("deletes an item and 404s for unknown ones", async () => {
    const r = await request(app).delete("/api/admin/menu/carne/items/carne-1").set(auth);
    expect(r.status).toBe(200);
    expect(r.body.items.map((i: any) => i.id)).toEqual(["carne-2", "carne-3"]);
    expect((await request(app).delete("/api/admin/menu/carne/items/carne-1").set(auth)).status).toBe(404);
  });
});

describe("menu: aktiv/inaktiv + Reihenfolge", () => {
  beforeEach(() => store.clear());

  it("inactive items disappear from the public menu but stay in the admin list; reactivating brings them back", async () => {
    await request(app).patch("/api/admin/menu/pasta/items/pasta-1/active").set(auth).send({ active: false });
    expect(cat(await publicMenu(), "pasta").items.map((i) => i.id)).not.toContain("pasta-1");
    expect(cat(await adminMenu(), "pasta").items.find((i) => i.id === "pasta-1")!.active).toBe(false);

    await request(app).patch("/api/admin/menu/pasta/items/pasta-1/active").set(auth).send({ active: true });
    expect(cat(await publicMenu(), "pasta").items.map((i) => i.id)).toContain("pasta-1");
  });

  it("a category with no active items is hidden publicly (but not in admin)", async () => {
    await request(app).patch("/api/admin/menu/pesce/items/pesce-1/active").set(auth).send({ active: false });
    await request(app).patch("/api/admin/menu/pesce/items/pesce-2/active").set(auth).send({ active: false });
    expect((await publicMenu()).map((c) => c.id)).not.toContain("pesce");
    expect((await adminMenu()).map((c) => c.id)).toContain("pesce");
  });

  it("rejects non-boolean active and unknown ids", async () => {
    const patch = (url: string, body: object) => request(app).patch(url).set(auth).send(body);
    expect((await patch("/api/admin/menu/pasta/items/pasta-1/active", { active: "no" })).status).toBe(400);
    expect((await patch("/api/admin/menu/pasta/items/zzz/active", { active: true })).status).toBe(404);
    expect((await patch("/api/admin/menu/zzz/items/pasta-1/active", { active: true })).status).toBe(404);
  });

  it("reorder is reachable and persists; public order follows; missing ids are kept", async () => {
    const r = await request(app).put("/api/admin/menu/carne/reorder").set(auth).send({ ids: ["carne-3", "carne-1", "carne-2"] });
    expect(r.status).toBe(200);
    expect(r.body.items.map((i: any) => i.id)).toEqual(["carne-3", "carne-1", "carne-2"]);
    expect(cat(await publicMenu(), "carne").items.map((i) => i.id)).toEqual(["carne-3", "carne-1", "carne-2"]);

    const partial = await request(app).put("/api/admin/menu/carne/reorder").set(auth).send({ ids: ["carne-2"] });
    expect(partial.body.items.map((i: any) => i.id)).toEqual(["carne-2", "carne-3", "carne-1"]);

    expect((await request(app).put("/api/admin/menu/carne/reorder").set(auth).send({})).status).toBe(400);
    expect((await request(app).put("/api/admin/menu/zzz/reorder").set(auth).send({ ids: [] })).status).toBe(404);
  });
});
