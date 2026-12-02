# Home 3D world: shot map and rules

Each scene of the 3D world stands for one beat of the 60-second film (shot numbers from FILM_PRODUCTION_BRIEF.md). The camera makes one move per scene; the home page cards sit over the first shot of each section.

| # | Scene | Film shots | Meaning it must carry | Staging |
|---|---|---|---|---|
| 0 | depot | 1-3 | Midnight, last parcels: time is running out (clock 11:57) | symmetrical wide: open lorry stacked with parcels, a porter on each side, clock above |
| 1 | boss | 4-5 | The man who will not be stopped | silhouette against headlights, tea in hand, cigar lit |
| 2 | lorry | 6-7 | The goods lorry is the hero; the city is alive | lorry head-on in rain, roof lamps lit, auto crossing |
| 3 | tea | 8 | Ordinary people see it pass | tea stall, two men, lorry streaking past |
| 4 | specs | 9 | Pursuit: three trucks behind us | the road seen through the worn specs on a dark, lightly raining highway: hoardings stand still on the verges (districts of Andhra Pradesh, Tamil Nadu, Maharashtra incl. Mumbai (Bombay), neighbours and territories; a picker chooses the state), a convoy of lorries drives past in a single line |
| 5 | men | 10-11 | His people stand with him; the clock says five to five | clock, a man's back, boss and men, trucks behind with headlights on |
| 6 | flip | owner's reference | The hero's signature: he flicks his glasses on | low angle against the night sky, glasses twirled between the fingers (clear to dark) landing on his face, yellow auto in the corner, moon and stars |
| 7 | eyes | 12 | He has seen it coming: three lights in his glasses | extreme close-up push-in, three headlight reflections in each lens |
| 8 | touch | 13 | He steadies himself | side arc, he adjusts his glasses, a lorry waits behind in the rain |
| 9 | lens | 14-15 | The road through the lens: his view | glasses pinched in a hand, highway and lorries behind, rack focus |
| 10 | coin | 16-20 | Luck turns | glasses off, grin, coin spinning in a light shaft |
| 11 | sunset | 21-23 | Calm after the storm | pink sky, hill road, lorry, tea |
| 12 | sunrise | 24-25 | Delivery: the lorry arrives, the parcel changes hands | warehouse, shutter (rolls up as the lorry arrives, warm light spills out), birds, hands |
| 13 | handover | 26-28 | Home: the promise kept | the hero and the customer (the lady, no cigar) face each other, both hands on the gold-sealed parcel; it slides from his hands to hers as her smile and creased eyes grow (face bones, `smile` in cast.ts; arms by `reach`); elder and porters cheer behind |
| 14 | end | 29 | The last parcel | the whole cast, the name |

## Rules
0. Vehicles: trucks only. No cars, autos or bikes anywhere; background lorries vary in cab and body colour, and only the film's red-and-orange lorry carries the painted name.
1. Alignment: every person and vehicle claims a footprint; no two footprints may overlap, nothing floats or sinks, and every figure faces its scene's subject. The page reports `data-overlaps` and a test requires 0.
2. Light: every light that exists in the story is lit in the scene: headlights (glow, beam and cone of haze), tail lights, roof lamps, street lamps, the cigar's ember (it lights his face a little).
3. Night film look: sodium orange against deep teal, wet road reflecting lights, rain, bloom on practicals, shallow focus on close-ups, grain. Dawn stays low and golden. Home is always dark; dawn scenes are low-key dusk, never daylight.
4. Trucks: lorries move in the lane in the mirror, behind him (reflected live in his lenses) and through the held-up glasses. The red lorry with orange cab, gold diamonds and amber roof lamps appears in depot, lorry, tea, lens, sunset, sunrise and handover.
5. Costume continuity: the boss keeps shaved head, black beard, thick black acetate glasses with a gold hinge pin (see STYLE-REFERENCES.md), a tan cigar in the teeth, teal checked scarf, navy jacket; glasses come off only in the coin scene.

Not verified: the directors' specific techniques (a web search returned nothing usable); the look follows the film's own brief.

## Environment
- Rain: 2600 streaks that follow the camera, plus rings spreading on the wet road; on in every rainy scene and on request.
- Boards beside the road name districts, states and union territories (Tamil Nadu, Andhra Pradesh, Maharashtra, Mumbai (Bombay), Karnataka, Telangana, Kerala, Odisha, West Bengal, Puducherry, Delhi, Chandigarh); shopfronts carry painted signs.
- Captions (`CAPTIONS` in `src/world/flight.ts`) follow the film's own style: time and place at bottom-left.
- Smoothness: scenes ask for lights from a fixed pool (no scene adds a light, which would rebuild every shader), later scenes are built in idle time and sent to the graphics chip ahead of the visitor, and every effect is drawn once before the first scroll.
- People: costume colour is painted only on the upper body (elder orange shirt, mother yellow top, boss navy jacket); heights differ by a few per cent; each person stands on a soft contact shadow and shades themselves; the mother's sash is a curved band that follows her chest.
