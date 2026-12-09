const fecha = new Intl.DateTimeFormat("es-BO", {
  timeZone: "America/La_Paz",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(new Date());

const texto =
  `Hoy, ${fecha}, presentamos la cotización del peso argentino frente al boliviano. ` +
  `El precio de compra es de ${buy.value} bolivianos. ` +
  `El precio de venta es de ${sell.value} bolivianos. ` +
  `Estos son los valores informados para hoy. ` +
  `Síguenos para conocer las próximas actualizaciones. ` +
  `También se realizan transferencias.`;
function dateText(){return new Intl.DateTimeFormat("es-BO",{timeZone:"America/La_Paz",day:"2-digit",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}
function flagAR(a,b){x.fillStyle="#74acdf";x.fillRect(a,b,100,20);x.fillStyle="#fff";x.fillRect(a,b+20,100,22);x.fillStyle="#74acdf";x.fillRect(a,b+42,100,20);x.fillStyle="#f5c542";x.beginPath();x.arc(a+50,b+31,7,0,7);x.fill()}
function flagBO(a,b){x.fillStyle="#d52b1e";x.fillRect(a,b,100,21);x.fillStyle="#f9e300";x.fillRect(a,b+21,100,20);x.fillStyle="#007934";x.fillRect(a,b+41,100,21)}
function card(y,title,value,color){x.fillStyle="#f8fafc";x.beginPath();x.roundRect(95,y,530,205,25);x.fill();x.textAlign="center";x.fillStyle=color;x.font="bold 34px Arial";x.fillText(title,360,y+65);x.fillStyle="#0f172a";x.font="bold 76px Arial";x.fillText(value,360,y+155)}
function draw(){let w=720,h=1280,g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#071a32");g.addColorStop(1,"#123e56");x.fillStyle=g;x.fillRect(0,0,w,h);if(image){let s=Math.max(w/image.width,h/image.height);x.globalAlpha=.28;x.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s);x.globalAlpha=1;x.fillStyle="#03101dcc";x.fillRect(0,0,w,h)}x.textAlign="center";x.fillStyle="#67e8f9";x.font="bold 30px Arial";x.fillText("DÓLAR EN VIVO",360,115);x.fillStyle="white";x.font="bold 52px Arial";x.fillText("COTIZACIÓN DEL DÍA",360,220);x.fillStyle="#cbd5e1";x.font="25px Arial";x.fillText(dateText(),360,275);flagAR(225,350);flagBO(395,350);x.fillStyle="white";x.font="bold 25px Arial";x.fillText("PESO ARGENTINO",360,485);card(555,"COMPRA",buy.value||"—","#0f9f6e");card(800,"VENTA",sell.value||"—","#2563eb");x.fillStyle="#cbd5e1";x.font="24px Arial";x.fillText("Valores expresados en bolivianos (Bs)",360,1090);x.fillStyle="white";x.font="bold 25px Arial";x.fillText("ARGENTINA  •  BOLIVIA",360,1160);x.fillStyle="#94a3b8";x.font="20px Arial";x.fillText("Consulta la cotización antes de operar",360,1210)}
buy.addEventListener("input",draw);sell.addEventListener("input",draw);bg.addEventListener("change",()=>{let f=bg.files[0];if(!f)return;let u=URL.createObjectURL(f),im=new Image();im.onload=()=>{image=im;URL.revokeObjectURL(u);draw()};im.onerror=()=>{status.textContent="No se pudo abrir esa imagen.";URL.revokeObjectURL(u)};im.src=u});
btn.addEventListener("click",()=>{let a=Number(buy.value),b=Number(sell.value);if(!(a>0&&b>0)){status.textContent="Ingresa compra y venta válidas.";return}if(b<a){status.textContent="La venta no debería ser menor que la compra. Revisa los valores.";return}if(!window.MediaRecorder||!c.captureStream){status.textContent="Tu navegador no permite grabar. Prueba Chrome actualizado.";return}btn.disabled=true;status.textContent="Generando video. Mantén la página abierta…";draw();let stream=c.captureStream(30),mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));let rec;try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)}catch(e){status.textContent="No se pudo iniciar la grabación en este celular.";btn.disabled=false;stream.getTracks().forEach(t=>t.stop());return}let chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{let blob=new Blob(chunks,{type:rec.mimeType||"video/webm"});if(oldURL)URL.revokeObjectURL(oldURL);oldURL=URL.createObjectURL(blob);vid.src=oldURL;vid.hidden=false;link.href=oldURL;link.hidden=false;status.textContent="Video listo. Reprodúcelo y descárgalo para revisarlo.";btn.disabled=false;stream.getTracks().forEach(t=>t.stop())};rec.start();setTimeout(()=>{if(rec.state==="recording")rec.stop()},10000)});
draw();
