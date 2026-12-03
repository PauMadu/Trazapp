import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = sys.argv[1]
F = '/usr/share/fonts/opentype/inter/'
def font(w, s): return ImageFont.truetype(F + w + '.otf', s)
INK, ORANGE, ORANGE_D, MIST, WA, GREY = (11,11,16), (234,88,12), (194,65,12), (245,245,247), (21,128,61), (92,96,110)
W, H = 1280, 720

def logo(d, x, y, size=34, light=False):
    f = font('InterDisplay-Bold', size)
    d.text((x, y), 'Trazapp', font=f, fill=(255,255,255) if light else INK)
    w = d.textlength('Trazapp', font=f)
    d.text((x + w, y), '.', font=f, fill=ORANGE)

def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

# --- Portada ---
im = Image.new('RGB', (W, H), INK); d = ImageDraw.Draw(im)
logo(d, 96, 92, 40, light=True)
f = font('InterDisplay-Bold', 66)
for i, l in enumerate(['Una app de gestión', 'por dentro, en 60 segundos']):
    d.text((96, 260 + i * 80), l, font=f, fill=(255,255,255))
d.text((96, 450), 'Vista del trabajador  ·  Panel del gerente', font=font('Inter-Medium', 28), fill=(170,172,184))
d.rounded_rectangle((96, 560, 96 + 74, 566), 3, fill=ORANGE)
im.save(f'{D}/title.png')

# --- Fondo del segmento móvil + marco del teléfono ---
SX, SY, SW, SH, B = 812, 60, 277, 600, 12   # pantalla escalada y grosor del marco
im = Image.new('RGB', (W, H), MIST); d = ImageDraw.Draw(im)
blob = Image.new('L', (W, H), 0); ImageDraw.Draw(blob).ellipse((690, 70, 1210, 690), fill=255)
im.paste(Image.new('RGB', (W, H), (255,232,214)), (0, 0), blob.filter(ImageFilter.GaussianBlur(40)))
d = ImageDraw.Draw(im)
logo(d, 96, 64, 30)
d.text((96, 190), 'Vista del trabajador', font=font('Inter-SemiBold', 24), fill=ORANGE_D)
im.save(f'{D}/phone_bg.png')

frame = Image.new('RGBA', (W, H), (0,0,0,0)); fd = ImageDraw.Draw(frame)
fd.rounded_rectangle((SX - B, SY - B, SX + SW + B, SY + SH + B), 40, fill=INK + (255,))
hole = Image.new('L', (W, H), 0); ImageDraw.Draw(hole).rounded_rectangle((SX, SY, SX + SW, SY + SH), 28, fill=255)
frame.putalpha(Image.composite(Image.new('L', (W, H), 0), frame.getchannel('A'), hole))
frame.save(f'{D}/phone_frame.png')

PHONE = [
    ('Ficha desde el móvil', 'Entrada, pausas y salida con un toque. La hora la pone el servidor.'),
    ('Abre su parte de trabajo', 'Cambia el estado y escribe lo que ha hecho, sin papeles.'),
    ('Apunta el material usado', 'Y el stock del almacén se descuenta solo.'),
    ('Consulta el almacén', 'Con aviso cuando algo baja del mínimo.'),
]
for i, (t, s) in enumerate(PHONE, 1):
    im = Image.new('RGBA', (W, H), (0,0,0,0)); d = ImageDraw.Draw(im)
    d.ellipse((96, 250, 96 + 64, 250 + 64), fill=INK + (255,))
    fn = font('InterDisplay-Bold', 32); n = str(i)
    d.text((96 + 32 - d.textlength(n, font=fn) / 2, 262), n, font=fn, fill=(255,255,255))
    y = 350
    for l in wrap(d, t, font('InterDisplay-Bold', 54), 600):
        d.text((96, y), l, font=font('InterDisplay-Bold', 54), fill=INK + (255,)); y += 64
    y += 18
    for l in wrap(d, s, font('Inter-Regular', 28), 560):
        d.text((96, y), l, font=font('Inter-Regular', 28), fill=GREY + (255,)); y += 40
    im.save(f'{D}/cap_p{i}.png')

# --- Rótulos inferiores del panel ---
DESK = [
    'Ve quién está trabajando ahora mismo',
    'Registro horario listo para la Inspección de Trabajo',
    'Partes con fotos, notas y material de cada trabajo',
    'Lista de reposición por proveedor, en un clic',
]
for i, t in enumerate(DESK, 5):
    im = Image.new('RGBA', (W, H), (0,0,0,0)); d = ImageDraw.Draw(im)
    ft, fl = font('InterDisplay-Bold', 30), font('Inter-SemiBold', 19)
    w = max(d.textlength(t, font=ft), d.textlength('Panel del gerente', font=fl)) + 56
    x0, y1 = 32, H - 28; y0 = y1 - 100
    d.rounded_rectangle((x0, y0, x0 + w, y1), 18, fill=INK + (238,))
    d.text((x0 + 28, y0 + 18), 'Panel del gerente', font=fl, fill=(251,146,60,255))
    d.text((x0 + 28, y0 + 46), t, font=ft, fill=(255,255,255,255))
    im.save(f'{D}/cap_d{i}.png')

# --- Cierre ---
im = Image.new('RGB', (W, H), (255,255,255)); d = ImageDraw.Draw(im)
logo(d, 96, 80, 36)
f = font('InterDisplay-Bold', 62)
for i, l in enumerate(['Con tu logo, tus colores', 'y tu forma de trabajar.']):
    d.text((96, 210 + i * 76), l, font=f, fill=INK)
d.text((96, 400), 'Desde 490 € de puesta en marcha + 59 €/mes', font=font('InterDisplay-Bold', 34), fill=ORANGE_D)
d.text((96, 452), 'Nube, copias de seguridad y soporte incluidos.', font=font('Inter-Regular', 26), fill=GREY)
d.rounded_rectangle((96, 540, 96 + 470, 540 + 76), 38, fill=WA)
d.text((96 + 235 - d.textlength('Pruébala y háblanos por WhatsApp', font=font('Inter-SemiBold', 24)) / 2, 563),
       'Pruébala y háblanos por WhatsApp', font=font('Inter-SemiBold', 24), fill=(255,255,255))
im.save(f'{D}/end.png')
print('ok')
