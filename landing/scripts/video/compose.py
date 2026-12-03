# Monta public/demo-trazapp.mp4 a partir de las grabaciones (record.cjs) y los rótulos (cards.py).
# Uso: python3 compose.py <carpeta de trabajo>
import json, subprocess, sys, os
os.chdir(sys.argv[1])
m = json.load(open('marks.json'))
P, Dk = m['phone'], m['desk']
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-r', '30', '-an']
def run(args):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr)
def fades(d): return f"fade=t=in:st=0:d=0.35:color=white,fade=t=out:st={d-0.35:.2f}:d=0.35:color=white"

run(['-loop', '1', '-t', '3.5', '-i', 'title.png', '-vf', 'fps=30,format=yuv420p,fade=t=out:st=3.15:d=0.35:color=white'] + ENC + ['s1.mp4'])

a, b = P['c1'] - 0.55, P['end']; dur = b - a
cuts = [P['c1'], P['c2'], P['c3'], P['c4'], P['end']]
caps = ''.join(f"[v{i}][{3+i}:v]overlay=0:0:enable='between(t,{max(0,cuts[i]-a):.2f},{cuts[i+1]-a:.2f})'[v{i+1}];" for i in range(4))
fc = (f"[1:v]trim=start={a:.2f}:end={b:.2f},setpts=PTS-STARTPTS,crop=390:844:0:0,scale=277:600:flags=lanczos,fps=30[ph];"
      f"[0:v][ph]overlay=812:60[s];[s][2:v]overlay=0:0[v0];{caps}[v4]{fades(dur)},format=yuv420p[out]")
run(['-loop', '1', '-t', f'{dur:.2f}', '-i', 'phone_bg.png', '-i', 'phone.webm', '-loop', '1', '-i', 'phone_frame.png']
    + sum([['-loop', '1', '-i', f'cap_p{i}.png'] for i in range(1, 5)], [])
    + ['-filter_complex', fc, '-map', '[out]', '-t', f'{dur:.2f}'] + ENC + ['s2.mp4'])

a, b = Dk['c5'] - 0.25, min(Dk['end'], 23.0); dur = b - a
cuts = [Dk['c5'], Dk['c6'], Dk['c7'], Dk['c8'], b]
caps = ''.join(f"[v{i}][{1+i}:v]overlay=0:0:enable='between(t,{max(0,cuts[i]-a):.2f},{cuts[i+1]-a:.2f})'[v{i+1}];" for i in range(4))
fc = f"[0:v]trim=start={a:.2f}:end={b:.2f},setpts=PTS-STARTPTS,fps=30[v0];{caps}[v4]{fades(dur)},format=yuv420p[out]"
run(['-i', 'desk.webm'] + sum([['-loop', '1', '-i', f'cap_d{i}.png'] for i in range(5, 9)], [])
    + ['-filter_complex', fc, '-map', '[out]', '-t', f'{dur:.2f}'] + ENC + ['s3.mp4'])

run(['-loop', '1', '-t', '5', '-i', 'end.png', '-vf', 'fps=30,format=yuv420p,fade=t=in:st=0:d=0.35:color=white'] + ENC + ['s4.mp4'])
open('list.txt', 'w').write(''.join(f"file 's{i}.mp4'\n" for i in range(1, 5)))
run(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', '-movflags', '+faststart', 'demo-trazapp.mp4'])
print('demo-trazapp.mp4 listo')
