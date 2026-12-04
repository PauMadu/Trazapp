# Portada, separadores, rótulos, marco de móvil, pantalla de WhatsApp y cierre (Pillow + Plus Jakarta Sans / DM Sans de ./fonts).
# Uso: python3 cards.py <carpeta de trabajo>   (lee marks.json para el mensaje real de WhatsApp)
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = sys.argv[1]
# Tipografías del sistema de diseño (DESIGN_SYSTEM.md): Plus Jakarta Sans (titulares) + DM Sans (texto).
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
FACES = {
    'InterDisplay-Bold': 'plus-jakarta-sans-800', 'InterDisplay-SemiBold': 'plus-jakarta-sans-700',
    'InterDisplay-Medium': 'plus-jakarta-sans-600', 'Inter-Regular': 'dm-sans-400',
    'Inter-Medium': 'dm-sans-500', 'Inter-SemiBold': 'dm-sans-600',
}
def font(w, s): return ImageFont.truetype(os.path.join(FONTS, FACES[w] + '.ttf'), s)
# Paleta 60-30-10: canvas cálido, tinta, verde primario, ámbar de acento (texto ámbar en su versión oscura).
INK, ORANGE, ORANGE_D, MIST, WA, GREY, WHITE = (24,24,27), (217,119,6), (180,83,9), (249,248,246), (21,128,61), (82,82,91), (255,255,255)
LINE = (228,228,231)
W, H = 1280, 720
SX, SY, SW, SH, B = 812, 60, 277, 600, 12   # pantalla del móvil (escalada) y grosor del marco

def logo(d, x, y, size=34, light=False):
    f = font('InterDisplay-Bold', size)
    d.text((x, y), 'Trazapp', font=f, fill=WHITE if light else INK)
    d.text((x + d.textlength('Trazapp', font=f), y), '.', font=f, fill=ORANGE)

def wrap(d, text, f, maxw):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]

def phone_bg(label):
    im = Image.new('RGB', (W, H), MIST)
    blob = Image.new('L', (W, H), 0); ImageDraw.Draw(blob).ellipse((690, 70, 1210, 690), fill=255)
    im.paste(Image.new('RGB', (W, H), (255,243,214)), (0, 0), blob.filter(ImageFilter.GaussianBlur(40)))
    d = ImageDraw.Draw(im); logo(d, 96, 64, 30)
    d.text((96, 190), label, font=font('Inter-SemiBold', 24), fill=ORANGE_D)
    return im

def side_caption(d, title, sub, num=None, rgba=True):
    c = (lambda col: col + (255,)) if rgba else (lambda col: col)
    if num:
        d.ellipse((96, 250, 160, 314), fill=c(INK)); fn = font('InterDisplay-Bold', 32)
        d.text((128 - d.textlength(str(num), font=fn) / 2, 262), str(num), font=fn, fill=c(WHITE))
    y = 350 if num else 270
    for l in wrap(d, title, font('InterDisplay-Bold', 54), 600):
        d.text((96, y), l, font=font('InterDisplay-Bold', 54), fill=c(INK)); y += 64
    y += 18
    for l in wrap(d, sub, font('Inter-Regular', 28), 560):
        d.text((96, y), l, font=font('Inter-Regular', 28), fill=c(GREY)); y += 40

# --- Portada y separadores ---
im = Image.new('RGB', (W, H), MIST); d = ImageDraw.Draw(im)
for gx in range(0, W, 22):
    for gy in range(0, H, 22): d.point((gx, gy), fill=(240,239,237))   # rejilla de puntos sutil
logo(d, 96, 92, 40)
for i, l in enumerate(['Webs rápidas y apps de gestión,', 'por dentro, en 60 segundos']):
    d.text((96, 250 + i * 80), l, font=font('InterDisplay-Bold', 64), fill=INK)
d.text((96, 440), 'Dos formas de digitalizar tu negocio, con tu logo y tus colores', font=font('Inter-Medium', 27), fill=GREY)
d.rounded_rectangle((96, 540, 170, 546), 3, fill=ORANGE); im.save(f'{D}/title.png')

for name, n, title, price in [('div_web', '1', 'Webs rápidas', 'Desde 250 € · pago único'),
                              ('div_app', '2', 'Apps de gestión', 'Desde 490 € + 59 €/mes')]:
    im = Image.new('RGB', (W, H), WHITE); d = ImageDraw.Draw(im); logo(d, 96, 64, 30)
    d.text((96, 250), n, font=font('InterDisplay-Bold', 40), fill=ORANGE)
    d.text((96, 300), title, font=font('InterDisplay-Bold', 92), fill=INK)
    d.text((96, 420), price, font=font('InterDisplay-Medium', 36), fill=ORANGE_D)
    im.save(f'{D}/{name}.png')

# --- Fondos y marco del móvil ---
phone_bg('Web rápida · en el móvil').save(f'{D}/bg_web.png')
phone_bg('App de gestión · vista del trabajador').save(f'{D}/bg_app.png')
frame = Image.new('RGBA', (W, H), (0,0,0,0)); fd = ImageDraw.Draw(frame)
fd.rounded_rectangle((SX - B, SY - B, SX + SW + B, SY + SH + B), 40, fill=INK + (255,))
hole = Image.new('L', (W, H), 0); ImageDraw.Draw(hole).rounded_rectangle((SX, SY, SX + SW, SY + SH), 28, fill=255)
frame.putalpha(Image.composite(Image.new('L', (W, H), 0), frame.getchannel('A'), hole)); frame.save(f'{D}/phone_frame.png')

