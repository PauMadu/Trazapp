# Monta demo-trazapp.mp4 (Webs rápidas + Apps de gestión) con ffmpeg.
# Uso: python3 compose.py <carpeta de trabajo>   (tras record.cjs y cards.py)
import json, os, subprocess, sys
os.chdir(sys.argv[1])
M = json.load(open('marks.json'))
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-r', '30', '-an']
segments = []

def run(args):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr)

def out(name):
    segments.append(name); return name

def fades(d, fin=True, fout=True):
    f = []
    if fin: f.append('fade=t=in:st=0:d=0.3:color=white')
    if fout: f.append(f'fade=t=out:st={d - 0.3:.2f}:d=0.3:color=white')
    return ','.join(f) or 'null'

def still(png, dur, fin=True, fout=True):
    run(['-loop', '1', '-t', str(dur), '-i', png, '-vf', f'fps=30,format=yuv420p,{fades(dur, fin, fout)}'] + ENC + [out(f'seg{len(segments)}.mp4')])

def overlays(first_label, caps, base_index):
    """caps: [(png, desde, hasta)] relativos al tramo."""
    chain, cur = '', first_label
    for i, (_, a, b) in enumerate(caps):
        nxt = f'c{i}'
        chain += f"[{cur}][{base_index + i}:v]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[{nxt}];"
        cur = nxt
    return chain, cur

def desk(video, a, b, caps, speed=1.0):
    dur = (b - a) / speed
    chain, last = overlays('v0', [(p, (x - a) / speed, (y - a) / speed) for p, x, y in caps], 1)
    fc = f"[0:v]trim=start={a:.2f}:end={b:.2f},setpts=(PTS-STARTPTS)/{speed},fps=30[v0];{chain}[{last}]{fades(dur)},format=yuv420p[out]"
    run(['-i', video] + sum([['-loop', '1', '-i', p] for p, _, _ in caps], []) + ['-filter_complex', fc, '-map', '[out]', '-t', f'{dur:.2f}'] + ENC + [out(f'seg{len(segments)}.mp4')])

def phone(video, bg, a, b, caps, speed=1.0):
    dur = (b - a) / speed
    chain, last = overlays('v0', [(p, max(0, (x - a) / speed), (y - a) / speed) for p, x, y in caps], 3)
    fc = (f"[1:v]trim=start={a:.2f}:end={b:.2f},setpts=(PTS-STARTPTS)/{speed},scale=277:600:flags=lanczos,fps=30[ph];"
          f"[0:v][ph]overlay=812:60[s];[s][2:v]overlay=0:0[v0];{chain}[{last}]{fades(dur)},format=yuv420p[out]")
    run(['-loop', '1', '-t', f'{dur:.2f}', '-i', bg, '-i', video, '-loop', '1', '-i', 'phone_frame.png']
        + sum([['-loop', '1', '-i', p] for p, _, _ in caps], []) + ['-filter_complex', fc, '-map', '[out]', '-t', f'{dur:.2f}'] + ENC + [out(f'seg{len(segments)}.mp4')])

still('title.png', 3.2, fin=False)

# 1 · Webs rápidas
still('div_web.png', 1.8)
w = M['webDesk']; desk('webDesk.webm', w['a'] - 0.3, w['end'], [('cap_web1.png', w['a'], w['b']), ('cap_web2.png', w['b'], w['end'])])
still('wa_scene.png', 4.0)
p = M['webPhone']; phone('webPhone.webm', 'bg_web.png', p['a'] - 0.2, p['end'], [('cap_webphone.png', p['a'], p['end'])], speed=2.6)

# 2 · Apps de gestión
still('div_app.png', 1.8)
p = M['appPhone']; phone('appPhone.webm', 'bg_app.png', p['c1'] - 0.3, p['end'],
                         [('cap_app1.png', p['c1'], p['c2']), ('cap_app2.png', p['c2'], p['c3']), ('cap_app3.png', p['c3'], p['end'])])
d = M['appDesk']; desk('appDesk.webm', d['c1'] - 0.25, min(d['end'], 12.5),
                       [('cap_desk1.png', d['c1'], d['c2']), ('cap_desk2.png', d['c2'], d['c3']), ('cap_desk3.png', d['c3'], 12.5)])

still('end.png', 5.0, fout=False)

open('list.txt', 'w').write(''.join(f"file '{s}'\n" for s in segments))
run(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '-movflags', '+faststart', 'demo-trazapp.mp4'])
print('demo-trazapp.mp4 listo')
