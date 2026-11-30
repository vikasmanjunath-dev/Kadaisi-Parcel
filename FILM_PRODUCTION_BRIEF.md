# Kadaisi Parcel: live-action remake brief

For a film crew, a 3D studio, or an AI video tool on your own account. Same cuts and timing as your 60-second film, so the new file drops into the website.

## Deliver
- 3840x2160 master (picture 2.39:1), 24 fps, exactly 60.0 s, cuts at the times below, your original audio.
- No burned-in captions or text except the end card (the site draws subtitles).

## Look (put this at the start of every AI prompt)
Photoreal live action, Chennai, night turning to dawn, anamorphic lens, shallow depth of field, wet roads, sodium-orange practical lights against deep blue shadow, natural skin, film grain, no cartoon or CGI look.

## Cast and props (keep identical in every shot)
- **Boss:** Tamil man, late 30s, shaved head, full black beard, gold-framed dark glasses, navy jacket, teal checked scarf.
- **Elders:** man about 60 with grey temples and moustache, orange shirt; woman about 55, red bindi, gold earrings, yellow and teal sari.
- **Truck:** red goods lorry, orange cab, row of amber roof lamps, gold diamond panels.
- **Parcel:** brown carton, gold tape and gold diamond seal. **Coin:** gold with a star.

## Shots
| # | Start–end (s) | Frame | Camera |
|---|---|---|---|
| 1 | 0.00–2.50 | night depot; open red truck stacked with parcels; wall clock 11:57; porters at both sides | slow push in |
| 2 | 2.50–3.75 | the sealed parcel on the loading line | crane down |
| 3 | 3.75–6.25 | porter carries a tall stack; Boss stands with a glass of tea | arc |
| 4 | 6.25–6.88 | boots against orange light | low, still |
| 5 | 6.88–9.38 | Boss silhouetted before headlights, tea glass thrown up | walk up to him |
| 6 | 9.38–10.63 | lorry head-on, roof lamps lit | it comes at camera |
| 7 | 10.63–12.50 | lorry crosses lit city in rain; auto-rickshaw below | track alongside |
| 8 | 12.50–14.38 | roadside tea stall, two men, lorry streaking past | slide past counter |
| 9 | 14.38–17.50 | mirror view: three pairs of headlights behind | lean in |
| 10 | 17.50–18.75 | station clock reading about five to five; a man's back | slow arc |
| 11 | 18.75–21.25 | Boss with his men and parked cars, headlights behind | arc round him |
| 12 | 21.25–23.13 | close face; three lights reflected in the glasses | push in |
| 13 | 23.13–25.00 | he touches his glasses; lorry behind in rain | slow arc |
| 14 | 25.00–28.13 | wet highway, lorries with lights, glasses held up in foreground | drive into the road |
| 15 | 28.13–31.25 | macro: road seen through one lens | rack focus |
| 16 | 31.25–33.13 | face without glasses, slow grin | pull back |
| 17 | 33.13–34.38 | coin flips above his hand | rise with coin |
| 18 | 34.38–36.63 | man left, coin spinning right, rain | arc |
| 19 | 36.63–36.88 | hand catches the coin, white flash | still |
| 20 | 36.88–38.13 | raised fist against headlights, scarf flying | charge in |
| 21 | 38.13–39.38 | sunset hill road, lorry, onlookers | sweeping arc |
| 22 | 39.38–40.63 | face against pink sunset | slow drift |
| 23 | 40.63–42.50 | he sips tea | push in |
| 24 | 42.50–45.00 | warehouse at sunrise, shutter, birds, lorry arrives | slow push |
| 25 | 45.00–46.88 | parcel passes between two pairs of hands | reach toward parcel |
| 26 | 46.88–49.38 | Boss with the parcel, elders smiling | slow arc |
| 27 | 49.38–51.25 | elders laughing together | pull back |
| 28 | 51.25–56.25 | all three, warm light | slow push |
| 29 | 56.25–60.00 | end card: coin, KADAISI PARCEL, THE LAST PARCEL | gentle drift (use the existing artwork) |

## Before spending money
- **Cigar:** your film shows the Boss smoking. The shot list leaves it out. India restricts tobacco imagery in commercial promotion, and a real actor smoking raises that risk further.
- **Likeness and rights:** cast your own actors with signed releases. Do not generate faces resembling film stars or directors.
- **Labelling:** label AI-generated footage where the rules require it.

## Putting it on the site
Save the master next to the project, then run `scripts/film3d/make.sh` (see README). `scripts/film3d/tune.py` corrections and `src/content/camera.ts` are written for the animated film, so remove the corrections and review the camera moves for new footage.
