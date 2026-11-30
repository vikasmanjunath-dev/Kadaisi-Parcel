# Lift the on-screen captions off the picture: write the picture without them, and the caption corner as filmed.
import sys, subprocess, numpy as np, torch
import torch.nn.functional as F
from pathlib import Path
video, work = sys.argv[1:3]
FPS, W, H = 24, 1920, 804
CAPTIONS = [(0, 2.5), (17.5, 18.75), (42.5, 45)]
CW, CH = 768, 134                      # corner: left 40%, bottom sixth
exec(open(Path(__file__).with_name('fill.py')).read())
reader = subprocess.Popen(['ffmpeg','-v','error','-i',video,'-vf','crop=1920:804:0:138','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
def writer(name, size):
    return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',size,'-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p', f'{work}/{name}'], stdin=subprocess.PIPE)
top, corner = writer('top.mp4', f'{W}x{H}'), writer('corner.mp4', f'{CW}x{CH}')
small, n = [], 0
y0, y1, x0, x1 = int(H*0.885), int(H*0.975), int(W*0.015), int(W*0.36)
while True:
    raw = reader.stdout.read(W*H*3)
    if len(raw) < W*H*3: break
    f = np.frombuffer(raw, np.uint8).reshape(H,W,3).copy()
    corner.stdin.write(f[H-CH:, :CW].tobytes())
    if any(round(a*FPS) <= n < round(b*FPS) for a, b in CAPTIONS):
        region = torch.from_numpy(f[y0:y1, x0:x1].copy()).permute(2,0,1)[None].float() / 255
        white = region.amin(1, keepdim=True)
        opened = F.max_pool2d(-F.max_pool2d(-white, 13, 1, 6), 13, 1, 6)
        text = ((white - opened) > 0.07).float()                # thin pale strokes: the lettering
        text = F.max_pool2d(text, 9, 1, 4)                      # and their soft edges
        # rebuilt from the lines running into it, so bars and edges under the words carry on
        filled = sideways(region[0].permute(1,2,0).numpy(), text[0,0].numpy() < 0.5)
        f[y0:y1, x0:x1] = (np.clip(filled, 0, 1)*255).round().astype(np.uint8)
    top.stdin.write(f.tobytes())
    small.append(f.reshape(268,3,640,3,3).mean(axis=(1,3)).round().astype(np.uint8))
    n += 1
for w in (top, corner): w.stdin.close(); w.wait()
np.save(work + '/colors.npy', np.stack(small))
print('frames', n)
