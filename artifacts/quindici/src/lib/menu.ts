import { useEffect, useState } from "react";

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  /** Freitext, z. B. "14,50 €" oder "2,90 € / 5,90 €" */
  price: string;
  /** Nur im Admin relevant — die öffentliche Karte enthält ausschließlich aktive Einträge. */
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

const CACHE_KEY = "quindici:menu:v1";

function readCache(): MenuCategory[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(menu: MenuCategory[]) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(menu)); } catch { /* Speicher voll / gesperrt */ }
}

/**
 * Lädt die öffentliche Speisekarte (/api/menu). Die zuletzt geladene Karte wird im Browser
 * zwischengespeichert: sie erscheint sofort und dient als Rückfall, falls der Server kurz nicht antwortet.
 */
export function useMenu() {
  const [menu, setMenu] = useState<MenuCategory[] | null>(readCache);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/menu")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: unknown) => {
        if (cancelled || !Array.isArray(data)) return;
        setMenu(data as MenuCategory[]);
        setError(false);
        writeCache(data as MenuCategory[]);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, []);

  return { menu, loading: menu === null && !error, error: menu === null && error };
}
