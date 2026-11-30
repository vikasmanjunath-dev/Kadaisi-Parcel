# Directional hole filling. Needs numpy as np.
def sideways(img, known):
    """Fill unknown pixels from known neighbours left/right and above/below, trusting whichever pair agrees more."""
    def along(a, k):
        h, w = k.shape
        col = np.broadcast_to(np.arange(w), (h, w))
        left = np.maximum.accumulate(np.where(k, col, -1), 1)
        right = np.minimum.accumulate(np.where(k, col, w)[:, ::-1], 1)[:, ::-1]
        take = lambda i: np.take_along_axis(a, np.clip(i, 0, w-1)[..., None], 1)
        L, R = take(left), take(right)
        wl = np.where(left >= 0, 1.0 / (col - left + 1e-3), 0)[..., None]
        wr = np.where(right < w, 1.0 / (right - col + 1e-3), 0)[..., None]
        value = (L*wl + R*wr) / np.maximum(wl + wr, 1e-6)
        both = (left >= 0) & (right < w)
        trust = np.where(both, 1.0 / (np.abs(L - R).sum(2) + 0.04), 1.0) * ((wl + wr)[..., 0] > 0)
        return value, trust
    hv, ht = along(img, known)
    vv, vt = along(img.transpose(1,0,2), known.T)
    vv, vt = vv.transpose(1,0,2), vt.T
    total = ht + vt
    out = (hv*ht[..., None]**2 + vv*vt[..., None]**2) / np.maximum(ht**2 + vt**2, 1e-9)[..., None]
    out = np.where((total > 0)[..., None], out, img)
    return np.where(known[..., None], img, out).astype(np.float32)
