import type { MenuCategory } from "./menu";

/**
 * Startdaten der Speisekarte. Werden nur einmalig in die Datenbank geschrieben,
 * wenn noch keine Karte gespeichert ist (siehe readMenu in menu.ts). Danach wird
 * die Karte ausschließlich über das Admin-Panel gepflegt.
 */
export const MENU_DEFAULTS: MenuCategory[] = [
  {
    "id": "antipasti",
    "kind": "food",
    "title": "Antipasti",
    "subtitle": "Vorspeisen",
    "image": "/menu-antipasti.png",
    "items": [
      {
        "id": "antipasti-1",
        "name": "Parmigiana di Melanzane",
        "description": "Überbackene Auberginen mit Tomatensauce und Mozzarella",
        "price": "14,50 €"
      },
      {
        "id": "antipasti-2",
        "name": "Polpo alla Griglia",
        "description": "Zart gegrillter Oktopus auf cremigem Kartoffelpüree, verfeinert mit Olivenöl und Kräutern",
        "price": "21,50 €"
      },
      {
        "id": "antipasti-3",
        "name": "Insalata di Mare",
        "description": "Frischer Meeresfrüchtesalat mit Zitronen-Olivenöl-Vinaigrette",
        "price": "20,90 €"
      },
      {
        "id": "antipasti-4",
        "name": "Carpaccio di Manzo",
        "description": "Hauchdünn geschnittenes, rohes Fleisch (Rind) mariniert mit Olivenöl und Zitronensaft, dazu gehobelter Parmesan und Rucola",
        "price": "17,90 €"
      },
      {
        "id": "antipasti-5",
        "name": "Vitello Tonnato",
        "description": "Feine Scheiben Kalbfleisch mit cremiger Thunfischsauce, Kapern und Sardellen",
        "price": "15,90 €"
      },
      {
        "id": "antipasti-6",
        "name": "Polpette della Casa",
        "description": "Hausgemachte italienische Fleischbällchen (Rind) in fruchtiger Tomatensauce, serviert mit Parmesan",
        "price": "13,90 €"
      },
      {
        "id": "antipasti-7",
        "name": "Antipasto Quindici",
        "description": "Vorspeisenteller nach Art des Hauses",
        "price": "24,90 €"
      },
      {
        "id": "antipasti-8",
        "name": "Frittatine Napoletane",
        "description": "Zwei knusprig frittierte Pasta-Häppchen nach neapolitanischem Rezept (Cacio e pepe und Carbonara)",
        "price": "13,50 €"
      }
    ]
  },
  {
    "id": "insalate",
    "kind": "food",
    "title": "Insalate",
    "subtitle": "Salate",
    "image": "/insalate.png",
    "items": [
      {
        "id": "insalate-1",
        "name": "Insalata Mista",
        "description": "Gemischter Salat mit italienischem Dressing",
        "price": "10,50 €"
      },
      {
        "id": "insalate-2",
        "name": "Insalata di Pomodori",
        "description": "Frischer Tomatensalat mit Zwiebeln und Basilikum",
        "price": "10,90 €"
      },
      {
        "id": "insalate-3",
        "name": "Insalata Caprese",
        "description": "Büffelmozzarella mit Tomaten, Basilikum und Olivenöl",
        "price": "15,90 €"
      },
      {
        "id": "insalate-4",
        "name": "Insalata Mediterranea",
        "description": "Bunter mediterraner Salat mit Gemüse, Oliven, Artischocken und Feta-Käse",
        "price": "15,90 €"
      },
      {
        "id": "insalate-5",
        "name": "Insalata Tonno",
        "description": "Gemischter Salat mit Thunfisch, Tomaten und Zwiebeln",
        "price": "14,90 €"
      },
      {
        "id": "insalate-6",
        "name": "Insalata con Pollo",
        "description": "Gemischter Salat mit Hähnchenbruststreifen",
        "price": "16,90 €"
      }
    ]
  },
  {
    "id": "pasta",
    "kind": "food",
    "title": "Pasta",
    "subtitle": "Nudelgerichte",
    "image": "/menu-pasta.png",
    "items": [
      {
        "id": "pasta-1",
        "name": "Strozzapreti al Ragù di Salsiccia e Vino Bianco",
        "description": "Strozzapreti mit Salsiccia-Ragout, Weißwein und Rosmarin",
        "price": "18,90 €"
      },
      {
        "id": "pasta-2",
        "name": "Pappardelle al Salmone",
        "description": "Pappardelle mit frischem Lachs in cremiger Tomaten-Sahne-Sauce",
        "price": "19,90 €"
      },
      {
        "id": "pasta-3",
        "name": "Spaghetti alla Carbonara",
        "description": "Klassische Carbonara mit Guanciale, Ei und Pecorino Romano (ohne Sahne)",
        "price": "16,90 €"
      },
      {
        "id": "pasta-4",
        "name": "Pasta Patate e Provola",
        "description": "Neapolitanische Spezialität: Pasta mit Kartoffeln, Provola-Käse und Rosmarin",
        "price": "16,90 €"
      },
      {
        "id": "pasta-5",
        "name": "Paccheri ai Frutti di Mare",
        "description": "Paccheri mit Garnelen, Miesmuscheln, Venusmuscheln und Calamari in Tomaten-Weißwein-Sauce",
        "price": "21,90 €"
      },
      {
        "id": "pasta-6",
        "name": "Ravioli al Tartufo in Crema di Parmigiano",
        "description": "Frisch gefüllte Ravioli mit Ricotta und Spinat, serviert in einer cremigen Trüffel-Parmesan-Buttersoße",
        "price": "21,90 €"
      }
    ]
  },
  {
    "id": "carne",
    "kind": "food",
    "title": "Carne",
    "subtitle": "Fleischgerichte",
    "image": "/menu-carne.png",
    "items": [
      {
        "id": "carne-1",
        "name": "Saltimbocca alla Romana",
        "description": "Zartes Kalbsschnitzel in Weißwein mit Parmaschinken und Salbei serviert, dazu Nudeln",
        "price": "29,90 €"
      },
      {
        "id": "carne-2",
        "name": "Piccata alla Milanese",
        "description": "Parmesan-Kalbsschnitzel nach Mailänder Art serviert, dazu Nudeln",
        "price": "29,90 €"
      },
      {
        "id": "carne-3",
        "name": "Tagliata di Manzo",
        "description": "Gegrilltes Steak vom Rind, in Scheiben geschnitten, serviert mit Rucola, Parmesan und Balsamico-Reduktion, dazu Rosmarinkartoffeln",
        "price": "33,90 €"
      }
    ]
  },
  {
    "id": "pesce",
    "kind": "food",
    "title": "Pesce",
    "subtitle": "Fischgerichte",
    "image": "/menu-pesce.png",
    "items": [
      {
        "id": "pesce-1",
        "name": "Filetti di Orata alla Griglia",
        "description": "Gegrilltes Doradenfilets, serviert mit Tagesgemüse",
        "price": "27,90 €"
      },
      {
        "id": "pesce-2",
        "name": "Calamaretti Fritti con Insalatina",
        "description": "Frittierte Baby-Calamari, serviert mit buntem Salat",
        "price": "26,90 €"
      }
    ]
  },
  {
    "id": "pizza",
    "kind": "food",
    "title": "Pizza",
    "subtitle": "Con Pomodori San Marzano",
    "image": "/menu-pizza.png",
    "items": [
      {
        "id": "pizza-1",
        "name": "Margherita",
        "description": "Tomatensauce und Mozzarella",
        "price": "12,50 €"
      },
      {
        "id": "pizza-2",
        "name": "Bufalina",
        "description": "Tomatensauce und Büffelmozzarella",
        "price": "16,00 €"
      },
      {
        "id": "pizza-3",
        "name": "Capodimonte",
        "description": "Tomatensauce, Mozzarella, Parmaschinken, Rucola und Parmesan",
        "price": "18,50 €"
      },
      {
        "id": "pizza-4",
        "name": "Quindici",
        "description": "Tomatensauce, Mozzarella und Hackfleischbällchen",
        "price": "16,00 €"
      },
      {
        "id": "pizza-5",
        "name": "Pendino",
        "description": "Tomatensauce, Sardellen, Oliven, Knoblauch und Oregano",
        "price": "12,50 €"
      },
      {
        "id": "pizza-6",
        "name": "Prosciutto e Funghi",
        "description": "Tomatensauce, Mozzarella, Kochschinken und Champignons",
        "price": "16,50 €"
      },
      {
        "id": "pizza-7",
        "name": "Prosciutto",
        "description": "Tomatensauce, Mozzarella und Kochschinken",
        "price": "15,50 €"
      },
      {
        "id": "pizza-8",
        "name": "Salame",
        "description": "Tomatensauce, Mozzarella und Salami",
        "price": "15,50 €"
      },
      {
        "id": "pizza-9",
        "name": "Capricciosa",
        "description": "Tomatensauce, Mozzarella, Champignons, Artischocken und Kochschinken",
        "price": "17,50 €"
      },
      {
        "id": "pizza-10",
        "name": "Ortolana",
        "description": "Tomatensauce, Mozzarella und Tagesgemüse",
        "price": "17,00 €"
      },
      {
        "id": "pizza-11",
        "name": "Diavola",
        "description": "Tomatensauce, Mozzarella und scharfe Salami",
        "price": "15,50 €"
      },
      {
        "id": "pizza-12",
        "name": "Gustosa",
        "description": "Tomatensauce, Mozzarella, Gorgonzola und scharfe Salami",
        "price": "16,50 €"
      },
      {
        "id": "pizza-13",
        "name": "Tonno e Cipolle",
        "description": "Tomatensauce, Mozzarella, Thunfisch und rote Zwiebeln",
        "price": "16,50 €"
      },
      {
        "id": "pizza-14",
        "name": "Calzone",
        "description": "Gefüllte Pizzatasche, Tomatensauce, Mozzarella, Kochschinken und Salami",
        "price": "16,50 €"
      }
    ]
  },
  {
    "id": "pizza-bianca",
    "kind": "food",
    "title": "Pizza Bianca",
    "subtitle": "Ohne Tomatensauce",
    "image": "/menu-pizza-bianca.png",
    "items": [
      {
        "id": "pizza-bianca-1",
        "name": "Poggioreale",
        "description": "Mozzarella, Salsiccia und neapolitanischer Brokkoli",
        "price": "17,00 €"
      },
      {
        "id": "pizza-bianca-2",
        "name": "Secondigliano",
        "description": "Mozzarella, Mortadella, Pistaziencreme und Burrata (125 g)",
        "price": "21,50 €"
      },
      {
        "id": "pizza-bianca-3",
        "name": "Materdei",
        "description": "Mozzarella, Parmesan, Gorgonzola und Pecorino",
        "price": "16,00 €"
      },
      {
        "id": "pizza-bianca-4",
        "name": "Posillipo",
        "description": "Mozzarella, Kirschtomaten, Parmesan und Rucola",
        "price": "16,50 €"
      }
    ]
  },
  {
    "id": "dolci",
    "kind": "food",
    "title": "Dolci",
    "subtitle": "Desserts",
    "image": "/menu-dolci.png",
    "items": [
      {
        "id": "dolci-1",
        "name": "Tiramisù Classico",
        "description": "Das italienische Dessert — cremig, mit Mascarpone und in Espresso getränkt",
        "price": "9,50 €"
      },
      {
        "id": "dolci-2",
        "name": "Panna Cotta",
        "description": "Zarte Panna Cotta, vollendet mit einer feinen Mango-Waldfrüchte-Sauce",
        "price": "8,90 €"
      },
      {
        "id": "dolci-3",
        "name": "Bomboloni Pistacchio e Nutella (2 Stück)",
        "description": "Italienische Krapfen, gefüllt mit Pistaziencreme und Nutella",
        "price": "8,90 €"
      },
      {
        "id": "dolci-4",
        "name": "Illy Crema Caffé (Groß)",
        "description": "Cremiger Eiskaffee von illy",
        "price": "4,90 €"
      },
      {
        "id": "dolci-5",
        "name": "Illy Crema Caffé (Klein)",
        "description": "Cremiger Eiskaffee von illy",
        "price": "2,50 €"
      },
      {
        "id": "dolci-6",
        "name": "Pizza Nutella",
        "description": "Hausgemachte Dessertpizza mit feiner Nutella-Creme",
        "price": "11,50 €"
      }
    ]
  },
  {
    "id": "birra",
    "kind": "drink",
    "title": "Birra",
    "subtitle": "Bier",
    "items": [
      {
        "id": "birra-1",
        "name": "Quindici Bier vom Fass 0,4 l",
        "price": "5,20 €"
      },
      {
        "id": "birra-2",
        "name": "Moretti (Flasche) 0,33 l",
        "price": "3,90 €"
      },
      {
        "id": "birra-3",
        "name": "Weizenbier hell vom Fass 0,5 l",
        "price": "5,70 €"
      },
      {
        "id": "birra-4",
        "name": "Brauhaus Radler 0,5 l",
        "price": "5,20 €"
      },
      {
        "id": "birra-5",
        "name": "Weizenbier alkoholfrei 0,5 l",
        "price": "5,20 €"
      },
      {
        "id": "birra-6",
        "name": "Alkoholfreies Bier (Flasche) 0,33 l",
        "price": "3,90 €"
      }
    ]
  },
  {
    "id": "aperitivi",
    "kind": "drink",
    "title": "Aperitivi",
    "subtitle": "Aperitifs",
    "items": [
      {
        "id": "aperitivi-1",
        "name": "Aperol Spritz",
        "description": "Aperol, Prosecco, Soda, Orange / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-2",
        "name": "Hugo",
        "description": "Holunderblütensirup, Prosecco, Minze, Limette, Soda / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-3",
        "name": "Campari Amalfi",
        "description": "Bitter Lemon, Campari, Soda und Limette / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-4",
        "name": "Wild Berry Lillet",
        "description": "Wild Berry, Lillet und Beeren / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-5",
        "name": "Quindici Spritz",
        "description": "Bitter Lemon, Limoncello und getrocknete Zitronenscheibe / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-6",
        "name": "Sarti Lemon",
        "description": "Bitter Lemon, Sarti und Limette / 0,2 l",
        "price": "7,50 €"
      },
      {
        "id": "aperitivi-7",
        "name": "Offener Prosecco Scavi & Ray D.O.C 0,1 l",
        "price": "4,90 €"
      }
    ]
  },
  {
    "id": "acqua-analcolici",
    "kind": "drink",
    "title": "Acqua & Analcolici",
    "subtitle": "Wasser & Alkoholfrei",
    "items": [
      {
        "id": "acqua-analcolici-1",
        "name": "Acqua minerale naturale (still) 0,25 l / 0,75 l",
        "price": "2,90 € / 5,90 €"
      },
      {
        "id": "acqua-analcolici-2",
        "name": "Acqua minerale frizzante (mit Kohlensäure) 0,25 l / 0,75 l",
        "price": "2,90 € / 5,90 €"
      },
      {
        "id": "acqua-analcolici-3",
        "name": "Coca-Cola / Coca-Cola Zero 0,33 l",
        "price": "3,90 €"
      },
      {
        "id": "acqua-analcolici-4",
        "name": "Kirschschorle / Maracujaschorle / Apfelschorle 0,33 l",
        "price": "3,90 €"
      },
      {
        "id": "acqua-analcolici-5",
        "name": "Spezi / Spezi Zero 0,33 l",
        "price": "3,90 €"
      },
      {
        "id": "acqua-analcolici-6",
        "name": "Limette-Zitrone / Granini 0,33 l",
        "price": "4,20 €"
      },
      {
        "id": "acqua-analcolici-7",
        "name": "Pink Grapefruit-Cranberry / Granini 0,33 l",
        "price": "4,20 €"
      },
      {
        "id": "acqua-analcolici-8",
        "name": "B. Lemon / Wild Berry / Tonic Water / Goldberg 0,2 l",
        "price": "3,70 €"
      },
      {
        "id": "acqua-analcolici-9",
        "name": "Mineralwasser mit Kohlensäure 0,4 l",
        "price": "3,50 €"
      }
    ]
  },
  {
    "id": "warme-getranke",
    "kind": "drink",
    "title": "Warme Getränke",
    "subtitle": "Heiße Getränke",
    "items": [
      {
        "id": "warme-getranke-1",
        "name": "Espresso illy",
        "description": "Klassischer Espresso aus illy Bohnen",
        "price": "2,50 €"
      },
      {
        "id": "warme-getranke-2",
        "name": "Doppelter Espresso illy",
        "description": "Zwei Shots illy Espresso für extra Intensität",
        "price": "4,20 €"
      },
      {
        "id": "warme-getranke-3",
        "name": "Espresso macchiato",
        "description": "Illy Espresso mit einem kleinen Klecks Milchschaum",
        "price": "2,80 €"
      },
      {
        "id": "warme-getranke-4",
        "name": "Caffè crema",
        "description": "Schwarz gebrühter illy Kaffee in der großen Tasse",
        "price": "3,20 €"
      },
      {
        "id": "warme-getranke-5",
        "name": "Cappuccino",
        "description": "illy Espresso mit cremig aufgeschäumter Milch und feinem Milchschaum",
        "price": "3,50 €"
      },
      {
        "id": "warme-getranke-6",
        "name": "Latte macchiato",
        "description": "Heißer Milchschaum im Glas, gefleckt mit einem Shot illy Espresso",
        "price": "3,90 €"
      },
      {
        "id": "warme-getranke-7",
        "name": "Heiße Schokolade",
        "description": "Cremige Trinkschokolade, auf Wunsch mit Milchschaumhaube",
        "price": "3,80 €"
      },
      {
        "id": "warme-getranke-8",
        "name": "Tee-Auswahl",
        "description": "Verschiedene hochwertige Schwarz-, Grün- und Früchtetees",
        "price": "3,80 €"
      }
    ]
  },
  {
    "id": "specials-quindici-illy",
    "kind": "drink",
    "title": "Specials Quindici & illy",
    "subtitle": "Hauskreationen",
    "items": [
      {
        "id": "specials-quindici-illy-1",
        "name": "Cappuccino cannella",
        "description": "illy Cappuccino mit Zimtsirup und einer Prise Zimt auf dem Milchschaum",
        "price": "4,20 €"
      },
      {
        "id": "specials-quindici-illy-2",
        "name": "Latte macchiato caramello",
        "description": "Latte macchiato mit feinem Karamellsirup leicht gesüßt",
        "price": "4,20 €"
      },
      {
        "id": "specials-quindici-illy-3",
        "name": "Caffè Quindici",
        "description": "Doppelter illy Espresso mit einem Hauch braunem Zucker, wenig heißer Milch und Kakaostaub – kräftig, leicht süß, typisch italienisch",
        "price": "4,80 €"
      }
    ]
  }
];
