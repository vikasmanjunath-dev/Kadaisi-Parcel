# Hand corrections for this film, shot by shot. Positions are fractions of the picture (x right, y down).
#
# add: something the automatic cut-out missed. `rule` picks its pixels inside the area, then the outline is
#      snapped to the colour edges. `depth` places it (0 far, 1 near).
# set: move an automatic cut-out inside the area to a chosen depth.
# carry: soft things (smoke) that cannot be cut out. The area moves with the figure beside it, uncut.
# bg:  replace the background's depth: ('flat', level, floor) or ('keep', most) or ('radial', centre, edge).
from math import cos, sin, pi

box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
add = lambda area, rule, depth: dict(kind='add', area=area, rule=rule, depth=depth)
put = lambda area, depth: dict(kind='set', area=area, depth=depth)
carry = lambda area: dict(kind='carry', area=area)
oval = lambda cx, cy, rx, ry: [(cx + rx*cos(2*pi*i/48), cy + ry*sin(2*pi*i/48)) for i in range(48)]
everywhere = box(0, 0, 1, 1)

# keyed by the time (s) the shot starts
SHOTS = {
    # city depot: the truck is a card in the middle distance, the two porters walk in front of it
    0: dict(bg=('flat', 0.16, 0.34), layers=[
        put(box(0.22, 0.2, 0.78, 1), 0.46),
        add(box(0, 0.62, 0.3, 1), ('near', 0.5), 0.76), add(box(0.7, 0.62, 1, 1), ('near', 0.5), 0.76),
        add(oval(0.4995, 0.1, 0.0435, 0.104), ('any',), 0.34),
    ]),
    # parcel on the line, hands in front
    2.5: dict(bg=('flat', 0.14, 0.3), layers=[put(box(0.3, 0, 0.7, 0.8), 0.55), add(box(0.05, 0.76, 0.95, 1), ('near', 0.5), 0.74)]),
    # loading: the tossed parcel was missed
    3.75: dict(bg=('flat', 0.14, 0.34), layers=[add(box(0.2, 0, 0.43, 0.34), ('warm',), 0.58), carry(box(0.57, 0.2, 0.73, 0.6))]),
    6.875: dict(bg=('keep', 0.4), layers=[add(box(0.62, 0, 0.82, 0.33), ('bright',), 0.74), carry(box(0.26, 0, 0.45, 0.36))]),  # the flung cup
    # tea stall: counter, cup and poles stand in front of the passing truck
    12.5: dict(bg=('keep', 0.36), layers=[
        add(box(0, 0.718, 0.415, 1), ('any',), 0.72), add(box(0.065, 0.55, 0.17, 0.725), ('bright',), 0.74),
        add(box(0.006, 0.03, 0.05, 0.73), ('dark',), 0.62), add(box(0.43, 0.02, 0.482, 1), ('dark',), 0.62),
        add(box(0.73, 0.65, 0.8, 0.76), ('bright',), 0.72),
    ]),
    # rear-view mirror: gentle bowl, frame nearer than the road seen in it
    14.375: dict(bg=('radial', 0.14, 0.42), layers=[]),
    17.5: dict(bg=('flat', 0.16, 0.24), layers=[put(box(0.04, 0, 0.46, 1), 0.42), put(box(0.55, 0.2, 1, 1), 0.72)]),
    # line of men: the outer two were missed
    18.75: dict(bg=('keep', 0.34), layers=[carry(box(0.31, 0.08, 0.545, 0.62)), add(box(0, 0.4, 0.115, 1), ('dark',), 0.46), add(box(0.885, 0.4, 1, 1), ('dark',), 0.46)]),
    # close face: smoke over the mouth and beside the ear left dark holes in the cut-out
    21.25: dict(bg=('keep', 0.3), layers=[carry(box(0.08, 0.34, 0.68, 1))]),
    23.125: dict(bg=('keep', 0.34), layers=[carry(box(0.25, 0.4, 0.37, 0.65))]),
    # road with the glasses held up to it
    25: dict(bg=('keep', 0.62), layers=[add(box(0.48, 0.5, 1, 1), ('near', 0.55), 0.82)]),
    # glasses close up: frame and hand in front, the road in the lens far behind
    28.125: dict(bg=('keep', 0.3), layers=[add(everywhere, ('near', 0.3), 0.72)]),
    31.25: dict(bg=('keep', 0.34), layers=[]),
    33.125: dict(bg=('keep', 0.3), layers=[add(box(0.27, 0, 0.4, 0.74), ('gold',), 0.7)]),  # tossed coin
    34.375: dict(bg=('keep', 0.3), layers=[add(box(0.5, 0, 0.74, 0.76), ('gold',), 0.68)]),
    # sunset on the hills: the blurred onlookers at both sides are closest
    38.125: dict(bg=('keep', 0.36), layers=[add(box(0, 0.42, 0.18, 1), ('dark',), 0.84), add(box(0.82, 0.42, 1, 1), ('dark',), 0.84)]),
    # five o'clock: truck as one card, warehouse behind, sky farthest
    42.5: dict(bg=('keep', 0.22), layers=[
        add([(0, 0.33), (0.122, 0.33), (0.122, 0.52), (0.268, 0.52), (0.268, 0.6), (0.35, 0.6), (0.392, 0.74), (0.392, 1), (0, 1)], ('not_sky',), 0.48),
    ]),
    45: dict(bg=('keep', 0.26), layers=[put(box(0.27, 0, 0.73, 0.68), 0.55), put(box(0, 0.68, 1, 1), 0.74)]),
}
