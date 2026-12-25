# Builds the X launch video frames: village shots, phone editor clip, typed captions, end card. Then encode with ffmpeg.
import json, os, shutil, glob
from PIL import Image, ImageFilter, ImageEnhance
FPS, W, H = 24, 1920, 1080
V, C, OUT = 'shots/launch/village', 'shots/launch/caps', 'shots/launch/frames'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)

def seq(name): return sorted(glob.glob(f'{V}/{name}/*.jpg'))
def load(f): return Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS)

# phone clip: editor screen recording inside a bezel over the blurred village
et = json.load(open('shots/promo/edit-times.json'))
shots = [(f, (t - et['t0']) / 1000 / et['S']) for f, t in et['shots']]
WIN = [(3.52, 5.6), (7.61, 9.9), (24.35, 26.0)]
bg = ImageEnhance.Brightness(load(seq('market')[40]).filter(ImageFilter.GaussianBlur(22))).enhance(0.55)
bezel, mask = Image.open(f'{C}/bezel.png').convert('RGBA'), Image.open(f'{C}/mask.png').convert('RGBA').split()[3]
PX, PY = (W - 440) // 2, 212
def phone_frame(tau):
    for a, z in WIN:
        if tau <= z - a: target = a + tau; break
        tau -= z - a
    else: target = WIN[-1][1]
    f = max((s for s in shots if s[1] <= target), key=lambda s: s[1])[0]
    scr = Image.open(f).convert('RGB').resize((400, 820), Image.LANCZOS)
    im = bg.copy(); im.paste(scr, (PX + 20, PY + 20), mask); im.paste(bezel, (PX, PY), bezel); return im

end_bg = ImageEnhance.Brightness(load(seq('finale')[-1]).filter(ImageFilter.GaussianBlur(26))).enhance(0.5)
end_txt = Image.open(f'{C}/end.png').convert('RGBA')

CLIPS = [('arrive', 4.0), ('tree', 3.5), ('market', 3.5), ('phone', 6.0), ('sled', 3.5), ('finale', 6.0), ('end', 4.5)]
caps = json.load(open(f'{C}/caps.json'))
capimg = {}
def caption(t):
    for c in caps['caps']:
        if c['s'] <= t < c['e']:
            typed = int((t - c['s']) * 24) + 1           # ~24 characters a second
            done = [s for s in c['states'] if s[1] == 1 and s[0] <= typed]
            if typed >= len(c['text']):
                blink = int((t - c['s']) * 2) % 2
                f = [s for s in c['states'] if s[0] == len(c['text']) and s[1] == (0 if blink else 1)][0][2]
            else: f = done[-1][2] if done else None
            if f:
                if f not in capimg: capimg[f] = Image.open(f).convert('RGBA')
                return capimg[f]
    return None

def clip_frame(name, i, n):
    if name == 'phone': return phone_frame(i / FPS)
    if name == 'end':
        im = end_bg.copy().convert('RGBA'); a = min(1, i / 12)
        txt = end_txt.copy(); txt.putalpha(txt.split()[3].point(lambda v: int(v * a)))
        im.alpha_composite(txt); return im.convert('RGB')
    fs = seq(name); return load(fs[min(i, len(fs) - 1)])

k, t0, prev_last, XF = 0, 0.0, None, 5
for name, dur in CLIPS:
    n = round(dur * FPS)
    for i in range(n):
        im = clip_frame(name, i, n)
        if prev_last is not None and i < XF: im = Image.blend(prev_last, im, (i + 1) / (XF + 1))
        t = t0 + i / FPS
        cap = caption(t)
        if cap: im = im.convert('RGBA'); im.alpha_composite(cap, (0, caps['top'])); im = im.convert('RGB')
        im.save(f'{OUT}/f{k:05d}.jpg', quality=94); k += 1
        if i == n - 1: prev_last = clip_frame(name, i, n).convert('RGB')
    t0 += dur
print('frames', k, 'seconds', k / FPS)
