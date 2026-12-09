const c=document.querySelector("#lienzo"),x=c.getContext("2d"),buy=document.querySelector("#compra"),sell=document.querySelector("#venta"),bg=document.querySelector("#fondo"),status=document.querySelector("#estado"),btn=document.querySelector("#generar"),vid=document.querySelector("#video"),link=document.querySelector("#descargar");
let image=null,oldURL=null,recording=false,rafId=null;
function dateText(){return new Intl.DateTimeFormat("es-BO",{timeZone:"America/La_Paz",day:"2-digit",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}
function flagAR(a,b){x.fillStyle="#74acdf";x.fillRect(a,b,100,20);x.fillStyle="#fff";x.fillRect(a,b+20,100,22);x.fillStyle="#74acdf";x.fillRect(a,b+42,100,20);x.fillStyle="#f5c542";x.beginPath();x.arc(a+50,b+31,7,0,Math.PI*2);x.fill()}
function flagBO(a,b){x.fillStyle="#d52b1e";x.fillRect(a,b,100,21);x.fillStyle="#f9e300";x.fillRect(a,b+21,100,20);x.fillStyle="#007934";x.fillRect(a,b+41,100,21)}
function rr(a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r)}
function card(y,t,v,color){x.fillStyle="#f8fafc";rr(95,y,530,205,25);x.fill();x.textAlign="center";x.fillStyle=color;x.font="bold 34px Arial";x.fillText(t,360,y+65);x.fillStyle="#0f172a";x.font="bold 76px Arial";x.fillText(v,360,y+155)}
function draw(elapsed=1){let w=720,h=1280,g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#071a32");g.addColorStop(1,"#123e56");x.fillStyle=g;x.fillRect(0,0,w,h);if(image){let s=Math.max(w/image.width,h/image.height);x.globalAlpha=.28;x.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s);x.globalAlpha=1;x.fillStyle="#03101dcc";x.fillRect(0,0,w,h)}x.textAlign="center";x.fillStyle="#67e8f9";x.font="bold 30px Arial";x.fillText("DÓLAR EN VIVO",360,115);x.fillStyle="white";x.font="bold 52px Arial";x.fillText("COTIZACIÓN DEL DÍA",360,220);x.fillStyle="#cbd5e1";x.font="25px Arial";x.fillText(dateText(),360,275);flagAR(225,350);flagBO(395,350);x.fillStyle="white";x.font="bold 25px Arial";x.fillText("PESO ARGENTINO",360,485);let slide=(1-Math.min(1,elapsed/1.2))*90;x.save();x.translate(0,slide);card(555,"COMPRA",buy.value||"—","#0f9f6e");card(800,"VENTA",sell.value||"—","#2563eb");x.restore();x.fillStyle="#cbd5e1";x.font="24px Arial";x.fillText("Valores expresados en bolivianos (Bs)",360,1090);x.fillStyle="white";x.font="bold 25px Arial";x.fillText("ARGENTINA  •  BOLIVIA",360,1160);x.fillStyle="#94a3b8";x.font="20px Arial";x.fillText("Consulta la cotización antes de operar",360,1210)}
function preview(){draw(2)}
buy.addEventListener("input",preview);sell.addEventListener("input",preview);
bg.addEventListener("change",()=>{let f=bg.files&&bg.files[0];if(!f)return;let u=URL.createObjectURL(f),im=new Image();im.onload=()=>{image=im;URL.revokeObjectURL(u);preview()};im.onerror=()=>{status.textContent="No se pudo abrir esa imagen.";URL.revokeObjectURL(u)};im.src=u});
btn.addEventListener("click",()=>{let a=Number(buy.value),b=Number(sell.value);if(!(a>0&&b>0)){status.textContent="Ingresa compra y venta válidas.";return}if(b<a){status.textContent="La venta no debería ser menor que la compra.";return}if(!window.MediaRecorder||!c.captureStream){status.textContent="Tu navegador no permite grabar. Prueba Chrome actualizado.";return}
btn.disabled=true;link.hidden=true;vid.hidden=true;status.textContent="Grabando 10 segundos. Mantén esta página abierta.";let stream=c.captureStream(30),track=stream.getVideoTracks()[0],mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));let rec;try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)}catch(e){stream.getTracks().forEach(t=>t.stop());status.textContent="No se pudo iniciar la grabación.";btn.disabled=false;return}
let chunks=[],start=0;rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};rec.onerror=()=>{recording=false;if(rafId)cancelAnimationFrame(rafId);stream.getTracks().forEach(t=>t.stop());status.textContent="Error al grabar. Intenta nuevamente.";btn.disabled=false};

rec.onstop = async () => {
  recording = false;
  if (rafId) cancelAnimationFrame(rafId);
  stream.getTracks().forEach(t => t.stop());

  const blob = new Blob(chunks, {
    type: rec.mimeType || "video/webm"
  });

  if (blob.size < 50000) {
    status.textContent = "El video es demasiado pequeño. Intenta nuevamente.";
    btn.disabled = false;
    return;
  }

  status.textContent = "Enviando video a Render para agregar la voz de Marcelo...";
  btn.disabled = true;

  try {
    const texto =
      `Cotización del día. Peso argentino. ` +
      `Compra: ${buy.value} bolivianos. ` +
      `Venta: ${sell.value} bolivianos. ` +
      `Valores expresados en bolivianos. ` +
      `Consulta la cotización antes de operar.`;

    const datos = new FormData();
    datos.append("video", new File([blob], "cotizacion.webm", {
      type: "video/webm"
    }));
    datos.append("texto", texto);

    const respuesta = await fetch(
      "https://tiktok-voz-api.onrender.com/generar",
      {
        method: "POST",
        body: datos
      }
    );

    if (!respuesta.ok) {
      const error = await respuesta.text();
      throw new Error(error);
    }

    const mp4 = await respuesta.blob();

    if (oldURL) URL.revokeObjectURL(oldURL);
    oldURL = URL.createObjectURL(mp4);

    vid.src = oldURL;
    vid.hidden = false;
    link.href = oldURL;
    link.download = "cotizacion-con-voz.mp4";
    link.hidden = false;

    status.textContent = "¡Video MP4 con voz de Marcelo listo! Reprodúcelo antes de descargar.";
  } catch (error) {
    status.textContent = "Error al generar la voz: " + error.message;
  }

  btn.disabled = false;
};

recording=true;const tick=now=>{if(!recording)return;if(!start)start=now;let t=(now-start)/1000;draw(t);if(track&&track.requestFrame)track.requestFrame();if(t>=10){if(rec.state==="recording")rec.stop();return}rafId=requestAnimationFrame(tick)};rec.start(500);rafId=requestAnimationFrame(tick)});
preview();
