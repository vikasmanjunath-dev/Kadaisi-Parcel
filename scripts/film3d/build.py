# Turn depth + cut-outs into what the renderer needs under each frame:
#   row 1: cut-out matte | background with the cut-outs filled in
#   row 2: depth of the near surface | depth of the background | caption corner as filmed
import sys, subprocess, numpy as np, torch
import torch.nn.functional as F
from pathlib import Path
from PIL import Image, ImageDraw
from scipy import ndimage

work, top_video, out_video = sys.argv[1:4]
here = Path(__file__).parent
exec(open(here / 'tune.py').read())
exec(open(here / 'pushpull.py').read())
FPS, MW, MH, PW, PH = 24, 804, 336, 536, 224
CUTS = [0,2.5,3.75,6.25,6.875,9.375,10.625,12.5,14.375,17.5,18.75,21.25,23.125,25,28.125,31.25,33.125,34.375,36.625,36.875,38.125,39.375,40.625,42.5,45,46.875,49.375,51.25,56.25]
TITLE = round(56.25 * FPS)
raw = np.load(work + '/raw_depth.npy')                       # n, 268, 640
matte_all = np.load(work + '/matte.npy', mmap_mode='r')      # n, 336, 804
ids_all = np.load(work + '/ids.npy', mmap_mode='r')
n = len(raw)

def resize(x, h, w, mode='bilinear'):
    return F.interpolate(x, size=(h, w), mode=mode, align_corners=False, antialias=True)

def blur(x, sigma):
    r = int(3*sigma + 0.5)
    k = torch.exp(-torch.arange(-r, r+1, dtype=torch.float32)**2 / (2*sigma**2)); k /= k.sum()
    c = x.shape[1]
    x = F.conv2d(F.pad(x, (r,r,0,0), mode='replicate'), k.view(1,1,1,-1).expand(c,1,1,-1), groups=c)
    return F.conv2d(F.pad(x, (0,0,r,r), mode='replicate'), k.view(1,1,-1,1).expand(c,1,-1,1), groups=c)

def grow(mask, r):
    return ndimage.maximum_filter(mask, size=2*r+1)

def guided(guide, p, r=4, eps=1e-3):
    """Snap a rough mask to the edges of the picture (He et al., guided filter)."""
    box = lambda a: ndimage.uniform_filter(a, 2*r+1)
    mi, mp = box(guide), box(p)
    a = (box(guide*p) - mi*mp) / (box(guide*guide) - mi*mi + eps)
    b = mp - a*mi
    return np.clip(box(a)*guide + box(b), 0, 1)

def area_mask(points):
    img = Image.new('L', (MW, MH), 0)
    ImageDraw.Draw(img).polygon([(x*(MW-1), y*(MH-1)) for x, y in points], fill=1)
    return np.array(img, bool)

def pick(rule, rgb, depth):
    lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    if rule[0] == 'near': return depth > rule[1]
    if rule[0] == 'dark': return lum < 0.13
    if rule[0] == 'bright': return lum > 0.55
    if rule[0] == 'warm': return (r > 0.22) & (r > b*1.35) & (g > b*1.05)
    if rule[0] == 'gold': return (r > 0.62) & (g > 0.36) & (b < r*0.72)
    if rule[0] == 'lit': return lum > rule[1]
    if rule[0] == 'not_sky': return ~((lum > 0.72) & (g > 0.55))
    return np.ones(lum.shape, bool)

exec(open(here / 'fill.py').read())