# --- Rótulos laterales (escenas de móvil) ---
SIDE = {
    'cap_webphone': (None, 'Y perfecta en el móvil', 'Servicios con precio, reseñas, mapa y horario «abierto ahora».'),
    'cap_app1': (1, 'Ficha desde el móvil', 'Entrada, pausas y salida con un toque. La hora la pone el servidor.'),
    'cap_app2': (2, 'Apunta el material en su parte', 'Y el stock del almacén se descuenta solo.'),
    'cap_app3': (3, 'Consulta el almacén', 'Con aviso cuando algo baja del mínimo.'),
}
for name, (num, t, s) in SIDE.items():
    im = Image.new('RGBA', (W, H), (0,0,0,0)); side_caption(ImageDraw.Draw(im), t, s, num); im.save(f'{D}/{name}.png')

# --- Rótulos inferiores (escenas de escritorio) ---
LOWER = {
    'cap_web1': ('Web rápida', 'Moderna, rápida y con la marca del negocio'),
    'cap_web2': ('Web rápida', 'Minifuncionalidad incluida: presupuesto al instante'),
    'cap_desk1': ('App de gestión · gerente', 'Ve quién está trabajando ahora mismo'),
    'cap_desk2': ('App de gestión · gerente', 'Registro horario listo para la Inspección de Trabajo'),
    'cap_desk3': ('App de gestión · gerente', 'Lista de reposición por proveedor, en un clic'),
}
for name, (label, t) in LOWER.items():
    im = Image.new('RGBA', (W, H), (0,0,0,0)); d = ImageDraw.Draw(im)
    ft, fl = font('InterDisplay-Bold', 30), font('Inter-SemiBold', 19)
    w = max(d.textlength(t, font=ft), d.textlength(label, font=fl)) + 56
    x0, y1 = 32, H - 28; y0 = y1 - 100
    d.rounded_rectangle((x0, y0, x0 + w, y1), 12, fill=INK + (240,))
    d.text((x0 + 28, y0 + 18), label, font=fl, fill=(251,191,36,255))
    d.text((x0 + 28, y0 + 46), t, font=ft, fill=(255,255,255,255))
    im.save(f'{D}/{name}.png')

# --- Pantalla: el mensaje que recibe el negocio (texto real generado por la calculadora) ---
message = json.load(open(f'{D}/marks.json'))['webDesk']['message']
im = phone_bg('Web rápida · lo que recibe el negocio'); d = ImageDraw.Draw(im)
side_caption(d, 'El cliente te escribe por WhatsApp', 'Con el servicio, el día y el precio ya detallados. Sin llamadas perdidas.', rgba=False)
d.rounded_rectangle((SX - B, SY - B, SX + SW + B, SY + SH + B), 40, fill=INK)
screen = Image.new('RGB', (SW, SH), (239,234,226)); sd = ImageDraw.Draw(screen)
sd.rectangle((0, 0, SW, 64), fill=(17,94,80))
sd.ellipse((14, 16, 46, 48), fill=(255,194,14)); sd.text((56, 14), 'Cliente nuevo', font=font('Inter-SemiBold', 15), fill=WHITE)
sd.text((56, 34), 'en línea', font=font('Inter-Regular', 12), fill=(200,230,222))
fm = font('Inter-Regular', 13); lines = []
for para in message.split('\n'):
    lines += wrap(sd, para, fm, SW - 56) if para else ['']
bh = len(lines) * 18 + 38; bx0, by0 = 12, SH - 40 - bh  # mensaje recibido: burbuja blanca a la izquierda
sd.rounded_rectangle((bx0, by0, SW - 20, by0 + bh), 12, fill=(255,255,255))
for i, l in enumerate(lines): sd.text((bx0 + 12, by0 + 12 + i * 18), l, font=fm, fill=(17,24,39))
sd.text((SW - 60, by0 + bh - 22), '10:43', font=font('Inter-Regular', 11), fill=(100,116,139))
sd.text((bx0 + 2, by0 - 26), 'Mensaje escrito por la web del taller', font=font('Inter-Medium', 12), fill=(100,116,139))
mask = Image.new('L', (SW, SH), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, SW, SH), 28, fill=255)
im.paste(screen, (SX, SY), mask); im.save(f'{D}/wa_scene.png')

# --- Cierre con las dos tarifas ---
im = Image.new('RGB', (W, H), WHITE); d = ImageDraw.Draw(im); logo(d, 96, 64, 34)
d.text((96, 150), 'Con tu logo, tus colores y tu forma de trabajar.', font=font('InterDisplay-Bold', 44), fill=INK)
for i, (t, p, n) in enumerate([('Web rápida', 'Desde 250 €', 'Pago único · alojamiento con HTTPS incluido'),
                              ('App de gestión', 'Desde 490 €', '+ 59 €/mes · nube, copias y soporte')]):
    x = 96 + i * 552
    d.rounded_rectangle((x, 250, x + 520, 470), 16, fill=MIST, outline=LINE, width=2)
    d.text((x + 32, 278), t, font=font('Inter-SemiBold', 26), fill=ORANGE_D)
    d.text((x + 32, 320), p, font=font('InterDisplay-Bold', 58), fill=INK)
    d.text((x + 32, 410), n, font=font('Inter-Regular', 22), fill=GREY)
d.rounded_rectangle((96, 540, 96 + 560, 616), 10, fill=WA)
t = 'Cuéntanos qué necesitas por WhatsApp'; ft = font('Inter-SemiBold', 25)
d.text((96 + 280 - d.textlength(t, font=ft) / 2, 563), t, font=ft, fill=WHITE)
im.save(f'{D}/end.png')
print('gráficos listos')
