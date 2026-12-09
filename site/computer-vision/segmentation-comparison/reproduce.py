"""Recalculate the fixed marker experiments for coins.png.

Run beside coins.png with Python, NumPy, OpenCV and scikit-image.
The output contains row-major run pairs: value, then run length.
"""
import json
from itertools import groupby
from pathlib import Path

import cv2
import numpy as np
from skimage.segmentation import watershed

ROOT = Path(__file__).resolve().parent
photo = cv2.imread(str(ROOT / "coins.png"))
if photo is None or photo.shape[:2] != (160, 300):
    raise SystemExit("Expected the 300 × 160 exercise photo coins.png beside this file.")

LEFT = (76, 83)
RIGHT = (224, 76)
BACKGROUND = [(33, 24), (151, 8), (152, 151), (288, 144)]


def graph_cut(right_is_foreground):
    # Start with rough disk-shaped probable foreground around the two coins.
    mask = np.full(photo.shape[:2], cv2.GC_PR_BGD, dtype=np.uint8)
    for center in (LEFT, RIGHT):
        cv2.circle(mask, center, 68, cv2.GC_PR_FGD, -1)
    for center in BACKGROUND:
        cv2.circle(mask, center, 5, cv2.GC_BGD, -1)
    cv2.circle(mask, LEFT, 8, cv2.GC_FGD, -1)
    cv2.circle(mask, RIGHT, 8, cv2.GC_FGD if right_is_foreground else cv2.GC_BGD, -1)
    cv2.setRNGSeed(2026)
    models = tuple(np.zeros((1, 65), dtype=np.float64) for _ in range(2))
    cv2.grabCut(photo, mask, None, *models, 5, cv2.GC_INIT_WITH_MASK)
    return np.isin(mask, [cv2.GC_FGD, cv2.GC_PR_FGD]).astype(np.uint8)


def split_coins(candidate, centers):
    # Closing bridges small gaps in the coarse foreground. Use the same
    # candidate for both seed choices so only the markers change.
    foreground = cv2.morphologyEx(candidate, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    distance = cv2.distanceTransform(foreground, cv2.DIST_L2, 5)
    markers = np.zeros(photo.shape[:2], dtype=np.int32)
    for label, (x, y) in enumerate(centers, start=1):
        if not foreground[y, x]:
            raise ValueError("A watershed seed fell outside the foreground.")
        markers[y, x] = label
    labels = watershed(-distance, markers, mask=foreground.astype(bool), watershed_line=True)
    labels[(labels == 0) & (foreground == 1)] = 3
    return labels


def runs(labels):
    return [item for value, pixels in groupby(labels.flat) for item in (int(value), sum(1 for _ in pixels))]


def main():
    both = graph_cut(True)
    masks = {
        "cutBoth": both,
        "cutWrong": graph_cut(False),
        "waterOne": split_coins(both, [LEFT]),
        "waterTwo": split_coins(both, [LEFT, RIGHT]),
    }
    for name, labels in masks.items():
        print(name, dict(zip(*np.unique(labels, return_counts=True))))
    (ROOT / "masks.json").write_text(json.dumps({
        "markers": {"left": LEFT, "right": RIGHT, "background": BACKGROUND},
        "masks": {name: runs(labels) for name, labels in masks.items()},
    }, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

