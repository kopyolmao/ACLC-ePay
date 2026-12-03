# LUMÉ mascot — generation prompts

The two source sheets in this folder were generated from the LUMÉ turnaround reference
with Google Stitch and processed with the `page-mascot` build scripts:

- `directions.png` — 3x3 head directions
- `reactions.png` — 3x3 expressions

The prompts below are kept for regeneration. Use the green-key route and save the two
results as `directions.png` and `reactions.png`, then run the build command at the bottom.

Reference: `C:\Users\Xeno\Downloads\Sky\Lumé Mascot Turnaround Reference Sheet.png`


Generate both sheets in the same chat/tool, using the **green-key** route. Do not ask for
transparency; the build removes the green.

## 1. Directions sheet — save as `characters/lume/directions.png`

```
Use the attached LUMÉ mascot turnaround as the character reference. Redraw the SAME
character as a 3x3 grid sprite sheet of NINE HEAD DIRECTIONS.

CHARACTER: a chibi anime schoolboy mascot with messy dark brown-black hair, big warm brown
eyes, light warm skin, a calm friendly closed-mouth smile, a white short-sleeve collared
shirt, a bright red necktie, a dark navy V-neck vest with a small circular red-and-blue
flame-and-book crest on the left chest, and a blue lanyard with a rectangular ID badge.
Keep those identifying details in every cell. Do not draw long loose hair over the
shoulders.

STYLE: Cute storybook sticker art with clean bold black outlines with some weight
variation, big expressive eyes each with a bright white catchlight, soft pink cheek blush,
and warm saturated colours. Give the hair several tones and a textured, tufted silhouette
rather than a smooth blob. Charming and playful, full of small appealing details. Not flat,
not plain, not minimal. No photorealism, no heavy 3D gloss, no airbrushed gradients.

This sheet is NINE HEAD DIRECTIONS, not expressions. The face keeps the same calm friendly
expression in every cell; only the direction the head is TURNED changes.

LAYOUT: 3 columns by 3 rows, evenly spaced, solid flat pure bright green (#00FF00)
background filling the whole canvas edge to edge. No grid lines, no borders, no labels, no
text. Each drawing is head plus upper shoulders, centred in its cell, same character and
same head size in all nine cells.

FRAMING: a PORTRAIT BUST. Head, neck and shoulders only. NO arms, NO hands, NO legs, NO
lower body. The shoulders are the lowest thing in the cell.

PROPORTIONS: a BIG HEAD chibi that still has a real body. The head is large and dominant,
and the shoulders are roughly TWO THIRDS the width of the head, narrower than the head but
clearly there. Do NOT draw a floating head.

THE RULE THAT MATTERS MOST: draw the BODY ONCE and reuse it. The neck, chest and shoulders
must be the EXACT SAME SHAPE in the EXACT SAME POSITION in all nine cells, identical
pixels if you can. The body always faces the viewer. Do NOT redraw the body in profile
when the head turns. Only the head rotates, on top of an unchanging body.

MARGINS: each character must sit ENTIRELY INSIDE its own cell with a wide empty gap on all
four sides. Draw it at roughly 75% of the cell height, centred, leaving clear empty space
above the head AND below the shoulders. The shoulders must STOP WELL SHORT of the bottom
edge of the cell; do not let the body run off the bottom or bleed into the cell underneath.
Nothing may touch or cross a cell boundary.

Turn the whole head clearly, do not just move the eyes: looking left swings the nose left
and brings the far cheek into view.
Row 1: up-left, up, up-right. Row 2: left, straight at the viewer, right.
Row 3: down-left, down, down-right.

NO hearts, NO sparkles, NO "zzz", NO spiral eyes, no floating symbols of any kind. No text,
no labels, no borders, no drop shadows, no background colour other than the flat green.

Square image, at least 1024x1024, PNG. The background is one flat uniform pure bright green
(#00FF00) covering the entire canvas edge to edge, with no gradient, texture, pattern or
checkerboard, and nothing else on it.
```

## 2. Expressions sheet — save as `characters/lume/reactions.png`

Attach the directions sheet you just generated as the reference image.

```
The attached image is a 3x3 head-direction sprite sheet of the LUMÉ mascot. Produce the
MATCHING EXPRESSIONS sheet for that same character. The character is a chibi anime
schoolboy with messy dark brown-black hair, big warm brown eyes, light warm skin, a white
short-sleeve collared shirt, a bright red necktie, a dark navy V-neck vest with a small
circular red-and-blue flame-and-book crest on the left chest, and a blue lanyard with a
rectangular ID badge. Copy the character from the attached image exactly: the same
colours, the same hair, the same clothing, the same line weight. Every marking visible in
the attached sheet must appear here too. Do not restyle, simplify or redraw it.

NOT head directions. The character faces STRAIGHT AT THE VIEWER in all nine cells, head
perfectly straight. The only thing that changes between cells is the FACE, plus one small
floating symbol in three of them.

CRITICAL: same art style, same palette, same line weight, same proportions, and EXACTLY THE
SAME SIZE AND POSITION IN THE CELL as the attached sheet. The chest and shoulders must be
the same drawing, the same width, and the same height off the bottom of the cell as in the
attached sheet, identical in all nine cells here. If the two sheets do not line up the
character visibly jumps, so match them.

Wide margin on all four sides, nothing touching a cell edge including the floating symbols,
and clear empty space below the shoulders.

The nine expressions, left to right, top to bottom:
1. Eyes closed as two upward curved arcs. No symbol.
2. Same closed arc eyes, plus one clearly visible SMALL RED HEART floating in the empty
   space above the head.
3. Same closed arc eyes, plus THREE SMALL YELLOW SPARKLE STARS above the head.
4. Eyes wide open and very round, mouth open in a small round O of surprise.
5. Starstruck: both eyes drawn as bright star shapes, big happy smile.
6. Eyes closed arcs, strong pink blush on both cheeks.
7. Eyes closed sleeping curves, plus a small blue "z z z" above the head.
8. Both eyes drawn as spiral swirls, wavy wobbly mouth. Dizzy.
9. Eyes closed arcs, mouth wide open in a big happy grin.

No text, no labels, no borders, no drop shadows. Draw everything on the same solid flat
pure bright green (#00FF00) background as the attached sheet, covering the entire canvas
edge to edge, with no gradient, texture, pattern or checkerboard. Square image, at least
1024x1024, PNG.
```

## 3. Build and install

Put the two files at `characters/lume/directions.png` and `characters/lume/reactions.png`,
then from the repo root run:

```powershell
python "C:\Users\Xeno\.agents\skills\page-mascot\scripts\mascot.py" lume --skip-generate --dest "Web App/frontend/public/mascots"
```

The build removes the green, aligns the cells, verifies the frames do not jump, and writes
`Web App/frontend/public/mascots/lume-directions.webp` and `lume-reactions.webp`. Then point
`OnboardingTour.jsx` at those two files.
