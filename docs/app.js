const c = document.querySelector("#lienzo");
const x = c.getContext("2d");
const buy = document.querySelector("#compra");
const sell = document.querySelector("#venta");
const bg = document.querySelector("#fondo");
const status = document.querySelector("#estado");
const btn = document.querySelector("#generar");
const vid = document.querySelector("#video");
const link = document.querySelector("#descargar");
const shareTikTok = document.querySelector("#compartirTikTok");

shareTikTok.addEventListener("click", async () => {
  try {
    if (!oldURL) {
      status.textContent = "Primero debes generar el video.";
      return;
    }

    const response = await fetch(oldURL);
    const blob = await response.blob();

    const file = new File(
      [blob],
      "cotizacion-tiktok.webm",
      { type: "video/webm" }
    );

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "Cotización del día",
        text: "Cotización Argentina - Bolivia"
      });
    } else {
      status.textContent =
        "Tu navegador no permite compartir el video. Descárgalo y súbelo a TikTok.";
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      status.textContent = "No se pudo compartir. Descarga el video.";
    }
  }
});

const API_VOZ = "https://tiktok-voz-api.onrender.com/voz";
const API_CONVERTIR = "https://tiktok-voz-api.onrender.com/convertir";
const DURACION = 26;

let image = null;
let oldURL = null;
let recording = false;

function dateText() {
  return new Intl.DateTimeFormat("es-BO", {
    timeZone: "America/La_Paz",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(new Date()).toUpperCase();
}

function flagAR(a, b) {
  x.fillStyle = "#74acdf";
  x.fillRect(a, b, 100, 20);
  x.fillStyle = "#fff";
  x.fillRect(a, b + 20, 100, 22);
  x.fillStyle = "#74acdf";
  x.fillRect(a, b + 42, 100, 20);
  x.fillStyle = "#f5c542";
  x.beginPath();
  x.arc(a + 50, b + 31, 7, 0, Math.PI * 2);
  x.fill();
}

function flagBO(a, b) {
  x.fillStyle = "#d52b1e";
  x.fillRect(a, b, 100, 21);
  x.fillStyle = "#f9e300";
  x.fillRect(a, b + 21, 100, 20);
  x.fillStyle = "#007934";
  x.fillRect(a, b + 41, 100, 21);
}

function rr(a, b, w, h, r) {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
}

function card(cx, y, t, v, elapsed, appearAt) {
  const p = Math.max(0, Math.min(1, (elapsed - appearAt) / 0.5));
  if (p <= 0) return;

  const scale = 0.85 + 0.15 * p;
  const w = 295 * scale;
  const h = 210 * scale;
  const left = cx - w / 2;
  const top = y - h / 2;

  x.save();
  x.globalAlpha = p;

  x.fillStyle = "#1e293b";
  rr(left, top, w, h, 4);
  x.fill();

  x.textAlign = "center";
  x.font = "40px Arial";
  x.lineWidth = 4;
  x.strokeStyle = "#000000";
  x.fillStyle = "#94a3b8";
  x.strokeText(t, cx, top + 58);
  x.fillText(t, cx, top + 58);

  x.font = "bold 56px Arial";
  x.fillStyle = "#ffffff";
  x.strokeText("Bs " + v, cx, top + 145);
  x.fillText("Bs " + v, cx, top + 145);

  x.restore();
}

function draw(elapsed = 10) {
  const w = 720;
  const h = 1280;

  // Fondo
  x.fillStyle = "#101827";
  x.fillRect(0, 0, w, h);

  if (image) {
    const s = Math.max(w / image.width, h / image.height);
    const iw = image.width * s;
    const ih = image.height * s;

    x.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);

    x.fillStyle = "rgba(0,0,0,0.25)";
    x.fillRect(0, 0, w, h);
  }

  // Título
  x.textAlign = "center";
  x.font = "bold 56px Arial";
  x.lineWidth = 8;
  x.strokeStyle = "#000000";
  x.fillStyle = "#ffffff";
  x.strokeText("COTIZACIÓN DEL DÍA", 360, 300);
  x.fillText("COTIZACIÓN DEL DÍA", 360, 300);

  // Fecha
  x.font = "bold 42px Arial";
  x.fillStyle = "#38bdf8";
  x.strokeText(dateText(), 360, 395);
  x.fillText(dateText(), 360, 395);

  // Separador
  x.fillStyle = "#64748b";
  x.fillRect(55, 500, 610, 2);

  // Bandera argentina y moneda
  flagAR(75, 555);

  x.font = "bold 52px Arial";
  x.fillStyle = "#ffffff";
  x.fillText("PESO ARGENTINO", 405, 610);

  // Tarjetas de compra y venta
  card(202.5, 755, "COMPRA", buy.value || "—", elapsed, 0);
  card(517.5, 755, "VENTA", sell.value || "—", elapsed, 0);

  // Texto inferior
  x.textAlign = "center";
  x.font = "32px Arial";
  x.fillStyle = "#ffffff";
  x.fillText("Cotización frente al boliviano", 330, 920);

  // Bandera boliviana
  flagBO(625, 895);

  x.font = "bold 30px Arial";
  x.fillStyle = "#38bdf8";
  x.fillText("DÓLAR EN VIVO", 360, 1050);

  x.font = "bold 30px Arial";
  x.fillStyle = "#ffffff";
  x.fillText("SE REALIZAN TRANSFERENCIAS", 360, 1120);
}


function preview() {
  draw(2);
}

buy.addEventListener("input", preview);
sell.addEventListener("input", preview);

bg.addEventListener("change", () => {
  const f = bg.files && bg.files[0];
  if (!f) return;

  const u = URL.createObjectURL(f);
  const im = new Image();

  im.onload = () => {
    image = im;
    URL.revokeObjectURL(u);
    preview();
  };

  im.onerror = () => {
    status.textContent = "No se pudo abrir esa imagen.";
    URL.revokeObjectURL(u);
  };

  im.src = u;
});

btn.addEventListener("click", async () => {
  const compra = Number(buy.value);
  const venta = Number(sell.value);

  if (!(compra > 0 && venta > 0)) {
    status.textContent = "Ingresa compra y venta válidas.";
    return;
  }

  if (venta < compra) {
    status.textContent = "La venta no debería ser menor que la compra.";
    return;
  }

  if (!window.MediaRecorder || !c.captureStream) {
    status.textContent = "Tu navegador no permite grabar.";
    return;
  }

  btn.disabled = true;
  link.hidden = true;
  shareTikTok.hidden = true;
  vid.hidden = true;

  let audioContext;
  let canvasStream;
  let mixedStream;
  let source;
  let rec;
  let chunks = [];
  let rafId;
  let stopped = false;

  function cleanup() {
    if (stopped) return;
    stopped = true;
    recording = false;

    if (rafId) cancelAnimationFrame(rafId);

    if (canvasStream) {
      canvasStream.getTracks().forEach(track => track.stop());
    }

    if (mixedStream) {
      mixedStream.getTracks().forEach(track => track.stop());
    }

    if (audioContext && audioContext.state !== "closed") {
      audioContext.close();
    }
  }

  try {
    status.textContent = "Generando voz con los precios ingresados...";

    const response = await fetch(API_VOZ, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        compra: buy.value,
        venta: sell.value
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "El servidor no pudo generar la voz.");
    }

    const audioBlob = await response.blob();

    if (!audioBlob.size) {
      throw new Error("El servidor devolvió un audio vacío.");
    }

    status.textContent = "Preparando video y voz...";

    audioContext = new AudioContext();
    await audioContext.resume();

    const audioBuffer = await audioContext.decodeAudioData(
      await audioBlob.arrayBuffer()
    );

    if (audioBuffer.duration > DURACION + 0.5) {
      throw new Error("La voz dura más de 26 segundos.");
    }

    canvasStream = c.captureStream(30);

    const destination = audioContext.createMediaStreamDestination();

    source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(destination);

    mixedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...destination.stream.getAudioTracks()
    ]);

    const mime = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ].find(type => MediaRecorder.isTypeSupported(type));

    rec = new MediaRecorder(
      mixedStream,
      mime ? { mimeType: mime } : undefined
    );

    rec.ondataavailable = event => {
      if (event.data && event.data.size) {
        chunks.push(event.data);
      }
    };

    rec.onerror = () => {
      cleanup();
      status.textContent = "Error durante la grabación.";
      btn.disabled = false;
    };

