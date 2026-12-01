import { useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useMenu, type MenuCategory } from "@/lib/menu";

type Category = { label: string; items: { id: string; name: string; desc?: string; price: string }[] };

/** Speisen je Kategorie; alle Getränke-Gruppen erscheinen gesammelt unter einem Tab "Getränke". */
function toCategories(menu: MenuCategory[]): Category[] {
  const toItems = (c: MenuCategory) => c.items.map((i) => ({ id: i.id, name: i.name, desc: i.description, price: i.price }));
  const food = menu.filter((c) => c.kind === "food").map((c) => ({ label: c.title, items: toItems(c) }));
  const drinkItems = menu.filter((c) => c.kind === "drink").flatMap(toItems);
  return drinkItems.length > 0 ? [...food, { label: "Getränke", items: drinkItems }] : food;
}
const variants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export default function MenuCard() {
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1);
  const tabsRef = useRef<HTMLDivElement>(null);
  const { menu, loading } = useMenu();
  const categories = useMemo(() => toCategories(menu ?? []), [menu]);

  const go = (d: number) => {
    setDir(d);
    setPage((p) => (p + categories.length + d) % categories.length);
  };

  const goTo = (i: number) => {
    setDir(i > current ? 1 : -1);
    setPage(i);
    // scroll tab into view
    const el = tabsRef.current?.children[i] as HTMLElement;
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  if (categories.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-3 border border-amber-100 bg-white/60 backdrop-blur-sm shadow-sm px-5 py-10 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] uppercase text-amber-700">Speisekarte</p>
        <p className="text-sm text-stone-400">{loading ? "Wird geladen…" : "Die Speisekarte ist gerade nicht verfügbar."}</p>
        {!loading && (
          <a href="/speisekarte" className="text-xs font-medium text-amber-700 hover:text-amber-800">Zur Speisekarte</a>
        )}
      </div>
    );
  }

  // Die Karte kann sich nach dem Laden ändern (weniger Kategorien) → Seite begrenzen
  const current = Math.min(page, categories.length - 1);
  const cat = categories[current];

  return (
    <div className="flex flex-col h-full border border-amber-100 bg-white/60 backdrop-blur-sm shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 border-b border-amber-100">
        <p className="text-xs font-semibold tracking-[0.2em] uppercase text-amber-700 mb-1">
          Speisekarte
        </p>
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl text-stone-800">{cat.label}</h3>
          <div className="flex gap-1">
            <button
              onClick={() => go(-1)}
              className="w-7 h-7 flex items-center justify-center text-stone-400 hover:text-amber-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => go(1)}
              className="w-7 h-7 flex items-center justify-center text-stone-400 hover:text-amber-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category tabs */}
        <div
          ref={tabsRef}
          className="flex gap-1.5 mt-3 overflow-x-auto scrollbar-none pb-0.5"
          style={{ scrollbarWidth: "none" }}
        >
          {categories.map((c, i) => (
            <button
              key={c.label}
              onClick={() => goTo(i)}
              className={`shrink-0 text-xs px-2.5 py-1 transition-all duration-200 ${
                i === current
                  ? "bg-amber-700 text-white"
                  : "bg-amber-50 text-stone-500 hover:bg-amber-100"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Items list — animated */}
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence custom={dir} mode="wait">
          <motion.ul
            key={current}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: "easeInOut" }}
            className="absolute inset-0 overflow-y-auto px-5 py-3 space-y-2.5"
            style={{ scrollbarWidth: "thin" }}
          >
            {cat.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 border-b border-stone-100 pb-2 last:border-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-800 leading-tight">{item.name}</p>
                  {item.desc && (
                    <p className="text-xs text-stone-400 mt-0.5 leading-snug line-clamp-2">{item.desc}</p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold text-amber-700 whitespace-nowrap">
                  {item.price}
                </span>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-amber-100 flex items-center justify-between">
        <span className="text-xs text-stone-400">
          {current + 1} / {categories.length}
        </span>
        <a
          href="/speisekarte"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:text-amber-800 transition-colors"
        >
          Vollständige Speisekarte
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
