9require("dotenv").config();

const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { spawn } = require("child_process");

const app = express();
const PORT = 3000;

const BASE = __dirname;
const CARPETA_FONDOS = path.join(BASE, "imagenes", "fondos");
const CARPETA_VIDEOS = path.join(BASE, "videos");

const CONFIG = path.join(BASE, "config.json");

fs.mkdirSync(CARPETA_FONDOS, { recursive: true });
fs.mkdirSync(CARPETA_VIDEOS, { recursive: true });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/imagenes", express.static(path.join(BASE, "imagenes")));
app.use("/videos", express.static(CARPETA_VIDEOS));

app.get("/descargar-video", (req, res) => {
  const archivo = path.join(CARPETA_VIDEOS, "video_cotizacion.mp4");

  if (!fs.existsSync(archivo)) {
    return res.status(404).send("Todavía no hay un video generado");
  }

  res.download(archivo, "cotizacion_dolar_en_vivo.mp4");
});

function leerConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  } catch {
    return { fondo: "" };
  }
}

function guardarConfig(datos) {
  fs.writeFileSync(CONFIG, JSON.stringify(datos, null, 2));
}

const almacenamiento = multer.diskStorage({
  destination: (req, file, cb) => cb(null, CARPETA_FONDOS),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, "fondo_" + Date.now() + ext);
  }
});

const subir = multer({
  storage: almacenamiento,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const permitidos = [".jpg", ".jpeg", ".png", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, permitidos.includes(ext));
  }
});

app.get("/", (req, res) => {
  const config = leerConfig();
  const archivos = fs.readdirSync(CARPETA_FONDOS)
    .filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));

  const fondos = archivos.map(f => ({
    nombre: f,
    url: "/imagenes/fondos/" + encodeURIComponent(f),
    activo: f === config.fondo
  }));

  res.send(`
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dólar en Vivo</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:18px;background:#0b1220;color:white;font-family:Arial}
.panel{max-width:520px;margin:15px auto;background:#172338;padding:20px;border-radius:18px}
h1{text-align:center;color:#38bdf8;margin-bottom:5px}
.sub{text-align:center;color:#94a3b8}
label{display:block;margin-top:16px;color:#cbd5e1}
input,button{width:100%;padding:14px;margin-top:8px;border:0;border-radius:9px;font-size:16px}
input{background:#0f172a;color:white;border:1px solid #334155}
button{background:#16a34a;color:white;font-weight:bold;cursor:pointer}
.sec{margin-top:28px;border-top:1px solid #334155;padding-top:18px}
.fondos{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.fondo{background:#0f172a;padding:9px;border-radius:12px;border:2px solid #334155}
.fondo.activo{border-color:#22c55e}
.fondo img{width:100%;height:115px;object-fit:cover;border-radius:7px}
.fondo button{padding:9px;font-size:13px;background:#2563eb}
.estado{color:#86efac;font-size:13px}
#resultado{margin-top:18px;line-height:1.5;overflow-wrap:anywhere}
video{width:100%;margin-top:15px;border-radius:12px}
</style>
</head>
<body>
<div class="panel">
<h1>DÓLAR EN VIVO</h1>
<p class="sub">Panel de administración</p>

<div class="sec">
<h3>1. Cotización del dia.</h3>
<form id="formulario">
<label>Precio de compra (Bs)</label>
<input name="compra" type="number" min="0.0001" step="0.0001" required>
<label>Precio de venta (Bs)</label>
<input name="venta" type="number" min="0.0001" step="0.0001" required>
<button type="submit">GENERAR VIDEO</button>
</form>
<div id="resultado"></div>
<button type="button" id="btnCompartir" style="display:none" onclick="compartirVideo('/descargar-video')">ENVIAR A TIKTOK</button>
</div>

<div class="sec">
<h3>2. Administrar fondos</h3>
<form id="subida" enctype="multipart/form-data">
<label>Subir una imagen desde el celular</label>
<input type="file" name="fondo" accept="image/png,image/jpeg,image/webp" required>
<button type="submit">SUBIR FONDO</button>
</form>
<div id="mensajeFondo"></div>
<h3>Elegir fondo para el video</h3>
<div class="fondos">
${fondos.map(f => `
<div class="fondo ${f.activo ? "activo" : ""}">
<img src="${f.url}" alt="Fondo">
<p>${f.nombre}</p>
${f.activo ? '<p class="estado">Fondo seleccionado</p>' :
`<button onclick="seleccionar('${encodeURIComponent(f.nombre)}')">SELECCIONAR</button>`}
</div>`).join("")}
</div>
</div>
</div>

<script>
document.getElementById("formulario").onsubmit = async function(e){
 e.preventDefault();
 const resultado = document.getElementById("resultado");
 resultado.textContent = "Generando video, espera...";
 const datos = Object.fromEntries(new FormData(this).entries());
 try {
  const r = await fetch("/generar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(datos)});
  const d = await r.json();
  if(!r.ok) throw new Error(d.error || "Error al generar");
  resultado.innerHTML = "<p>Video generado. Revísalo antes de publicar.</p><video controls playsinline src='"+d.video+"'></video><p><a style='color:#38bdf8' href='/descargar-video' download>Guardar video</a></p>";
document.getElementById("btnCompartir").style.display = "block";
 } catch(err) { resultado.textContent = err.message; }
};

document.getElementById("subida").onsubmit = async function(e){
 e.preventDefault();
 const datos = new FormData(this);
 const r = await fetch("/subir-fondo",{method:"POST",body:datos});
 const d = await r.json();
 document.getElementById("mensajeFondo").textContent = d.error || d.mensaje;
 if(r.ok) location.reload();
};
async function compartirVideo(url) {
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error("No se pudo obtener el video");

    const blob = await respuesta.blob();

    const archivo = new File(
      [blob],
      "cotizacion_dolar_en_vivo.mp4",
      { type: "video/mp4" }
    );

    if (!navigator.canShare || !navigator.canShare({ files: [archivo] })) {
      alert("Tu navegador no permite compartir este video directamente. Usa Guardar video.");
      return;
    }

    await navigator.share({
      files: [archivo],
      title: "DÓLAR EN VIVO",
      text: "Cotización del día"
    });

  } catch (error) {
    if (error.name !== "AbortError") {
      alert("No se pudo compartir: " + error.message);
    }
  }
}

async function seleccionar(nombre){
 const r = await fetch("/seleccionar-fondo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nombre:decodeURIComponent(nombre)})});
 const d = await r.json();
 if(!r.ok) alert(d.error);
 else location.reload();
}
</script>
</body>
</html>
`);
});