rec.onstop = async () => {
  cleanup();

  try {
    const blob = new Blob(chunks, {
      type: rec.mimeType || "video/webm"
    });

    if (blob.size < 50000) {
      throw new Error("El video quedó demasiado pequeño.");
    }

    status.textContent = "Convirtiendo video a MP4 compatible con TikTok...";

    const form = new FormData();

    form.append(
      "video",
      new File([blob], "video.webm", {
        type: "video/webm"
      })
    );

    const response = await fetch(API_CONVERTIR, {
      method: "POST",
      body: form
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.detail || "No se pudo convertir el video.");
    }

    const mp4 = await response.blob();

    if (!mp4.size) {
      throw new Error("El servidor devolvió un MP4 vacío.");
    }

    if (oldURL) URL.revokeObjectURL(oldURL);

    oldURL = URL.createObjectURL(
      new Blob([mp4], { type: "video/mp4" })
    );

    vid.src = oldURL;
    vid.hidden = false;

    link.href = oldURL;
    link.download = "cotizacion-tiktok.mp4";
    link.hidden = false;

    shareTikTok.hidden = false;

    status.textContent =
      "¡Video MP4 con sonido listo! Reprodúcelo antes de compartir.";

  } catch (error) {
    status.textContent = "Error: " + error.message;
  } finally {
    btn.disabled = false;
  }
};



    recording = true;
    let start = 0;

    function tick(now) {
      if (!recording) return;

      if (!start) start = now;

      const elapsed = (now - start) / 1000;
      draw(elapsed);

      const videoTrack = canvasStream.getVideoTracks()[0];

      if (videoTrack && videoTrack.requestFrame) {
        videoTrack.requestFrame();
      }

      if (elapsed >= DURACION) {
        if (rec.state === "recording") rec.stop();
        return;
      }

      rafId = requestAnimationFrame(tick);
    }

    rec.start(250);
    source.start(0);

    status.textContent = "Grabando video y voz durante 26 segundos...";
    rafId = requestAnimationFrame(tick);

  } catch (error) {
    cleanup();
    status.textContent = "No se pudo generar: " + error.message;
    btn.disabled = false;
  }
});

preview();
