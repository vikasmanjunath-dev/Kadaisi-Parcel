# Lift the on-screen captions off the picture: write the picture without them, and the caption corner as filmed.
import sys, subprocess, numpy as np, torch
import torch.nn.functional as F
from pathlib import Path
video, work = sys.argv[1:3]
FPS, W, H = 24, 1920, 804
CAPTIONS = [(0, 2.5, 630), (17.5, 18.75, 668), (42.5, 45, 600)]  # from, to, right edge of the lettering
CW, CH = 768, 134                      # corner: left 40%, bottom sixth
exec(open(Path(__file__).with_name('fill.py')).read())
y0, y1, x0 = 724, 774, 80              # the line the lettering sits on

def lettering(start, end, right):
    """Which pixels are caption: very pale thin strokes that stay put for most of the caption's time.
    Dimmer or moving detail of the picture (wheel hubs, rim light, a strip of sky) is left alone."""
    raw = subprocess.run(['ffmpeg','-v','error','-i',video,'-vf',f'trim=start_frame={start}:end_frame={end},setpts=PTS-STARTPTS,crop={right-x0}:{y1-y0}:{x0}:{138+y0}',
        '-f','rawvideo','-pix_fmt','rgb24','-'], capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, y1-y0, right-x0, 3)
    white = torch.from_numpy(frames.min(axis=3).astype(np.float32) / 255)[:, None]
    opened = F.max_pool2d(-F.max_pool2d(-white, 13, 1, 6), 13, 1, 6)
    hit = ((white > 0.62) & ((white - opened) > 0.07)).float().mean(0, keepdim=True) > 0.5
    return F.max_pool2d(hit.float(), 11, 1, 5)[0, 0].numpy() > 0.5      # and their soft edges and outline

windows = [(round(a*FPS), round(b*FPS), right) for a, b, right in CAPTIONS]
masks = [lettering(*w) for w in windows]

def lift(f, n):
    for (start, end, right), mask in zip(windows, masks):
        if start <= n < end:
            region = f[y0:y1, x0:right].astype(np.float32) / 255
            # rebuilt from the lines running into it, so bars and edges under the words carry on
            f[y0:y1, x0:right] = (np.clip(sideways(region, ~mask), 0, 1) * 255).round().astype(np.uint8)
    return f

if __name__ == '__main__':
    reader = subprocess.Popen(['ffmpeg','-v','error','-i',video,'-vf','crop=1920:804:0:138','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
    def writer(name, size):
        return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',size,'-r',str(FPS),'-i','-',
            '-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv420p', f'{work}/{name}'], stdin=subprocess.PIPE)
    top, corner = writer('top.mp4', f'{W}x{H}'), writer('corner.mp4', f'{CW}x{CH}')
    small, n = [], 0
    while True:
        raw = reader.stdout.read(W*H*3)
        if len(raw) < W*H*3: break
        f = np.frombuffer(raw, np.uint8).reshape(H,W,3).copy()
        corner.stdin.write(f[H-CH:, :CW].tobytes())
        f = lift(f, n)
        top.stdin.write(f.tobytes())
        small.append(f.reshape(268,3,640,3,3).mean(axis=(1,3)).round().astype(np.uint8))
        n += 1
    for w in (top, corner): w.stdin.close(); w.wait()
    np.save(work + '/colors.npy', np.stack(small))
    print('frames', n)
