from PIL import Image
import numpy as np
import sys

for path in sys.argv[1:]:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im).astype(np.int16)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    green = (g > 90) & (g > r + 18) & (g > b + 18)
    arr[..., 3][green] = 0

    spill = (arr[..., 3] > 0) & (g > r + 6) & (g > b + 6)
    arr[..., 1][spill] = np.maximum(arr[..., 0], arr[..., 2])[spill]

    # The supplied sheet has a colored border line along the bottom edge.
    arr[-10:, :, 3] = 0

    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
    out.save(path)
    print("keyed", path)