reader = subprocess.Popen(['ffmpeg','-v','error','-i',top_video,'-vf',f'scale={MW}:{MH}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
def read(count):
    return np.frombuffer(reader.stdout.read(MW*MH*3*count), np.uint8).reshape(count, MH, MW, 3).astype(np.float32) / 255
corner = subprocess.Popen(['ffmpeg','-v','error','-i',work + '/corner.mp4','-vf',f'scale={PW}:112:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
writer = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{MW*2}x{MH+PH}','-r',str(FPS),'-i','-',
    '-c:v','libx264','-preset','medium','-crf','8','-pix_fmt','yuv420p', out_video], stdin=subprocess.PIPE)

def emit(matte, plate, near_d, far_d):
    row1 = np.concatenate([np.repeat(matte[..., None], 3, 2), plate], 1)
    small = lambda a: resize(torch.from_numpy(a)[None, None], PH, PW)[0, 0].numpy()
    low = np.zeros((PH, MW*2, 3), np.float32)
    low[:, :PW] = small(near_d)[..., None]
    low[:, PW:2*PW] = small(far_d)[..., None]
    c = np.frombuffer(corner.stdout.read(PW*112*3), np.uint8).reshape(112, PW, 3)
    low[:112, 2*PW:3*PW] = c.astype(np.float32) / 255
    frame = np.concatenate([row1, low], 0)
    writer.stdin.write((np.clip(frame, 0, 1)*255).round().astype(np.uint8).tobytes())

bounds = [round(c*FPS) for c in CUTS]
shares = []
for s, (a, b) in enumerate(zip(bounds[:-1], bounds[1:])):
    count = b - a
    spec = SHOTS.get(CUTS[s], {})
    colour = read(count)
    # depth: one scale per shot, lightly smoothed in time
    d = torch.from_numpy(raw[a:b].astype(np.float32))
    sample = d[:, ::3, ::3].reshape(-1)
    lo, hi = torch.quantile(sample[::max(1, sample.numel()//2_000_000)], torch.tensor([0.02, 0.98]))
    d = ((d - lo) / (hi - lo + 1e-6)).clamp(0, 1)
    fwd, bwd = d.clone(), d.clone()
    for i in range(1, count): fwd[i] = 0.75*d[i] + 0.25*fwd[i-1]
    for i in range(count-2, -1, -1): bwd[i] = 0.75*d[i] + 0.25*bwd[i+1]
    d = resize((fwd + bwd)[:, None] / 2, MH, MW)[:, 0].numpy()

    soft = matte_all[a:b].astype(np.float32) / 255
    if count >= 3:   # a cut-out that blinks for one frame is removed or restored
        stack = np.stack([np.concatenate([soft[:1], soft[:-1]]), soft, np.concatenate([soft[1:], soft[-1:]])])
        soft = np.median(stack, 0)

    mattes, nears, holes, backs, carried = [], [], [], [], []
    for i in range(count):
        m = soft[i].copy()
        # close pinholes (a beard, a lens) without closing real openings such as between legs
        filled = ndimage.binary_fill_holes(m > 0.5)
        extra = filled & ~(m > 0.5)
        lab, k = ndimage.label(extra)
        if k:
            sizes = ndimage.sum(extra, lab, range(1, k+1))
            small_holes = np.isin(lab, np.nonzero(sizes < 2600)[0] + 1)
            m[small_holes] = 1
        ids = ids_all[a+i]
        depth = d[i]
        near = depth.copy()
        # each automatic cut-out becomes a card at its own depth, with a little of its own relief
        for k in range(1, int(ids.max()) + 1):
            part = (ids == k) & (m > 0.5)
            if part.sum() < 60: continue
            level = float(np.median(depth[part]))
            ring = grow(part, 12) & ~grow(m > 0.3, 2)
            behind = float(np.median(depth[ring])) if ring.any() else 0.2
            level = min(0.86, max(level, min(behind, 0.55) + 0.24, 0.45))
            where = grow(part, 3)
            near[where] = level + 0.18 * (depth[where] - np.median(depth[part]))
        # hand corrections
        soft_area = np.zeros((MH, MW), np.float32)   # smoke and the like: moves with its figure, uncut
        carry_level = np.zeros((MH, MW), np.float32)
        for layer in spec.get('layers', []):
            zone = area_mask(layer['area'])
            if layer['kind'] == 'carry':
                beside = grow(zone, 20) & (m > 0.5)
                if beside.any():
                    feather = ndimage.uniform_filter(zone.astype(np.float32), 15)
                    soft_area = np.maximum(soft_area, feather)
                    carry_level[feather > 0] = float(np.median(near[beside]))
                continue
            if layer['kind'] == 'set':
                where = zone & (m > 0.3)
                near[grow(where, 3) & zone] = layer['depth']
                continue
            chosen = zone & pick(layer['rule'], colour[i], depth)
            if chosen.sum() < 30: continue
            if layer['rule'][0] != 'any':
                chosen = ndimage.binary_opening(ndimage.binary_closing(chosen, iterations=2))
                lum = colour[i] @ np.array([0.3, 0.59, 0.11], np.float32)
                snapped = guided(lum, chosen.astype(np.float32)) * grow(chosen, 3)
            else:
                snapped = chosen.astype(np.float32)
            m = np.maximum(m, snapped)
            near[grow(snapped > 0.5, 3)] = layer['depth']
        solid = m > 0.5
        hole = grow(m > 0.25, 5)

        # background depth: what is around the cut-outs, never as near as they are
        far = sideways(depth[..., None].astype(np.float32), ~hole)[..., 0]
        mode = spec.get('bg', ('keep', 0.45))
        if mode[0] == 'flat':
            ramp = np.clip((np.linspace(0, 1, MH) - 0.72) / 0.28, 0, 1)[:, None]
            far = np.full((MH, MW), mode[1], np.float32) + (mode[2] - mode[1]) * ramp.astype(np.float32)
        elif mode[0] == 'radial':
            yy, xx = np.mgrid[0:MH, 0:MW].astype(np.float32)
            r = np.sqrt(((xx/MW - 0.47)/0.4)**2 + ((yy/MH - 0.5)/0.6)**2)
            far = mode[1] + (mode[2] - mode[1]) * np.clip(r - 0.35, 0, 1)
        else:
            far = np.minimum(far, mode[1])
        mattes.append(m.astype(np.float32)); nears.append(near.astype(np.float32)); holes.append(hole); backs.append(far.astype(np.float32))
        carried.append((soft_area, carry_level))
        shares.append(float(solid.mean()))

    # where the camera of the original shot holds still, what a figure hides is often visible a moment later
    hole_stack = np.stack(holes)
    seen = (~hole_stack).sum(0)
    plate_t = (colour * ~hole_stack[..., None]).sum(0) / np.maximum(seen, 1)[..., None]
    square_t = ((colour**2) * ~hole_stack[..., None]).sum(0) / np.maximum(seen, 1)[..., None]
    steady = np.sqrt(np.maximum(square_t - plate_t**2, 0)).max(2) < 0.035
    drift = np.array([np.abs(colour[i] - plate_t).sum(2)[~hole_stack[i] & (seen > 0)].mean() if (~hole_stack[i]).any() else 1 for i in range(count)])

    far_all = np.stack(backs)
    far_all = blur(torch.from_numpy(far_all)[:, None], 3.0)[:, 0].numpy()
    for i in range(count):
        m, near, hole, far = mattes[i], nears[i], holes[i], far_all[i]
        known = ~hole
        plate = sideways(colour[i], known)
        if drift[i] < 0.09:   # trust the other frames only where they match this one all around
            usable = hole & (seen > 2) & steady
            plate[usable] = plate_t[usable]
        soft_plate = blur(torch.from_numpy(plate).permute(2,0,1)[None], 0.8)[0].permute(1,2,0).numpy()
        plate = np.where(hole[..., None], soft_plate, colour[i]).astype(np.float32)
        soft_area, carry_level = carried[i]
        plate = (plate*(1 - soft_area[..., None]) + colour[i]*soft_area[..., None]).astype(np.float32)
        # near surface: card depth on and around each cut-out, background depth elsewhere
        cover = grow(m > 0.3, 9)
        spread = push_pull(torch.from_numpy(near)[None, None], torch.from_numpy((m > 0.5).astype(np.float32))[None, None])[0, 0].numpy()
        surface = np.where(m > 0.5, near, np.where(cover, spread, far)).astype(np.float32)
        far = np.where(cover, np.minimum(far, np.maximum(surface - 0.16, 0)), far).astype(np.float32)
        far = (far*(1 - soft_area) + carry_level*soft_area).astype(np.float32)
        emit(m, plate, surface, far)
    print(f'shot {s:2d} {CUTS[s]:>6}s  cut-out {100*np.mean(shares[-count:]):4.1f}%  background seen elsewhere in shot: {"yes" if (drift < 0.09).any() else "no"}', flush=True)

# the end card is one flat plate
rest = n - TITLE
colour = read(rest)
for i in range(rest):
    emit(np.zeros((MH, MW), np.float32), colour[i], np.full((MH, MW), 0.5, np.float32), np.full((MH, MW), 0.5, np.float32))
writer.stdin.close(); writer.wait()
print('frames', n)
