const c = document.querySelector("#lienzo");
const x = c.getContext("2d");
const buy = document.querySelector("#compra");
const sell = document.querySelector("#venta");
const bg = document.querySelector("#fondo");
const status = document.querySelector("#estado");
const btn = document.querySelector("#generar");
const vid = document.querySelector("#video");
const link = document.querySelector("#descargar");
const API_VOZ = "https://tiktok-voz-api.onrender.com/voz";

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

function card(y, t, v, color) {
  x.save();

  // Sombra exterior
  x.shadowColor = color;
  x.shadowBlur = 25;

  // Tarjeta oscura
  x.fillStyle = "#101e32";
  rr(65, y, 590, 205, 25);
  x.fill();

  x.shadowBlur = 0;

  // Borde luminoso
  x.strokeStyle = color;
  x.lineWidth = 3;
  rr(65, y, 590, 205, 25);
  x.stroke();

  // Línea decorativa superior
  x.fillStyle = color;
  rr(90, y + 15, 540, 5, 3);
  x.fill();

  // Título
  x.textAlign = "center";
  x.fillStyle = color;
  x.font = "bold 38px Arial";
  x.fillText(t, 360, y + 75);

  // Precio
  x.fillStyle = "#ffffff";
  x.font = "bold 78px Arial";
  x.fillText(v, 360, y + 165);

  x.restore();
}

function draw(elapsed = 1) {
  const w = 720;
  const h = 1280;
  const g = x.createLinearGradient(0, 0, w, h);

  g.addColorStop(0, "#071a32");
  g.addColorStop(1, "#123e56");

  x.fillStyle = g;
  x.fillRect(0, 0, w, h);

  if (image) {
    const s = Math.max(w / image.width, h / image.height);
    x.globalAlpha = 0.28;
    x.drawImage(
      image,
      (w - image.width * s) / 2,
      (h - image.height * s) / 2,
      image.width * s,
      image.height * s
    );
    x.globalAlpha = 1;
    x.fillStyle = "#03101dcc";
    x.fillRect(0, 0, w, h);
  }

  x.textAlign = "center";
  x.fillStyle = "#67e8f9";
  x.font = "bold 30px Arial";
  x.fillText("DÓLAR EN VIVO", 360, 115);

  x.fillStyle = "white";
  x.font = "bold 52px Arial";
  x.fillText("COTIZACIÓN DEL DÍA", 360, 220);

  x.fillStyle = "#cbd5e1";
  x.font = "25px Arial";
  x.fillText(dateText(), 360, 275);

  flagAR(225, 350);
  flagBO(395, 350);

  x.fillStyle = "white";
  x.font = "bold 25px Arial";
  x.fillText("PESO ARGENTINO", 360, 485);

  const slide = (1 - Math.min(1, elapsed / 1.2)) * 90;

  x.save();
  x.translate(0, slide);
  card(555, "COMPRA", buy.value || "—", "#0f9f6e");
  card(800, "VENTA", sell.value || "—", "#2563eb");
  x.restore();

  x.fillStyle = "#cbd5e1";
  x.font = "24px Arial";
  x.fillText("Valores expresados en bolivianos (Bs)", 360, 1090);

  x.fillStyle = "white";
  x.font = "bold 25px Arial";
  x.fillText("ARGENTINA  •  BOLIVIA", 360, 1160);

  x.fillStyle = "#94a3b8";
  x.font = "20px Arial";
  x.fillText("Consulta la cotización antes de operar", 360, 1210);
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

    rec.onstop = () => {
      cleanup();

      const blob = new Blob(chunks, {
        type: rec.mimeType || "video/webm"
      });

      if (blob.size < 50000) {
        status.textContent = "El video quedó demasiado pequeño.";
        btn.disabled = false;
        return;
      }

      if (oldURL) URL.revokeObjectURL(oldURL);

      oldURL = URL.createObjectURL(blob);
      vid.src = oldURL;
      vid.hidden = false;

      link.href = oldURL;
      link.hidden = false;

      status.textContent =
        "¡Video con voz automática listo! Reprodúcelo antes de descargar.";

      btn.disabled = false;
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
