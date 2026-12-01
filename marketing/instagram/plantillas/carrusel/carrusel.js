// Plantilla de carrusel: arma los recortes de captura.
// <div class="shot" data-src="ruta.png" data-crop="x,y,w,h" style="width:900px"></div>
// x, y, w, h en píxeles de la captura original. El alto sale de la proporción del recorte.
// data-height fija el alto y deja que el recorte siga hacia abajo (útil para «cortada abajo»).
document.querySelectorAll(".shot[data-src]").forEach((el) => {
  const [x, y, w, h] = el.dataset.crop.split(",").map(Number);
  const width = el.getBoundingClientRect().width || parseFloat(el.style.width);
  const k = width / w;
  el.style.height = (el.dataset.height ? Number(el.dataset.height) : h * k) + "px";
  const img = new Image();
  img.src = el.dataset.src;
  img.alt = "";
  img.decoding = "sync";
  img.onload = () => {
    img.style.width = img.naturalWidth * k + "px";
    img.style.left = -x * k + "px";
    img.style.top = -y * k + "px";
    img.dataset.ready = "1";
  };
  el.appendChild(img);
});

// Fondo continuo: una capa de N × 1080 px, cortada por diapositiva, para que las formas crucen los bordes.
(() => {
  const slides = [...document.querySelectorAll(".slide")];
  if (!slides.length || document.body.dataset.fondo === "liso") return;
  const W = 1080, H = 1350, n = slides.length;
  const cs = getComputedStyle(document.body);
  const c = (v) => cs.getPropertyValue(v).trim();
  let svg = "";
  // Círculos centrados en cada borde: mitad en una diapositiva, mitad en la siguiente. Alternan abajo y arriba.
  for (let i = 1; i < n; i++) {
    const low = i % 2 === 1;
    svg += `<circle cx="${i * W}" cy="${low ? 1210 : 40}" r="${low ? 290 : 210}" style="fill:${i % 3 === 0 ? c("--deco-b") : c("--deco-a")}"/>`;
  }
  // Línea ondulada que recorre todo el carrusel por la franja baja.
  const ys = [1010, 1230, 1080, 1250, 980, 1200, 1060, 1240, 1000, 1220, 1090, 1250];
  let d = `M -20 ${ys[0]}`;
  for (let k = 0; k < n * 2; k++) {
    const x0 = (k * W) / 2, x1 = ((k + 1) * W) / 2, y0 = ys[k % ys.length], y1 = ys[(k + 1) % ys.length];
    d += ` C ${x0 + W / 4} ${y0} ${x1 - W / 4} ${y1} ${x1} ${y1}`;
  }
  svg += `<path d="${d}" style="fill:none;stroke:${c("--deco-line")};stroke-width:5;stroke-linecap:round"/>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * W}" height="${H}">${svg}</svg>`)}")`;
  slides.forEach((s, i) => {
    const el = document.createElement("div");
    el.className = "deco";
    el.style.backgroundImage = url;
    el.style.backgroundSize = `${n * W}px ${H}px`;
    el.style.backgroundPosition = `${-i * W}px 0`;
    s.prepend(el);
  });
})();
