# Strategy — Draw the Cutest Puppy

## Concept
A golden puppy, drawn entirely in code, sitting front-and-centre and looking
straight at the viewer: oversized glossy eyes, long floppy ears, a little
coral bow, tongue out, tail wagging, on a warm cream rug under floating
hearts. The whole image is one "aww" at first glance — the puppy fills the
frame and reads as cute even at thumbnail size. No text, no explanation:
cuteness is shown, not told.

## Why it wins on the judge's criteria (in the judge's order)
1. **Cute at first glance** — the classic cute cues, all at once: huge eyes
   with double highlights (the "pleading puppy" look), a small dark nose, an
   open happy mouth with the tongue out, floppy ears framing the face, a bow,
   blush cheeks, and a wagging tail. The face is the top half of the frame,
   so the eyes land first.
2. **Craft** — warm, limited palette (golden fur, cream muzzle and belly,
   deep-brown ears, pink tongue and hearts) on a soft radial-glow cream
   background; 2x supersampling gives smooth anti-aliased edges; composition
   is symmetric around the face with the body anchoring the bottom third.
3. **Originality** — a hand-built procedural drawing, not a photo trace or a
   stock cartoon: every shape (ellipses, polygons, bezier tail, heart
   primitives) is placed deliberately, including the paw print on the rug
   and the three-dot forehead tuft.
4. **Fit to theme** — one puppy, one image, nothing else competing for
   attention; the hearts and rug support the theme without crowding it.

## Technique
`main.ts` (Node, stdlib only: `node:fs`, `node:path`, `node:zlib`) renders
a 1024x1024 canvas at 2x supersampling into an RGB buffer, downsamples, and
encodes the PNG itself (zlib deflate + hand-written CRC32). No network, no
dependencies, no randomness — deterministic, so two runs are byte-identical.

## Gate compliance
- Output: exactly one file, `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR`).
- 1024x1024 PNG, ~54 KB — well under the 1 MiB / 1024x1024 gate.
- Verified by running the program exactly as the grader does
  (`env -i /usr/bin/node main.ts`, no args, no env) twice and comparing
  hashes, and by visually inspecting the rendered image.
