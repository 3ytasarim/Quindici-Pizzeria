import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useMenu } from "@/lib/menu";

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const headingContainer = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12 },
  },
};

const tagLine = {
  hidden: { opacity: 0, x: -18 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const titleReveal = {
  hidden: { opacity: 0, y: 28, clipPath: "inset(0 0 100% 0)" },
  visible: {
    opacity: 1,
    y: 0,
    clipPath: "inset(0 0 0% 0)",
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const rulerExpand = {
  hidden: { scaleX: 0, originX: 0 },
  visible: { scaleX: 1, originX: 0, transition: { duration: 0.5, ease: "easeOut", delay: 0.1 } },
};

function CategoryHeading({ subtitle, title }: { subtitle?: string; title: string }) {
  return (
    <motion.div
      variants={headingContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      className="mb-8"
    >
      {subtitle && (
        <motion.p
          variants={tagLine}
          className="text-amber-700 uppercase tracking-[0.25em] text-xs font-semibold mb-2"
        >
          {subtitle}
        </motion.p>
      )}
      <div style={{ overflow: "hidden" }}>
        <motion.h2
          variants={titleReveal}
          className="text-4xl md:text-5xl font-bold text-stone-800 mb-3"
          style={{ fontFamily: "'Playfair Display', serif" }}
        >
          {title}
        </motion.h2>
      </div>
      <motion.div
        variants={rulerExpand}
        className="h-px w-16 bg-amber-600"
        style={{ transformOrigin: "left" }}
      />
    </motion.div>
  );
}

export default function Speisekarte() {
  const { menu, loading, error } = useMenu();
  const categories = (menu ?? []).filter((c) => c.kind === "food");
  const drinks = (menu ?? []).filter((c) => c.kind === "drink");

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#fdf8f2" }}>
      <Navbar />

      {/* Page Hero */}
      <section className="relative min-h-[52vh] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url(/speisekarte-bg.jpg)", opacity: 0.55 }}
        />
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: "linear-gradient(to bottom, rgba(253,248,242,0.78) 0%, rgba(253,248,242,0.52) 50%, rgba(253,248,242,0.78) 100%)",
          }}
        />
        <div className="relative z-10 text-center px-6">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-6xl md:text-8xl font-bold text-stone-800 mb-6"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Speisekarte
          </motion.h1>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mx-auto h-px w-24 bg-amber-600 origin-center"
          />
        </div>
      </section>

      {loading && (
        <div className="py-32 text-center text-stone-400 text-sm tracking-widest uppercase" role="status">
          Speisekarte wird geladen…
        </div>
      )}

      {error && (
        <div className="py-32 px-6 text-center" role="alert">
          <p className="text-stone-700 text-lg mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Die Speisekarte konnte gerade nicht geladen werden.
          </p>
          <p className="text-stone-500 text-sm">
            Bitte versuchen Sie es später erneut oder rufen Sie uns an:{" "}
            <a href="tel:071414732887" className="text-amber-700 font-semibold">07141 473 2887</a>
          </p>
        </div>
      )}

      {/* Food Categories — alternating layout */}
      {categories.map((cat, idx) => {
        const isEven = idx % 2 === 0;
        return (
          <section
            key={cat.id}
            id={cat.id}
            className={`py-16 md:py-24 ${isEven ? "" : "bg-stone-50/60"}`}
          >
            <div className="container mx-auto px-6">
              <div className={`flex flex-col ${isEven ? "md:flex-row" : "md:flex-row-reverse"} gap-12 lg:gap-20 items-start`}>

                {/* Image side */}
                {cat.image && (
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-80px" }}
                    className="w-full md:w-2/5 shrink-0 flex items-center justify-center"
                  >
                    <div style={{ width: "100%", maxWidth: "400px", aspectRatio: "1 / 1" }}>
                      <img
                        src={cat.image}
                        alt={cat.title}
                        className="drop-shadow-2xl"
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                  </motion.div>
                )}

                {/* Content side */}
                <div className="flex-1 min-w-0">
                  <CategoryHeading subtitle={cat.subtitle} title={cat.title} />

                  {/* Items */}
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-60px" }}
                    className="space-y-0 divide-y divide-stone-200/70"
                  >
                    {cat.items.map((item) => (
                      <div key={item.id} className="py-4 flex justify-between items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-stone-800 font-semibold text-[15px] leading-snug mb-0.5"
                            style={{ fontFamily: "'Playfair Display', serif" }}
                          >
                            {item.name}
                          </p>
                          {item.description && (
                            <p className="text-stone-500 text-[13px] leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-amber-700 font-semibold text-[15px] whitespace-nowrap">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {/* Getränke — full-width grid section */}
      {drinks.length > 0 && (
      <section id="getraenke" className="py-20 md:py-28">
        <div className="container mx-auto px-6">
          <motion.div
            variants={headingContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <motion.p
              variants={tagLine}
              className="text-amber-700 uppercase tracking-[0.3em] text-xs font-semibold mb-3"
            >
              Getränke
            </motion.p>
            <div style={{ overflow: "hidden" }}>
              <motion.h2
                variants={titleReveal}
                className="text-4xl md:text-5xl font-bold text-stone-800 mb-4"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Getränke
              </motion.h2>
            </div>
            <motion.div
              variants={rulerExpand}
              className="mx-auto h-px w-16 bg-amber-600"
              style={{ transformOrigin: "center" }}
            />
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {drinks.map((group, gi) => (
              <motion.div
                key={group.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: gi * 0.07 }}
                className="bg-white/70 border border-stone-200/60 p-6"
              >
                <p className="text-amber-700 uppercase tracking-[0.2em] text-[10px] font-semibold mb-1">
                  {group.subtitle}
                </p>
                <h3
                  className="text-xl font-bold text-stone-800 mb-4"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  {group.title}
                </h3>
                <div className="space-y-0 divide-y divide-stone-100">
                  {group.items.map((item) => (
                    <div key={item.id} className="py-2.5 flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-stone-700 text-[13px] font-medium leading-snug">
                          {item.name}
                        </p>
                        {item.description && (
                          <p className="text-stone-400 text-[11px] leading-relaxed mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-amber-700 font-semibold text-[13px] whitespace-nowrap">
                        {item.price}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      )}

      <Footer />
    </div>
  );
}
