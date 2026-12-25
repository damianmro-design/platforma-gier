// Wygenerowane z projektu „Asystent zaGRAj – propozycje”: stroje Grasia dla każdej gry.
export type GrasCostume = {
  slug: string;
  name: string;
  color: string;
  light: string;
  tip: string;
  accent: string;
  bg: string;
  antenna: boolean;
  eyes: boolean;
  heartCheeks: boolean;
  /** Elementy stroju (SVG, układ 0 0 230 250) rysowane na Grasiu. */
  costume: string;
};

export const GRAS_COSTUMES: Record<string, GrasCostume> = {
  "zagraj": {
    "slug": "zagraj",
    "name": "zaGRAj",
    "color": "#7c3aed",
    "light": "#c4b5fd",
    "tip": "#22d3ee",
    "accent": "#a78bfa",
    "bg": "#0b0718",
    "antenna": true,
    "eyes": true,
    "heartCheeks": false,
    "costume": "<path d=\"M93 198 L115 207 L93 216 Z M137 198 L115 207 L137 216 Z\" fill=\"#e879f9\"/><circle cx=\"115\" cy=\"207\" r=\"6\" fill=\"#22d3ee\"/>"
  },
  "polowanie-na-milionera": {
    "slug": "polowanie-na-milionera",
    "name": "Polowanie na Milionera",
    "accent": "#d9a835",
    "bg": "#070912",
    "costume": "<path d=\"M54 118 C60 100 98 104 112 116 L118 116 C132 104 170 100 176 118 C178 138 160 150 142 146 C130 144 122 134 115 134 C108 134 100 144 88 146 C70 150 52 138 54 118 Z\" fill=\"#d9a835\"/><path d=\"M62 120 C70 108 96 110 106 120\" stroke=\"#f8dc81\" stroke-width=\"3\" fill=\"none\"/><ellipse cx=\"86\" cy=\"126\" rx=\"14\" ry=\"10\" fill=\"#fff\"/><ellipse cx=\"144\" cy=\"126\" rx=\"14\" ry=\"10\" fill=\"#fff\"/><circle cx=\"89\" cy=\"127\" r=\"6\" fill=\"#141029\"/><circle cx=\"147\" cy=\"127\" r=\"6\" fill=\"#141029\"/><path d=\"M92 204 L115 214 L92 226 Z M138 204 L115 214 L138 226 Z\" fill=\"#d9a835\"/><circle cx=\"115\" cy=\"214\" r=\"7\" fill=\"#f8dc81\"/><rect x=\"196\" y=\"86\" width=\"44\" height=\"32\" rx=\"5\" fill=\"#d9a835\"/><rect x=\"208\" y=\"80\" width=\"20\" height=\"8\" rx=\"3\" fill=\"none\" stroke=\"#d9a835\" stroke-width=\"4\"/><text x=\"218\" y=\"107\" text-anchor=\"middle\" font-family=\"Space Grotesk, sans-serif\" font-size=\"11\" font-weight=\"700\" fill=\"#3f2d06\">1 MLN</text>",
    "color": "#2a2a30",
    "light": "#71717a",
    "tip": "#f8dc81",
    "antenna": true,
    "eyes": true,
    "heartCheeks": false
  },
  "zasieg": {
    "slug": "zasieg",
    "name": "Zasięg",
    "accent": "#7fe0c6",
    "bg": "#0f142a",
    "costume": "<line x1=\"115\" y1=\"40\" x2=\"115\" y2=\"6\" stroke=\"#d8a8f0\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M117 6 L150 16 L117 28 Z\" fill=\"#7fe0c6\"/><g transform=\"rotate(-10 222 96)\"><rect x=\"196\" y=\"74\" width=\"52\" height=\"42\" rx=\"4\" fill=\"#f7efe9\"/><path d=\"M196 74 L196 116 M248 74 L248 116\" stroke=\"#c9b8a8\" stroke-width=\"6\"/><path d=\"M204 84 L218 84 L218 96 L232 96 L232 108 M226 80 L240 80 L240 92\" stroke=\"#7a30a4\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"210\" cy=\"104\" r=\"4\" fill=\"#7fe0c6\"/></g>",
    "color": "#a656d0",
    "light": "#d8a8f0",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": false
  },
  "co-ludzie-powiedza": {
    "slug": "co-ludzie-powiedza",
    "name": "Co Wy na to?",
    "accent": "#fb923c",
    "bg": "#111827",
    "costume": "<path d=\"M90 206 L115 216 L90 228 Z M140 206 L115 216 L140 228 Z\" fill=\"#1e3a8a\"/><circle cx=\"115\" cy=\"216\" r=\"8\" fill=\"#1e40af\"/><rect x=\"207\" y=\"96\" width=\"14\" height=\"30\" rx=\"4\" fill=\"#27272a\"/><circle cx=\"214\" cy=\"90\" r=\"14\" fill=\"#52525b\"/><circle cx=\"214\" cy=\"90\" r=\"9\" fill=\"#a1a1aa\" opacity=\".6\"/><text x=\"54\" y=\"44\" font-family=\"Space Grotesk, sans-serif\" font-size=\"34\" font-weight=\"700\" fill=\"#fb923c\">?!</text>",
    "color": "#fbbf24",
    "light": "#fde68a",
    "tip": "#fb923c",
    "antenna": true,
    "eyes": true,
    "heartCheeks": false
  },
  "pod-przykrywka": {
    "slug": "pod-przykrywka",
    "name": "Pod Przykrywką",
    "accent": "#22d3ee",
    "bg": "#041019",
    "costume": "<rect x=\"58\" y=\"112\" width=\"52\" height=\"34\" rx=\"12\" fill=\"#020617\"/><rect x=\"120\" y=\"112\" width=\"52\" height=\"34\" rx=\"12\" fill=\"#020617\"/><path d=\"M110 124 L120 124\" stroke=\"#020617\" stroke-width=\"6\"/><path d=\"M68 120 L84 120 M130 120 L146 120\" stroke=\"#22d3ee\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M70 62 C72 24 158 24 160 62 Z\" fill=\"#0f172a\"/><rect x=\"70\" y=\"50\" width=\"90\" height=\"10\" fill=\"#22d3ee\"/><ellipse cx=\"115\" cy=\"62\" rx=\"76\" ry=\"11\" fill=\"#020617\"/><path d=\"M30 132 C20 140 22 156 30 160\" stroke=\"#67e8f9\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"32\" cy=\"130\" r=\"5\" fill=\"#67e8f9\"/>",
    "color": "#155e75",
    "light": "#67e8f9",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": false
  },
  "akta-nocy": {
    "slug": "akta-nocy",
    "name": "Akta Nocy",
    "accent": "#e0a85b",
    "bg": "#100907",
    "costume": "<path d=\"M66 64 C66 24 164 24 164 64 Z\" fill=\"#b8843f\"/><path d=\"M84 30 L84 64 M104 24 L104 64 M126 24 L126 64 M146 30 L146 64 M70 44 L160 44\" stroke=\"#8a5a24\" stroke-width=\"2\" opacity=\".8\"/><path d=\"M58 66 L172 66 L176 72 L54 72 Z\" fill=\"#8a5a24\"/><path d=\"M66 62 L58 96 L76 92 Z M164 62 L172 96 L154 92 Z\" fill=\"#a06b2e\"/><circle cx=\"115\" cy=\"24\" r=\"6\" fill=\"#8a5a24\"/><path d=\"M60 196 L100 218 L115 200 L130 218 L170 196 L160 226 L70 226 Z\" fill=\"#e8d5b5\"/><line x1=\"206\" y1=\"116\" x2=\"222\" y2=\"140\" stroke=\"#4a3426\" stroke-width=\"8\" stroke-linecap=\"round\"/><circle cx=\"200\" cy=\"96\" r=\"22\" fill=\"#f8eee2\" fill-opacity=\".25\" stroke=\"#e0a85b\" stroke-width=\"6\"/>",
    "color": "#9b2f24",
    "light": "#e0a85b",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": false
  },
  "zakrecone-haslo": {
    "slug": "zakrecone-haslo",
    "name": "Zakręcone Hasło",
    "accent": "#ec4899",
    "bg": "#120a25",
    "costume": "<path d=\"M72 62 C72 24 158 24 158 62 Z\" fill=\"#ec4899\"/><path d=\"M72 62 C72 40 90 26 115 24 L115 62 Z\" fill=\"#3b82f6\"/><path d=\"M115 24 C140 26 158 40 158 62 L115 62 Z\" fill=\"#facc15\"/><ellipse cx=\"115\" cy=\"62\" rx=\"48\" ry=\"7\" fill=\"#4c1d95\"/><line x1=\"115\" y1=\"24\" x2=\"115\" y2=\"10\" stroke=\"#e4e4e7\" stroke-width=\"4\"/><path d=\"M115 10 L85 4 L85 16 Z\" fill=\"#22d3ee\"/><path d=\"M115 10 L145 4 L145 16 Z\" fill=\"#f472b6\"/><rect x=\"196\" y=\"80\" width=\"34\" height=\"42\" rx=\"6\" fill=\"#fff\" transform=\"rotate(12 213 101)\"/><text x=\"214\" y=\"110\" text-anchor=\"middle\" font-family=\"Space Grotesk, sans-serif\" font-size=\"24\" font-weight=\"700\" fill=\"#7c3aed\" transform=\"rotate(12 213 101)\">A</text>",
    "color": "#8b5cf6",
    "light": "#c4b5fd",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": false
  },
  "tylko-my": {
    "slug": "tylko-my",
    "name": "Tylko My",
    "accent": "#22d3ee",
    "bg": "#090611",
    "costume": "<line x1=\"115\" y1=\"40\" x2=\"115\" y2=\"18\" stroke=\"#fbcfe8\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M101 14 C101 2 115 2 115 12 C115 2 129 2 129 14 C129 24 115 32 115 32 C115 32 101 24 101 14 Z\" fill=\"#22d3ee\"/><path d=\"M198 96 C198 84 214 84 214 96 C214 84 230 84 230 96 C230 110 214 120 214 120 C214 120 198 110 198 96 Z\" fill=\"#67e8f9\"/>",
    "color": "#f472b6",
    "light": "#fbcfe8",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": true
  },
  "szyfr": {
    "slug": "szyfr",
    "name": "Szyfr",
    "accent": "#5eead4",
    "bg": "#061519",
    "costume": "<rect x=\"52\" y=\"104\" width=\"126\" height=\"48\" rx=\"22\" fill=\"#021014\" stroke=\"#5eead4\" stroke-width=\"4\"/><rect x=\"74\" y=\"118\" width=\"20\" height=\"20\" rx=\"6\" fill=\"#5eead4\"/><rect x=\"136\" y=\"118\" width=\"20\" height=\"20\" rx=\"6\" fill=\"#5eead4\"/><text x=\"115\" y=\"134\" text-anchor=\"middle\" font-family=\"monospace\" font-size=\"12\" fill=\"#5eead4\">482</text><path d=\"M40 110 C40 50 190 50 190 110\" stroke=\"#022c2c\" stroke-width=\"10\" fill=\"none\"/><rect x=\"28\" y=\"104\" width=\"20\" height=\"40\" rx=\"8\" fill=\"#022c2c\"/><rect x=\"182\" y=\"104\" width=\"20\" height=\"40\" rx=\"8\" fill=\"#022c2c\"/><path d=\"M38 144 C40 170 66 184 88 182\" stroke=\"#022c2c\" stroke-width=\"4\" fill=\"none\"/><circle cx=\"90\" cy=\"182\" r=\"5\" fill=\"#5eead4\"/>",
    "color": "#0d9488",
    "light": "#5eead4",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": false,
    "heartCheeks": false
  },
  "va-banque": {
    "slug": "va-banque",
    "name": "Licytacja",
    "accent": "#fbbf24",
    "bg": "#100906",
    "costume": "<rect x=\"80\" y=\"10\" width=\"70\" height=\"46\" rx=\"6\" fill=\"#1c1006\"/><rect x=\"80\" y=\"40\" width=\"70\" height=\"8\" fill=\"#ea580c\"/><ellipse cx=\"115\" cy=\"58\" rx=\"58\" ry=\"9\" fill=\"#0c0705\"/><circle cx=\"145\" cy=\"128\" r=\"27\" fill=\"none\" stroke=\"#fef3c7\" stroke-width=\"5\"/><path d=\"M170 140 C182 160 176 186 160 196\" stroke=\"#fef3c7\" stroke-width=\"2\" fill=\"none\"/><line x1=\"210\" y1=\"120\" x2=\"222\" y2=\"80\" stroke=\"#78350f\" stroke-width=\"8\" stroke-linecap=\"round\"/><rect x=\"200\" y=\"62\" width=\"44\" height=\"22\" rx=\"6\" fill=\"#92400e\" transform=\"rotate(18 222 73)\"/>",
    "color": "#f59e0b",
    "light": "#fde68a",
    "tip": "#22d3ee",
    "antenna": false,
    "eyes": true,
    "heartCheeks": false
  }
};
