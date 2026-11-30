# Pass 1: raw depth and small colour frames. Pass 2 (build.py) turns them into the layers.
import sys, subprocess, numpy as np, torch
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
model_dir, video, out = sys.argv[1:4]
W, H, DW, DH = 1920, 804, 640, 268
proc = AutoImageProcessor.from_pretrained(model_dir, local_files_only=True)
model = AutoModelForDepthEstimation.from_pretrained(model_dir, local_files_only=True).to('mps').eval()
reader = subprocess.Popen(['ffmpeg','-v','error','-i',video,'-vf','crop=1920:804:0:138','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
depths, colors, batch = [], [], []
def run(frames):
    with torch.no_grad():
        d = model(**proc(images=frames, return_tensors='pt').to('mps')).predicted_depth
        d = torch.nn.functional.interpolate(d[:,None], size=(DH,DW), mode='bilinear', align_corners=False)[:,0]
    depths.extend(d.float().cpu().numpy().astype(np.float16))
while True:
    raw = reader.stdout.read(W*H*3)
    if len(raw) < W*H*3: break
    f = np.frombuffer(raw, np.uint8).reshape(H,W,3)
    colors.append(f.reshape(DH,3,DW,3,3).mean(axis=(1,3)).round().astype(np.uint8))
    batch.append(f.copy())
    if len(batch) == 8: run(batch); batch = []
if batch: run(batch)
np.save(out + '/raw_depth.npy', np.stack(depths)); np.save(out + '/colors.npy', np.stack(colors))
print('frames', len(depths))
