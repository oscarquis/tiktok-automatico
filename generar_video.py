import sys
import json
import subprocess
from pathlib import Path
from datetime import datetime
from datetime import timezone, timedelta

CARPETA = Path("videos")
CARPETA.mkdir(exist_ok=True)
BANDERA_AR = "imagenes/argentina.png"
BANDERA_BO = "imagenes/bolivia.png"

BASE = Path(__file__).resolve().parent
CONFIG = BASE / "config.json"
fondo_seleccionado = None

if CONFIG.exists():
    try:
        config = json.loads(CONFIG.read_text(encoding="utf-8"))
        nombre_fondo = config.get("fondo", "")
        candidato = BASE / "imagenes" / "fondos" / nombre_fondo
        if nombre_fondo and candidato.is_file():
            fondo_seleccionado = candidato
    except (json.JSONDecodeError, OSError):
        fondo_seleccionado = None

if len(sys.argv) != 3:
    print("Uso: python generar_video.py COMPRA VENTA")
    sys.exit(1)

compra = float(sys.argv[1])
venta = float(sys.argv[2])

if compra <= 0 or venta <= 0 or venta < compra:
    print("Precios incorrectos")
    sys.exit(1)

ahora = datetime.now(timezone.utc) - timedelta(hours=4)

dias = ["lunes", "martes", "miércoles", "jueves",
        "viernes", "sábado", "domingo"]