app.post("/subir-fondo", subir.single("fondo"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No se pudo subir la imagen. Usa JPG, PNG o WEBP." });
  }
  res.json({ mensaje: "Fondo subido correctamente." });
});

app.post("/seleccionar-fondo", (req, res) => {
  const nombre = path.basename(req.body.nombre || "");
  const archivo = path.join(CARPETA_FONDOS, nombre);

  if (!nombre || !fs.existsSync(archivo)) {
    return res.status(404).json({ error: "No se encontró ese fondo." });
  }

  guardarConfig({ ...leerConfig(), fondo: nombre });
  res.json({ mensaje: "Fondo seleccionado." });
});

app.post("/generar", (req, res) => {
  const compra = Number(req.body.compra);
  const venta = Number(req.body.venta);

  if (!Number.isFinite(compra) || !Number.isFinite(venta) ||
      compra <= 0 || venta <= 0 || venta < compra) {
    return res.status(400).json({ error: "Verifica los precios. La venta debe ser igual o mayor que la compra." });
  }

  const proceso = spawn("python", [
    path.join(BASE, "generar_video.py"),
    String(compra),
    String(venta)
  ], { cwd: BASE });

  let errores = "";
  proceso.stderr.on("data", d => errores += d.toString());

  proceso.on("error", err => {
    res.status(500).json({ error: "No se pudo iniciar Python: " + err.message });
  });

  proceso.on("close", codigo => {
    if (codigo !== 0) {
      return res.status(500).json({ error: "Error al generar el video: " + errores.slice(-1200) });
    }
    res.json({ video: "/videos/video_cotizacion.mp4?t=" + Date.now() });
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Panel Dólar en Vivo: http://localhost:" + PORT);
});
