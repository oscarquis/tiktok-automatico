import os
import requests
import base64
import wave
import subprocess

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("ERROR: No está cargada la clave GEMINI_API_KEY")
    raise SystemExit(1)

url = (
    "https://generativelanguage.googleapis.com/v1beta/"
    "models/gemini-2.5-flash-preview-tts:generateContent"
)

texto = """
¡Qué tal, cambas! Ya tenemos la cotización actualizada
del peso argentino frente al boliviano.
Consultá nuestros precios de compra y venta.
También se realizan transferencias.
¡Estamos atentos para mantenerte informado!
"""

instruccion = """
Habla en español latinoamericano con voz masculina joven,
de aproximadamente 25 años. Busca una entonación natural
de Santa Cruz de la Sierra, Bolivia, con estilo camba,
amigable, alegre y comercial. Habla con energía moderada,
sin exagerar el acento y sin sonar como un locutor artificial.
Pronuncia el siguiente texto:
"""

datos = {
    "contents": [{
        "parts": [{
            "text": instruccion + texto
        }]
    }],
    "generationConfig": {
        "responseModalities": ["AUDIO"],
        "speechConfig": {
            "voiceConfig": {
                "prebuiltVoiceConfig": {
                    "voiceName": "Puck"
                }
            }
        }
    }
}

print("Generando voz con Gemini...")

respuesta = requests.post(
    url,
    headers={
        "x-goog-api-key": api_key,
        "Content-Type": "application/json"
    },
    json=datos,
    timeout=180
)

if not respuesta.ok:
    print("Error de Gemini:", respuesta.status_code)
    print(respuesta.text[:3000])
    raise SystemExit(1)

resultado = respuesta.json()

try:
    audio = resultado["candidates"][0]["content"]["parts"]
    audio = next(p["inlineData"]["data"] for p in audio if "inlineData" in p)
except (KeyError, IndexError, StopIteration):
    print("No se encontró audio en la respuesta:")
    print(resultado)
    raise SystemExit(1)

pcm = base64.b64decode(audio)

with wave.open("prueba_camba.wav", "wb") as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(24000)
    wav.writeframes(pcm)

print("Audio guardado: prueba_camba.wav")
print("Reproduciendo...")

try:
    subprocess.run([
        "ffplay", "-nodisp", "-autoexit", "-loglevel", "error",
        "prueba_camba.wav"
    ], check=True)
except FileNotFoundError:
    print("No se encontró ffplay. El audio quedó guardado.")
    subprocess.run(["termux-media-player", "play", "prueba_camba.wav"])
