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

## Owner's rules added 2026-12-02
- Dark night: low exposure, few glows, few lit windows; nothing streams past that should stand still (hoardings, lamps, buildings are fixed; only the lorries and people move).
- Rain is light, lighter still on the highway.
- Every scene has a stated purpose (`PURPOSES` in `src/world/flight.ts`, shown small beside the caption).
- No cars, autos or bikes anywhere: lorries only.

### Specs shot, per the owner's reference video (2026-12-02)
First person: his hand and sleeve rise in from the top left and hold the specs up at arm's length (about half the frame wide, tilted, front towards him). Clear lenses, frame and world all sharp, no sway or shake: the specs stay constant while the camera pushes along the verge (z 9 to -1) so six fixed boards, alternating left and right, bring different cities past the lenses. Lorries keep moving in a single line; the region picker sits at the top of the screen.

### Owner's notes, second pass (2026-12-02)
- Specs shot: the specs sit dead centre and stay constant; the camera is just left of the convoy lane (x 1.7) so the lorries drive away through the middle of the lenses; it pushes from z 9 to -11 so the state boards pass one by one on both verges. Two loading bays between the boards (a parked lorry, a stack of cartons, porters carrying cartons to and fro) show the loading and unloading in every town.
- Lens shot: no floating, oversized glasses and no hero in his own view; it uses the same hand-held specs overlay, with the focus pulling from the glass to the road.
- Flip shot: no flying or spinning glasses; they stay in his right hand, his arm brings them up (two-bone `reach`) and they slide onto his face.
- Handover: the hero has no cigar (`person(..., { smoke: false })`).

### Specs shot, final framing (2026-12-02, owner: "specs at the top, above the trucks")
The specs are held high at the top centre (about a quarter of the screen's height, sized by height so wide screens match), still. Below them the open frame shows the road and the convoy driving away down the middle; the boards stand on both verges at the left and right thirds; porters load at the kerb. Camera at x -2.0, eye 2.3 m, tilted down slightly; the convoy lane is x 2.3. The region picker sits bottom right.

### Specs shot, seen through the glasses (2026-12-02, latest; replaces the framings above)
The whole glasses fill the frame's width at the road's horizon, lenses truly clear (little reflection, few small rain beads). The camera looks straight down a long road from x -2.4: the left lens holds the left verge's boards, the right lens the convoy of five spaced lorries (lane x 2.8) and the right verge's boards. Eight still boards from z -2 to -34 (x -8.8 / 8.6, turned to the road); porters carry cartons between stacks further on; a lorry unloads on the right. The shot gets 2.4x its section's share of scroll (`WEIGHT` in flight.ts).
- Fix (same day): the glasses are turned so the temples come back towards the viewer (he looks through them; nothing crosses the lenses); the lorries keep left, in the left lane (x -2.5); the camera rides the right side (x 2.0, eye 2.4 m) looking straight down the road; the hoardings stand on tall posts (face centre 4.1 m) so their names read above the lorries in both lenses.

### Owner's notes, third pass (2026-12-02)
- Removed the second glasses shot ('lens', THE ROAD AHEAD); the highway specs shot stays as the one look through the glasses.
- Coin: one toss per visit, not a loop. He flicks it off his thumb, it spins up about 1.5 m and falls, he catches it in the same hand (two-bone `reach` keeps the hand out in front), a gold flash and sparks, then he lifts it to his eyes and smiles.
- Handover: subtitled exchange (DIALOGUE in flight.ts, shown by FilmBackground): his "Sealed, safe, and right on time", her thanks; both smile.
- New shot 'thanks' (5:04 AM · THANK YOU) after the handover, in its section: she holds the parcel to her chest at her lit door, smiling; he waves by the lorry as he leaves for the next town; an elder claps. Sections: [[0],[1,2],[3,4],[5,6,7,8],[9,10,11],[12,13],[14]].

### Scene content (2026-12-02)
Each scene shows, under its purpose line and in the same caption style, the Kadaisi service it stands for (src/content/scenes.ts): name linked to its page, Live or Coming soon from the catalogue, and one factual line. Modelled on how large logistics sites present services, written in our own words and true to services.ts; no borrowed numbers. A unit test keeps every scene covered and planned services marked as coming soon.
