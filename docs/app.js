const c=document.querySelector("#lienzo"),x=c.getContext("2d"),buy=document.querySelector("#compra"),sell=document.querySelector("#venta"),bg=document.querySelector("#fondo"),status=document.querySelector("#estado"),btn=document.querySelector("#generar"),vid=document.querySelector("#video"),link=document.querySelector("#descargar");
let image=null,oldURL=null,recording=false,rafId=null;
const W=720,H=1280;
function dateText(){return new Intl.DateTimeFormat("es-BO",{timeZone:"America/La_Paz",day:"2-digit",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}
function fitImage(im){const s=Math.max(W/im.width,H/im.height),iw=im.width*s,ih=im.height*s;x.drawImage(im,(W-iw)/2,(H-ih)/2,iw,ih)}
function flagAR(a,b){x.fillStyle="#74acdf";x.fillRect(a,b,52,22);x.fillStyle="#fff";x.fillRect(a,b+22,52,22);x.fillStyle="#74acdf";x.fillRect(a,b+44,52,22);x.fillStyle="#f5c542";x.beginPath();x.arc(a+26,b+33,6,0,Math.PI*2);x.fill()}
function flagBO(a,b){x.fillStyle="#d52b1e";x.fillRect(a,b,52,22);x.fillStyle="#f9e300";x.fillRect(a,b+22,52,22);x.fillStyle="#007934";x.fillRect(a,b+44,52,22)}
function centered(text,y,font,color,stroke=true){x.textAlign="center";x.textBaseline="alphabetic";x.font=font;x.fillStyle=color;if(stroke){x.lineWidth=5;x.strokeStyle="#05080d";x.shadowColor="#000";x.shadowBlur=7;x.shadowOffsetX=2;x.shadowOffsetY=3;x.strokeText(text,W/2,y);x.shadowBlur=0;x.shadowOffsetX=0;x.shadowOffsetY=0}x.fillText(text,W/2,y)}
function card(start,title,value,elapsed){const p=Math.max(0,Math.min(1,(elapsed-start)/.55));if(p<=0)return;const scale=.85+.15*p,w=295*scale,h=210*scale,cx=start===4?202.5:517.5,cy=755;x.save();x.globalAlpha=p;x.fillStyle="#1e293b";x.fillRect(cx-w/2,cy-h/2,w,h);x.textAlign="center";x.fillStyle="#94a3b8";x.font="40px Arial";x.fillText(title,cx,cy-48);x.fillStyle="#fff";x.font="bold 56px Arial";x.lineWidth=3;x.strokeStyle="#05080d";x.strokeText(value,cx,cy+32);x.fillText(value,cx,cy+32);x.restore()}
function draw(elapsed=10){
 x.clearRect(0,0,W,H);
 if(image){fitImage(image);x.fillStyle="rgba(3,8,18,.38)";x.fillRect(0,0,W,H)}else{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#071426");g.addColorStop(.55,"#102b49");g.addColorStop(1,"#020814");x.fillStyle=g;x.fillRect(0,0,W,H)}
 // Gráficos financieros discretos sobre el fondo elegido.
 x.save();x.globalAlpha=image?.22:.55;x.strokeStyle="#00bde8";x.lineWidth=3;
 for(let i=0;i<7;i++){const xx=35+i*108,base=875-i*42;x.beginPath();x.moveTo(xx,base-70);x.lineTo(xx,base+25);x.stroke();x.fillStyle="#078db3";x.fillRect(xx-7,base-48,14,48)}x.restore();
 const t=Math.max(0,elapsed);
 x.save();x.globalAlpha=Math.min(1,t/1);centered("COTIZACIÓN DEL DÍA",370,"bold 48px Arial","#fff");x.restore();
 x.save();x.globalAlpha=Math.max(0,Math.min(1,(t-1)/.7));centered(dateText(),465,"bold 34px Arial","#38bdf8");x.restore();
 x.fillStyle="rgba(148,163,184,.65)";x.fillRect(55,525,610,2);
 x.save();x.globalAlpha=Math.max(0,Math.min(1,(t-2)/.7));flagAR(75,565);flagBO(593,565);centered("PESO ARGENTINO",625,"bold 42px Arial","#fff");x.restore();
 const a=Number(buy.value),b=Number(sell.value),fmt=n=>Number.isFinite(n)&&n>0?("Bs "+n.toFixed(4).replace(/0+$/ ,"").replace(/\.$/,"")):"—";
 card(4,"COMPRA",fmt(a),t);card(5,"VENTA",fmt(b),t);
 x.save();x.globalAlpha=Math.max(0,Math.min(1,(t-6)/.8));centered("Cotización frente al boliviano",960,"30px Arial","#fff");flagBO(610,925);x.restore();
 x.save();x.globalAlpha=Math.max(0,Math.min(1,(t-7)/.8));centered("DÓLAR EN VIVO",1080,"bold 30px Arial","#38bdf8");centered("SE REALIZAN TRANSFERENCIAS",1150,"bold 28px Arial","#fff");x.restore();
}
function preview(){draw(10)}
buy.addEventListener("input",preview);sell.addEventListener("input",preview);
bg.addEventListener("change",()=>{const f=bg.files&&bg.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{image=im;URL.revokeObjectURL(u);preview()};im.onerror=()=>{status.textContent="No se pudo abrir esa imagen.";URL.revokeObjectURL(u)};im.src=u});
btn.addEventListener("click",()=>{const a=Number(buy.value),b=Number(sell.value);if(!(a>0&&b>0)){status.textContent="Ingresa compra y venta válidas.";return}if(b<a){status.textContent="La venta no debería ser menor que la compra.";return}if(!window.MediaRecorder||!c.captureStream){status.textContent="Tu navegador no permite grabar. Prueba Chrome actualizado.";return}
 btn.disabled=true;link.hidden=true;vid.hidden=true;status.textContent="Grabando 10 segundos. Mantén esta página abierta.";const stream=c.captureStream(30),track=stream.getVideoTracks()[0],mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));let rec;
 try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined)}catch(e){stream.getTracks().forEach(t=>t.stop());status.textContent="No se pudo iniciar la grabación.";btn.disabled=false;return}
 let chunks=[],start=0;recording=true;rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};rec.onerror=()=>{recording=false;if(rafId)cancelAnimationFrame(rafId);stream.getTracks().forEach(t=>t.stop());status.textContent="Error al grabar. Intenta nuevamente.";btn.disabled=false};
 rec.onstop=()=>{recording=false;if(rafId)cancelAnimationFrame(rafId);stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:rec.mimeType||"video/webm"});if(blob.size<50000){status.textContent="El archivo quedó demasiado pequeño. Repite con Chrome en primer plano.";btn.disabled=false;return}if(oldURL)URL.revokeObjectURL(oldURL);oldURL=URL.createObjectURL(blob);vid.src=oldURL;vid.hidden=false;link.href=oldURL;link.hidden=false;status.textContent="Video listo. Reprodúcelo antes de descargar.";btn.disabled=false};
 rec.start(500);const tick=now=>{if(!recording)return;if(!start)start=now;const t=(now-start)/1000;draw(t);if(track&&track.requestFrame)track.requestFrame();if(t>=10){if(rec.state==="recording")rec.stop();return}rafId=requestAnimationFrame(tick)};rafId=requestAnimationFrame(tick)
});
preview();