meses = ["enero", "febrero", "marzo", "abril",
         "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]

fecha = (
    f"{dias[ahora.weekday()]} {ahora.day} "
    f"de {meses[ahora.month - 1]} de {ahora.year}"
)

fecha_pantalla = (
    f"{ahora.day:02d} DE {meses[ahora.month - 1].upper()} "
    f"DE {ahora.year}"
)

def formato(n):
    return f"{n:.4f}".rstrip("0").rstrip(".").replace(".", ",")

compra_txt = formato(compra)
venta_txt = formato(venta)

guion = (
    f"Hoy, {fecha}, presentamos la cotización del peso argentino "
    "frente al boliviano. "
    f"El precio de compra es de {compra_txt} bolivianos. "
    f"El precio de venta es de {venta_txt} bolivianos. "
    "Estos son los valores informados para hoy. "
"También se realizan transferencias."
    "Síguenos para conocer las próximas actualizaciones."
)

audio = CARPETA / "narracion.mp3"
salida = CARPETA / "video_cotizacion.mp4"
texto = CARPETA / "pantalla.txt"
audio_final = CARPETA / "narracion_final.mp3"

texto.write_text(
    f"COTIZACIÓN DEL DÍA\n"
    f"{fecha_pantalla}\n\n"
    f"PESO ARGENTINO\n\n"
    f"COMPRA: Bs {compra_txt}\n\n"
    f"VENTA: Bs {venta_txt}\n\n"
    f"FRENTE AL BOLIVIANO",
    encoding="utf-8"
)

print("Fecha:", fecha)
print("Generando voz...")

subprocess.run([
    sys.executable, "-m", "edge_tts",
    "--voice", "es-BO-MarceloNeural",
    "--text", guion,
    "--write-media", str(audio)
], check=True)

print("Mejorando el inicio del audio...")

subprocess.run([
    "ffmpeg", "-y",
    "-i", str(audio),
    "-af", "adelay=1200|1200,afade=t=in:st=0:d=0.8",
    "-c:a", "libmp3lame",
    "-b:a", "128k",
    str(audio_final)
], check=True)

duracion = float(subprocess.check_output([
    "ffprobe", "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    str(audio_final)
]).decode().strip())


print("Creando video...")
bandera_ar = "imagenes/argentina.png"
bandera_bo = "imagenes/bolivia.png"

filtro = (
    # Titulo: zoom desde el segundo 0
    f"drawtext=fontfile={BASE / 'Montserrat-ExtraBold.ttf'}:"
    "text='COTIZACION DEL DIA':"
    "fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize='56*(0.85+0.15*clip(t/0.5\\,0\\,1))':"
    "x=(w-text_w)/2:y=300:"
    "alpha='if(lt(t,1),t,1)',"

    # Fecha
    f"drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    f"text='{fecha_pantalla}':"
    "fontcolor=0x38bdf8:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize='42*(0.85+0.15*clip((t-1)/0.5\\,0\\,1))':"
    "x=(w-text_w)/2:y=395:"
    "alpha='if(lt(t,2),max(0,t-1),1)',"

    # Separador
    "drawbox=x=55:y=500:w=610:h=2:color=0x475569:t=fill:enable='gte(t,2)',"

    # Nombre de la moneda
    f"drawtext=fontfile={BASE / 'Montserrat-ExtraBold.ttf'}:"
    "text='PESO ARGENTINO':"
    "fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=56:"
    "x=(w-text_w)/2:y=555:"
    "alpha='if(lt(t,3),max(0,t-2),1)',"

    # Tarjeta COMPRA
"drawbox=x=202.5-(295*(0.85+0.15*clip((t-4)/0.5\\,0\\,1)))/2:"
"y=755-(210*(0.85+0.15*clip((t-4)/0.5\\,0\\,1)))/2:"
"w=295*(0.85+0.15*clip((t-4)/0.5\\,0\\,1)):"
"h=210*(0.85+0.15*clip((t-4)/0.5\\,0\\,1)):"
"color=0x1e293b:t=fill:enable='gte(t,4)',"
    "drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    "text='COMPRA':"
    "fontcolor=0x94a3b8:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=40:"
    "x=55+(295-text_w)/2:y=695:"
    "alpha='if(lt(t,5),max(0,t-4),1)',"
    f"drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    f"text='Bs {compra_txt}':"
    "fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=56:"
    "x=55+(295-text_w)/2:y=770:"
    "alpha='if(lt(t,5),max(0,t-4),1)',"

    # Tarjeta VENTA
 "drawbox=x=517.5-(295*(0.85+0.15*clip((t-5)/0.5\\,0\\,1)))/2:"
"y=755-(210*(0.85+0.15*clip((t-5)/0.5\\,0\\,1)))/2:"
"w=295*(0.85+0.15*clip((t-5)/0.5\\,0\\,1)):"
"h=210*(0.85+0.15*clip((t-5)/0.5\\,0\\,1)):"
"color=0x1e293b:t=fill:enable='gte(t,5)',"
    "drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    "text='VENTA':"
    "fontcolor=0x94a3b8:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=40:"
    "x=370+(295-text_w)/2:y=695:"
    "alpha='if(lt(t,6),max(0,t-5),1)',"
    f"drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    f"text='Bs {venta_txt}':"
    "fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=56:"
    "x=370+(295-text_w)/2:y=770:"
    "alpha='if(lt(t,6),max(0,t-5),1)',"

    # Texto inferior
    "drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    "text='Cotizacion frente al boliviano':"
    "fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=33:"
    "x=(w-text_w)/2:y=920:"
    "alpha='if(lt(t,7),max(0,t-6),1)',"

    # Marca
    "drawtext=fontfile=/system/fonts/Roboto-Black.ttf:"
    "text='DOLAR EN VIVO':"
    "fontcolor=0x38bdf8:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=30:"
    "x=(w-text_w)/2:y=1050,"
"drawtext=fontfile=/system/fonts/Roboto-Black.ttf:text='SE REALIZAN TRANSFERENCIAS':fontcolor=white:borderw=4:bordercolor=black:shadowcolor=black@0.9:shadowx=3:shadowy=3:fontsize=31:x=(w-text_w)/2:y=1120"
)
subprocess.run([
    "ffmpeg", "-y",

    # Fondo seleccionado o fondo azul predeterminado
    *(
        ["-loop", "1", "-framerate", "30", "-i", str(fondo_seleccionado)]
        if fondo_seleccionado else
        ["-f", "lavfi", "-i", "color=c=0x101827:s=720x1280:r=30"]
    ),

    # Audio
    "-i", str(audio_final),

    # Banderas
    "-i", BANDERA_AR,
    "-i", BANDERA_BO,

    # Diseño y superposición
    "-filter_complex",
    (
        "[2:v]scale=65:43[ar];"
        "[3:v]scale=65:43[bo];"
        + (
            "[0:v]scale=720:1280:force_original_aspect_ratio=increase,"
            "crop=720:1280,setsar=1,eq=brightness=-0.18:saturation=0.8[bg];[bg]"
            if fondo_seleccionado else "[0:v]"
        )
        + filtro
        + "[base];"
        + "[base][ar]overlay=15:555[v1];"
        + "[v1][bo]overlay=640:910,"
        + "fade=t=in:st=0:d=1[v]"
    ),

    "-map", "[v]",
    "-map", "1:a",
    "-t", str(duracion),
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "128k",
    "-shortest",
    str(salida)
], check=True)

print("VIDEO CREADO:", salida)
print("Duración:", round(duracion, 1), "segundos")
