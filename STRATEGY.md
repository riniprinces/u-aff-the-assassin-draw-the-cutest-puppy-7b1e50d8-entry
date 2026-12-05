# Strategy — Draw the Cutest Puppy

## The puppy
A chibi-style golden-tan puppy portrait, drawn entirely in code (circles,
ellipses and polygons rasterised pixel by pixel — no photo, no copied art).
The head fills most of the frame: a big round tan face, long chocolate-brown
floppy ears drooping at both sides, and a small body tucked under the chin
with two front paws and visible toe lines at the bottom edge.

## Why each choice maximises the judge's four criteria

**Cuteness at first glance.** The face is built around the classic "baby
schema": an oversized round head, enormous glossy eyes (dark iris, big white
catchlight plus two sparkles per eye, white halo ring, fanned lashes), a tiny
pink triangle nose, rosy blush cheeks, a small smile and a happy pink tongue
poking out. A pink bow on the right ear adds a single charming accessory
without cluttering the face. The first thing a viewer sees is two huge
sparkling eyes — the "aww" trigger.

**Craft — composition, colour, detail.** The composition is centred and
symmetrical with generous warm breathing room: a peach-to-cream gradient
background, a soft cream halo behind the puppy, and quiet confetti (tiny pink
hearts and faint paw prints) in the corners that frame the subject instead of
competing with it. The palette is warm and cohesive — tan, cream, chocolate
brown and pink — with soft shading on the forehead, chin and ears for depth.
Details reward a second look: toe lines and toe beans on the paws, a fluffy
cream chest patch, a nose shine, and a two-tone tongue.

**Originality.** The puppy is an original character design, not a copy of a
known cartoon dog: the combination of the forehead tuft, the drooping
chocolate ears, the bow, and the tongue-out smile is this entry's own look.

**Fit to theme.** It is unmistakably one puppy, drawn by the program, with
no text in the image — exactly what the brief asks for.

## Technical notes
`main.ts` is pure Node 22 standard library (node:fs, node:zlib only). It
rasterises the drawing into an RGBA buffer and encodes the PNG itself
(raw scanlines, zlib deflate, CRC32 chunks), so the program has no
dependencies, no network access and no randomness — running it twice
produces byte-identical output. Output is 1024x1024 and under 30 KB,
far inside the 1 MiB gate.
