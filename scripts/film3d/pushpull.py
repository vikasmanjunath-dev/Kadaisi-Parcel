# Fills unknown pixels from their surroundings. Needs torch.nn.functional as F.
def push_pull(x, w):
    """Fill where w == 0 from surrounding known pixels, coarse to fine."""
    if min(x.shape[-2:]) <= 2:
        return ((x*w).sum((2,3), keepdim=True) / w.sum((2,3), keepdim=True).clamp(min=1e-6)).expand_as(x)
    num = F.avg_pool2d(x*w, 2, ceil_mode=True); den = F.avg_pool2d(w, 2, ceil_mode=True)
    coarse = push_pull(num / den.clamp(min=1e-6), (den > 1e-6).float())
    up = F.interpolate(coarse, size=x.shape[-2:], mode='bilinear', align_corners=False)
    return x*w + up*(1-w)
