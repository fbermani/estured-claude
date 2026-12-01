/**
 * Ilustraciones planas de ambientes para las residencias ficticias de dev (pieza CAP de Instagram).
 * Sin personas, sin marcas, paleta de BRAND_KIT.md. Cada escena es una función (paleta) => SVG 1600×1200.
 */

export const W = 1600;
export const H = 1200;

const C = {
  forest: "#1f7d5c",
  forestDark: "#0c3a2c",
  crema: "#fbf6ec",
  tinta: "#1d2722",
  naranja: "#c0521d",
  naranjaClaro: "#ef8551",
  dorado: "#e9b84b",
  papel: "#fffdf8",
  menta: "#d7efe2",
  durazno: "#fde1d2",
  manteca: "#fbeec3",
  cielo: "#d9ebf5",
  lila: "#e7e2f8",
  madera: "#c98f5a",
  maderaOsc: "#a46d3f",
  piso: "#e6cfae",
  pisoOsc: "#d8bc95",
  gris: "#cfd6d2",
};

/** Paletas de pared/acento: una por residencia, en rotación. */
export const PALETAS = [
  { pared: C.menta, paredOsc: "#c3e4d2", acento: C.naranja, tela: C.forest, tela2: C.manteca },
  { pared: C.durazno, paredOsc: "#f6cdb6", acento: C.forest, tela: C.forestDark, tela2: C.cielo },
  { pared: C.cielo, paredOsc: "#c4dcea", acento: C.naranja, tela: C.dorado, tela2: C.papel },
  { pared: C.manteca, paredOsc: "#f3e0a6", acento: C.forest, tela: C.naranja, tela2: C.menta },
  { pared: C.lila, paredOsc: "#d6cfee", acento: C.forest, tela: C.forest, tela2: C.durazno },
  { pared: C.crema, paredOsc: "#f0e6d2", acento: C.naranja, tela: C.forestDark, tela2: C.durazno },
];

const sombra = (x, y, w, h, o = 0.16) => `<ellipse cx="${x + w / 2}" cy="${y}" rx="${w / 2}" ry="${h}" fill="${C.tinta}" opacity="${o}"/>`;
const svg = (body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>`;

/** Habitación base: pared, zócalo y piso de listones. */
function cuarto(p, pisoY = 860) {
  let tablas = "";
  for (let x = -40; x < W; x += 150) tablas += `<line x1="${x}" y1="${pisoY}" x2="${x - 120}" y2="${H}" stroke="${C.pisoOsc}" stroke-width="5"/>`;
  return `<rect x="0" y="0" width="${W}" height="${pisoY}" fill="${p.pared}"/>
  <rect x="0" y="${pisoY}" width="${W}" height="${H - pisoY}" fill="${C.piso}"/>${tablas}
  <rect x="0" y="${pisoY - 26}" width="${W}" height="26" fill="${C.papel}"/>`;
}

function ventana(x, y, w, h, p) {
  return `<rect x="${x - 18}" y="${y - 18}" width="${w + 36}" height="${h + 36}" rx="10" fill="${C.papel}"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.cielo}"/>
  <circle cx="${x + w * 0.72}" cy="${y + h * 0.3}" r="${Math.min(w, h) * 0.12}" fill="${C.dorado}" opacity="0.85"/>
  <path d="M${x} ${y + h * 0.78} q ${w * 0.25} -${h * 0.22} ${w * 0.5} -${h * 0.05} t ${w * 0.5} -${h * 0.1} V${y + h} H${x}Z" fill="${C.menta}"/>
  <rect x="${x + w / 2 - 7}" y="${y}" width="14" height="${h}" fill="${C.papel}"/>
  <rect x="${x}" y="${y + h * 0.45 - 7}" width="${w}" height="14" fill="${C.papel}"/>
  <rect x="${x - 40}" y="${y + h + 14}" width="${w + 80}" height="22" rx="6" fill="${C.papel}"/>`;
}

function planta(x, y, s = 1, p) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
  ${sombra(-60, 6, 120, 12)}
  <path d="M-48 -110 h96 l-14 110 h-68z" fill="${p.acento}"/>
  <path d="M0 -110 C -80 -170 -110 -260 -60 -320 C -20 -250 -10 -190 0 -110Z" fill="${C.forest}"/>
  <path d="M0 -110 C 70 -180 120 -230 90 -330 C 30 -280 10 -200 0 -110Z" fill="${C.forestDark}"/>
  <path d="M0 -110 C -10 -220 10 -300 30 -380 C 50 -290 30 -200 0 -110Z" fill="#2f9a72"/>
  </g>`;
}

