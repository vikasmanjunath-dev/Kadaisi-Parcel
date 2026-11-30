# Cut-outs for every frame of the caption-free film: soft matte and instance ids at 804x336.
import sys, subprocess, threading, numpy as np
top, tool, out = sys.argv[1:4]
W, H, N, MW, MH = 1920, 804, 1440, 804, 336
src = subprocess.Popen(['ffmpeg','-v','error','-i',top,'-f','rawvideo','-pix_fmt','rgba','-'], stdout=subprocess.PIPE)
cut = subprocess.Popen([tool, str(W), str(H)], stdin=src.stdout, stdout=subprocess.PIPE)
src.stdout.close()
# area weights from 1920x804 to 804x336 via integral images
ys = (np.arange(MH+1) * H / MH).round().astype(int); xs = (np.arange(MW+1) * W / MW).round().astype(int)
area = (np.diff(ys)[:,None] * np.diff(xs)[None,:]).astype(np.float32)
matte = np.zeros((N, MH, MW), np.uint8); ids = np.zeros((N, MH, MW), np.uint8)
n = 0
while n < N:
    raw = cut.stdout.read(W*H)
    if len(raw) < W*H: break
    m = np.frombuffer(raw, np.uint8).reshape(H, W)
    s = np.zeros((H+1, W+1), np.int32); s[1:,1:] = (m > 0).astype(np.int32).cumsum(0).cumsum(1)
    box = s[ys[1:]][:, xs[1:]] - s[ys[:-1]][:, xs[1:]] - s[ys[1:]][:, xs[:-1]] + s[ys[:-1]][:, xs[:-1]]
    matte[n] = np.clip(box / area * 255, 0, 255).astype(np.uint8)
    ids[n] = m[np.minimum(ys[:-1] + 1, H-1)][:, np.minimum(xs[:-1] + 1, W-1)]
    n += 1
np.save(out + '/matte.npy', matte[:n]); np.save(out + '/ids.npy', ids[:n])
print('frames', n, '| frames with a cut-out', int((matte[:n].max((1,2)) > 127).sum()))