function cuadro(x, y, w, h, p) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.papel}"/>
  <rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="${h - 32}" fill="${p.tela2}"/>
  <circle cx="${x + w * 0.38}" cy="${y + h * 0.45}" r="${h * 0.16}" fill="${p.acento}"/>
  <path d="M${x + 16} ${y + h - 16} L${x + w * 0.55} ${y + h * 0.5} L${x + w - 16} ${y + h - 16}Z" fill="${C.forest}" opacity="0.8"/>`;
}

function lampara(x, y, p) {
  return `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="${C.tinta}" stroke-width="5"/>
  <path d="M${x - 70} ${y + 70} Q ${x} ${y - 30} ${x + 70} ${y + 70}Z" fill="${p.acento}"/>
  <ellipse cx="${x}" cy="${y + 74}" rx="30" ry="9" fill="${C.dorado}"/>`;
}

function cama(x, y, w, p, tela) {
  return `${sombra(x, y + 150, w, 16)}
  <rect x="${x - 10}" y="${y - 150}" width="26" height="300" rx="8" fill="${C.maderaOsc}"/>
  <rect x="${x}" y="${y - 40}" width="${w}" height="150" rx="18" fill="${C.madera}"/>
  <rect x="${x + 10}" y="${y - 70}" width="${w - 20}" height="90" rx="26" fill="${C.papel}"/>
  <rect x="${x + 30}" y="${y - 110}" width="190" height="80" rx="30" fill="${C.papel}" stroke="${C.gris}" stroke-width="4"/>
  <rect x="${x + 250}" y="${y - 75}" width="${w - 260}" height="110" rx="24" fill="${tela}"/>
  <rect x="${x + 250}" y="${y - 75}" width="70" height="110" rx="20" fill="${p.tela2}" opacity="0.9"/>`;
}

export const ESCENAS = {
  fachada(p) {
    const ventanas = [];
    for (const fy of [250, 520]) for (const fx of [470, 720, 970]) {
      ventanas.push(`<rect x="${fx}" y="${fy}" width="150" height="200" rx="75" fill="${C.forestDark}" opacity="0.88"/>
      <rect x="${fx + 69}" y="${fy}" width="12" height="200" fill="${C.papel}" opacity="0.5"/>
      <rect x="${fx - 30}" y="${fy + 200}" width="210" height="14" fill="${C.papel}"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${fx - 24 + i * 32}" y="${fy + 214}" width="8" height="60" fill="${C.tinta}"/>`).join("")}
      <rect x="${fx - 30}" y="${fy + 270}" width="210" height="10" fill="${C.tinta}"/>`);
    }
    return svg(
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${C.cielo}"/>
      <circle cx="1340" cy="190" r="80" fill="${C.dorado}" opacity="0.8"/>
      <rect x="380" y="120" width="840" height="900" fill="${p.pared}"/>
      <rect x="360" y="100" width="880" height="44" fill="${C.papel}"/>
      <rect x="380" y="470" width="840" height="20" fill="${C.papel}" opacity="0.8"/>
      ${ventanas.join("")}
      <rect x="720" y="810" width="160" height="210" rx="80" fill="${p.acento}"/>
      <circle cx="860" cy="920" r="8" fill="${C.dorado}"/>
      <rect x="0" y="1020" width="${W}" height="180" fill="${C.gris}"/>
      <rect x="0" y="1020" width="${W}" height="20" fill="${C.papel}"/>
      <rect x="170" y="700" width="30" height="330" fill="${C.maderaOsc}"/>
      <circle cx="185" cy="640" r="150" fill="${C.forest}"/><circle cx="110" cy="720" r="100" fill="#2f9a72"/><circle cx="270" cy="700" r="110" fill="${C.forestDark}"/>
      <rect x="1400" y="720" width="30" height="310" fill="${C.maderaOsc}"/>
      <circle cx="1415" cy="660" r="140" fill="#2f9a72"/><circle cx="1490" cy="740" r="90" fill="${C.forest}"/>`,
      C.cielo,
    );
  },

  living(p) {
    return svg(
      `${cuarto(p)}
      ${ventana(180, 180, 380, 420, p)}
      ${cuadro(860, 220, 300, 220, p)}${cuadro(1200, 280, 160, 160, p)}
      ${sombra(640, 900, 760, 22)}
      <rect x="640" y="600" width="760" height="190" rx="40" fill="${p.tela}"/>
      <rect x="610" y="680" width="90" height="190" rx="36" fill="${p.tela}"/>
      <rect x="1340" y="680" width="90" height="190" rx="36" fill="${p.tela}"/>
      <rect x="690" y="740" width="660" height="110" rx="26" fill="${p.tela}" opacity="0.92"/>
      <rect x="720" y="630" width="160" height="120" rx="30" fill="${p.tela2}"/>
      <rect x="1180" y="640" width="140" height="110" rx="30" fill="${C.papel}"/>
      <rect x="660" y="860" width="16" height="40" fill="${C.tinta}"/><rect x="1364" y="860" width="16" height="40" fill="${C.tinta}"/>
      <ellipse cx="900" cy="1060" rx="420" ry="70" fill="${p.tela2}"/>
      ${sombra(780, 1010, 260, 10)}
      <rect x="780" y="960" width="260" height="22" rx="10" fill="${C.madera}"/>
      <rect x="800" y="982" width="14" height="40" fill="${C.maderaOsc}"/><rect x="1006" y="982" width="14" height="40" fill="${C.maderaOsc}"/>
      <rect x="860" y="930" width="70" height="30" rx="6" fill="${p.acento}"/>
      ${planta(1500, 900, 1.1, p)}
      <line x1="300" y1="900" x2="300" y2="560" stroke="${C.tinta}" stroke-width="8"/>
      <path d="M230 560 h140 l-30 -110 h-80z" fill="${C.dorado}"/>
      ${sombra(240, 905, 120, 10)}`,
      p.pared,
    );
  },

  cocina(p) {
    let azulejos = "";
    for (let y = 420; y < 640; y += 60) for (let x = 120; x < 1480; x += 80) azulejos += `<rect x="${x}" y="${y}" width="74" height="54" rx="4" fill="${C.papel}" opacity="0.75"/>`;
    return svg(
      `${cuarto(p, 900)}
      ${azulejos}
      <rect x="120" y="140" width="560" height="230" rx="14" fill="${p.paredOsc}"/>
      ${[0, 1, 2].map((i) => `<rect x="${140 + i * 180}" y="160" width="160" height="190" rx="10" fill="${C.papel}"/><rect x="${210 + i * 180}" y="320" width="20" height="8" rx="4" fill="${C.tinta}"/>`).join("")}
      ${ventana(860, 150, 360, 240, p)}
      <rect x="1300" y="140" width="180" height="230" rx="10" fill="${C.papel}"/>
      <rect x="100" y="640" width="1400" height="40" rx="10" fill="${C.madera}"/>
      <rect x="120" y="680" width="1360" height="200" fill="${p.acento}"/>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${140 + i * 225}" y="700" width="205" height="160" rx="10" fill="${p.acento}" stroke="${C.papel}" stroke-width="4" opacity="0.95"/><rect x="${225 + i * 225}" y="720" width="36" height="8" rx="4" fill="${C.papel}"/>`).join("")}
      <rect x="560" y="600" width="260" height="40" rx="8" fill="${C.tinta}"/>
      <circle cx="620" cy="620" r="14" fill="${C.gris}"/><circle cx="760" cy="620" r="14" fill="${C.gris}"/>
      <path d="M960 600 h90 v40 h-90z" fill="${C.gris}"/>
      <rect x="1000" y="540" width="10" height="60" fill="${C.tinta}"/>
      <rect x="1100" y="560" width="70" height="80" rx="10" fill="${C.papel}"/>
      ${planta(1260, 640, 0.55, p)}
      <rect x="300" y="580" width="40" height="60" rx="8" fill="${p.tela2}"/><rect x="350" y="560" width="40" height="80" rx="8" fill="${C.dorado}"/>`,
      p.pared,
    );
  },

  comedor(p) {
    const silla = (x, flip) => `<rect x="${x}" y="660" width="20" height="300" rx="8" fill="${C.maderaOsc}" transform="${flip ? `translate(${2 * x + 20} 0) scale(-1 1)` : ""}"/>
      <rect x="${flip ? x - 110 : x}" y="820" width="130" height="24" rx="8" fill="${p.tela}"/>
      <rect x="${flip ? x - 100 : x + 100}" y="844" width="14" height="120" fill="${C.maderaOsc}"/>`;
    return svg(
      `${cuarto(p)}
      ${ventana(1060, 170, 360, 420, p)}
      ${cuadro(240, 230, 260, 200, p)}${cuadro(540, 270, 180, 140, p)}
      ${lampara(760, 330, p)}
      ${sombra(420, 990, 720, 24)}
      ${silla(380, false)}${silla(1180, true)}
      <rect x="420" y="760" width="720" height="34" rx="10" fill="${C.madera}"/>
      <rect x="460" y="794" width="22" height="190" fill="${C.maderaOsc}"/><rect x="1078" y="794" width="22" height="190" fill="${C.maderaOsc}"/>
      <ellipse cx="640" cy="752" rx="70" ry="14" fill="${C.papel}"/><ellipse cx="900" cy="752" rx="70" ry="14" fill="${C.papel}"/>
      <rect x="755" y="690" width="30" height="62" rx="10" fill="${p.acento}"/>
      <path d="M770 690 c -30 -40 -10 -70 0 -90 c 10 20 30 50 0 90z" fill="${C.forest}"/>
      ${planta(220, 900, 1, p)}`,
      p.pared,
    );
  },

  dormitorio(p) {
    return svg(
      `${cuarto(p)}
      ${ventana(1020, 160, 380, 400, p)}
      ${cuadro(330, 230, 230, 170, p)}
      ${cama(180, 760, 640, p, p.tela)}
      ${sombra(880, 900, 180, 10)}
      <rect x="880" y="700" width="180" height="190" rx="12" fill="${C.madera}"/>
      <rect x="896" y="720" width="148" height="70" rx="8" fill="${C.maderaOsc}" opacity="0.5"/><rect x="896" y="800" width="148" height="70" rx="8" fill="${C.maderaOsc}" opacity="0.5"/>
      <line x1="970" y1="700" x2="970" y2="600" stroke="${C.tinta}" stroke-width="6"/>
      <path d="M920 600 h100 l-20 -80 h-60z" fill="${p.acento}"/>
      ${sombra(1120, 900, 340, 12)}
      <rect x="1110" y="680" width="360" height="26" rx="8" fill="${C.madera}"/>
      <rect x="1130" y="706" width="16" height="190" fill="${C.maderaOsc}"/><rect x="1434" y="706" width="16" height="190" fill="${C.maderaOsc}"/>
      <rect x="1180" y="600" width="150" height="80" rx="6" fill="${C.tinta}"/><rect x="1240" y="676" width="30" height="8" fill="${C.tinta}"/>
      <rect x="1360" y="640" width="70" height="40" rx="4" fill="${C.dorado}"/><rect x="1370" y="620" width="60" height="20" rx="4" fill="${p.tela2}"/>
      <rect x="1200" y="760" width="110" height="20" rx="8" fill="${p.tela}"/><rect x="1240" y="780" width="12" height="120" fill="${C.tinta}"/>
      <rect x="700" y="230" width="240" height="20" rx="6" fill="${C.madera}"/>
      <rect x="720" y="170" width="30" height="60" rx="4" fill="${p.acento}"/><rect x="756" y="180" width="30" height="50" rx="4" fill="${C.forest}"/><rect x="792" y="160" width="30" height="70" rx="4" fill="${C.dorado}"/>
      ${planta(870, 228, 0.35, p)}`,
      p.pared,
    );
  },

  dormitorioDoble(p) {
    return svg(
      `${cuarto(p)}
      ${ventana(650, 150, 300, 340, p)}
      ${cama(110, 780, 560, p, p.tela)}
      ${cama(930, 780, 560, p, p.acento)}
      ${sombra(700, 920, 180, 10)}
      <rect x="710" y="740" width="170" height="170" rx="12" fill="${C.madera}"/>
      <rect x="726" y="760" width="138" height="60" rx="8" fill="${C.maderaOsc}" opacity="0.5"/>
      <line x1="795" y1="740" x2="795" y2="650" stroke="${C.tinta}" stroke-width="6"/>
      <path d="M750 650 h90 l-18 -70 h-54z" fill="${C.dorado}"/>
      ${cuadro(180, 280, 200, 150, p)}${cuadro(1230, 280, 200, 150, p)}`,
      p.pared,
    );
  },

  bano(p) {
    let az = "";
    for (let y = 0; y < 880; y += 90) for (let x = 0; x < W; x += 90) az += `<rect x="${x + 4}" y="${y + 4}" width="82" height="82" rx="6" fill="${C.papel}" opacity="0.55"/>`;
    return svg(
      `${cuarto(p, 880)}${az}
      <rect x="0" y="880" width="${W}" height="${H - 880}" fill="${C.gris}"/>
      <rect x="980" y="120" width="480" height="760" rx="20" fill="${C.papel}" opacity="0.7"/>
      <rect x="980" y="120" width="480" height="760" rx="20" fill="none" stroke="${C.papel}" stroke-width="12"/>
      <path d="M1220 200 v80" stroke="${C.tinta}" stroke-width="10"/><ellipse cx="1220" cy="300" rx="60" ry="20" fill="${C.tinta}"/>
      ${[0, 1, 2, 3, 4].map((i) => `<line x1="${1180 + i * 20}" y1="330" x2="${1170 + i * 20}" y2="${520 + (i % 2) * 40}" stroke="${C.cielo}" stroke-width="6" stroke-linecap="round"/>`).join("")}
      <rect x="380" y="200" width="320" height="380" rx="160" fill="${C.papel}"/>
      <rect x="400" y="220" width="280" height="340" rx="140" fill="${C.cielo}"/>
      <path d="M440 300 l80 -60" stroke="${C.papel}" stroke-width="14" stroke-linecap="round" opacity="0.8"/>
      ${sombra(330, 900, 420, 14)}
      <rect x="330" y="660" width="420" height="40" rx="14" fill="${C.papel}"/>
      <path d="M380 700 h320 l-40 200 h-240z" fill="${p.acento}"/>
      <rect x="530" y="610" width="20" height="50" fill="${C.tinta}"/><rect x="530" y="610" width="60" height="16" rx="6" fill="${C.tinta}"/>
      <rect x="150" y="380" width="24" height="300" rx="10" fill="${C.madera}"/>
      <rect x="120" y="420" width="90" height="200" rx="16" fill="${p.tela}"/>
      ${planta(840, 880, 0.7, p)}`,
      p.pared,
    );
  },

  terraza(p) {
    return svg(
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${C.cielo}"/>
      <circle cx="300" cy="200" r="90" fill="${C.dorado}" opacity="0.85"/>
      ${[[160, 520, 200, 380], [400, 440, 160, 460], [600, 560, 220, 340], [880, 400, 180, 500], [1100, 500, 240, 400], [1380, 460, 200, 440]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.papel}" opacity="0.6"/>${[0, 1, 2].map((i) => `<rect x="${x + 24}" y="${y + 30 + i * 80}" width="${w - 48}" height="36" fill="${C.cielo}"/>`).join("")}`).join("")}
      <rect x="0" y="840" width="${W}" height="360" fill="${C.naranjaClaro}" opacity="0.55"/>
      ${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 160}" y1="840" x2="${i * 160 - 80}" y2="${H}" stroke="${C.naranja}" stroke-width="4" opacity="0.35"/>`).join("")}
      <rect x="0" y="720" width="${W}" height="20" fill="${C.tinta}"/>
      ${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 42}" y="740" width="8" height="100" fill="${C.tinta}"/>`).join("")}
      <rect x="0" y="830" width="${W}" height="14" fill="${C.tinta}"/>
      ${sombra(620, 1070, 360, 18)}
      <ellipse cx="800" cy="900" rx="190" ry="34" fill="${C.papel}"/>
      <rect x="790" y="930" width="20" height="140" fill="${C.tinta}"/>
      <rect x="1060" y="900" width="150" height="20" rx="8" fill="${p.acento}"/><rect x="1070" y="800" width="20" height="270" fill="${C.tinta}"/><rect x="1196" y="920" width="14" height="150" fill="${C.tinta}"/>
      <rect x="390" y="900" width="150" height="20" rx="8" fill="${p.acento}"/><rect x="510" y="800" width="20" height="270" fill="${C.tinta}"/><rect x="390" y="920" width="14" height="150" fill="${C.tinta}"/>
      <rect x="760" y="850" width="40" height="50" rx="8" fill="${p.tela2}"/>
      ${planta(180, 1130, 1.1, p)}${planta(1440, 1130, 1.2, p)}
      <path d="M0 120 Q 400 260 800 140 T 1600 160" stroke="${C.tinta}" stroke-width="3" fill="none"/>
      ${Array.from({ length: 9 }, (_, i) => `<circle cx="${100 + i * 180}" cy="${170 + (i % 2) * 20}" r="12" fill="${C.dorado}"/>`).join("")}`,
      C.cielo,
    );
  },

  estudio(p) {
    const libros = (x, y) => [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${x + i * 34}" y="${y - (i % 3) * 14 - 70}" width="28" height="${70 + (i % 3) * 14}" rx="4" fill="${[p.acento, C.forest, C.dorado, p.tela, C.naranjaClaro, C.forestDark, p.tela2][i]}"/>`).join("");
    return svg(
      `${cuarto(p)}
      <rect x="140" y="140" width="520" height="700" rx="12" fill="${C.madera}"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="160" y="${160 + i * 170}" width="480" height="150" fill="${C.maderaOsc}" opacity="0.35"/>${libros(180 + (i % 2) * 120, 310 + i * 170)}`).join("")}
      ${ventana(1000, 170, 420, 360, p)}
      ${sombra(780, 920, 760, 18)}
      <rect x="760" y="660" width="800" height="30" rx="10" fill="${C.madera}"/>
      <rect x="790" y="690" width="20" height="210" fill="${C.maderaOsc}"/><rect x="1510" y="690" width="20" height="210" fill="${C.maderaOsc}"/>
      <rect x="860" y="590" width="170" height="70" rx="6" fill="${C.tinta}"/><rect x="870" y="600" width="150" height="50" rx="4" fill="${C.cielo}"/>
      <rect x="1260" y="590" width="170" height="70" rx="6" fill="${C.tinta}"/><rect x="1270" y="600" width="150" height="50" rx="4" fill="${C.menta}"/>
      <rect x="1100" y="620" width="80" height="40" rx="4" fill="${p.tela2}"/>
      ${[920, 1320].map((x) => `<rect x="${x - 60}" y="760" width="130" height="24" rx="8" fill="${p.tela}"/><rect x="${x - 60}" y="640" width="20" height="130" rx="8" fill="${p.tela}"/><rect x="${x}" y="784" width="14" height="120" fill="${C.tinta}"/>`).join("")}
      ${lampara(1180, 300, p)}`,
      p.pared,
    );
  },

  lavadero(p) {
    const lavarropas = (x) => `${sombra(x, 900, 260, 12)}<rect x="${x}" y="560" width="260" height="330" rx="20" fill="${C.papel}"/>
      <rect x="${x}" y="560" width="260" height="60" rx="20" fill="${C.gris}"/>
      <circle cx="${x + 130}" cy="750" r="95" fill="${C.gris}"/><circle cx="${x + 130}" cy="750" r="72" fill="${C.cielo}"/>
      <path d="M${x + 80} 770 q 50 -40 100 0" stroke="${C.papel}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <circle cx="${x + 200}" cy="590" r="12" fill="${p.acento}"/>`;
    return svg(
      `${cuarto(p)}
      ${ventana(1060, 160, 340, 300, p)}
      ${lavarropas(240)}${lavarropas(540)}
      <rect x="220" y="430" width="620" height="22" rx="8" fill="${C.madera}"/>
      <rect x="260" y="370" width="60" height="60" rx="8" fill="${p.acento}"/><rect x="340" y="350" width="50" height="80" rx="8" fill="${C.forest}"/><rect x="410" y="380" width="80" height="50" rx="8" fill="${C.dorado}"/>
      <line x1="960" y1="560" x2="1520" y2="560" stroke="${C.tinta}" stroke-width="4"/>
      ${[[1000, p.tela], [1120, C.dorado], [1240, p.acento], [1360, p.tela2]].map(([x, c]) => `<path d="M${x} 560 h90 v150 l-20 -20 l-25 20 l-25 -20 l-20 20z" fill="${c}"/>`).join("")}
      ${sombra(1080, 960, 300, 12)}
      <path d="M1100 820 h260 l-30 140 h-200z" fill="${p.tela2}"/>
      <rect x="1120" y="790" width="220" height="40" rx="16" fill="${C.papel}"/>`,
      p.pared,
    );
  },
};

/** Orden de ambientes por residencia: la principal recibe todos; el resto, cuatro rotando. */
export const AMBIENTES_PRINCIPAL = ["fachada", "living", "dormitorio", "dormitorioDoble", "cocina", "comedor", "bano", "terraza", "estudio", "lavadero"];
export const AMBIENTES_RESTO = [
  ["fachada", "dormitorio", "living", "cocina"],
  ["fachada", "dormitorioDoble", "comedor", "bano"],
  ["fachada", "living", "estudio", "terraza"],
  ["fachada", "dormitorio", "cocina", "lavadero"],
];
