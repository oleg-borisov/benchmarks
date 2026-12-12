"""Reproduce the *image-space* check of the Hermitage road bridge.

See WINTER-BRIDGES.md for the source images, attribution, assumptions and
limits. No download: work from annotated pixel coordinates (x right, y down).
"""
from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class Trace:
    origin: tuple[int, int]  # upper left crop in the original frame
    left: int  # estimated springlines, incl. extrapolation under occlusions
    right: int
    x: list[int]  # visible intrados, not its reflection or the far portal
    y: list[int]
    top: int  # outer parapet at the centre
    coping: int  # top edge of the projecting roll moulding


TRACES = {
    # GAlexandrova, 2496. St. Petersburg. Hermitage Bridge.jpg, 3662 x 2425
    'photo': Trace(
        (790, 1620), 405, 1263,
        [412, 434, 460, 500, 550, 600, 650, 700, 750, 800,
         850, 900, 950, 1000, 1050, 1100, 1150, 1200, 1230, 1255],
        [410, 365, 333, 300, 267, 247, 232, 221, 212, 206,
         205, 208, 213, 225, 238, 257, 280, 318, 354, 405],
        47, 122),
    # Pierre André Leclercq, 2018; the 1920 x 1080 copy in VIDEO-SOURCES.md.
    '150': Trace(
        (1260, 450), 24, 320,
        [30, 40, 50, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 310],
        [130, 119, 108, 97, 84, 76, 69, 65, 64, 64, 66, 70, 76, 85, 96, 109, 117],
        8, 34),
    '325': Trace(
        (830, 450), 40, 290,
        [44, 55, 60, 70, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 275],
        [114, 98, 93, 85, 78, 69, 63, 59, 57, 57, 60, 65, 73, 83, 98],
        9, 31),
    '475': Trace(
        (350, 585), 37, 291,
        [55, 65, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 275],
        [93, 85, 76, 67, 61, 57, 55, 56, 59, 64, 72, 83, 98],
        9, 30)
}


def profile(trace):
    # Approximate front view; normalise to published clear span. Allow
    # camera roll as a linear term, not a full perspective correction.
    width = trace.right - trace.left
    scale = 9.73 / width
    t = 2 * (np.asarray(trace.x) - trace.left) / width - 1
    design = np.column_stack((np.ones_like(t), t, 1 - np.sqrt(1 - t * t)))
    params, _, rank, _ = np.linalg.lstsq(design, trace.y, rcond=None)
    if rank != 3:
        raise ValueError('Degenerate arch trace')
    crown, _, rise = params
    rms = np.sqrt(np.mean((design @ params - trace.y)**2))
    return (len(t), rms, rise * scale, (crown - trace.coping) * scale,
            (trace.coping - trace.top) * scale)


if __name__ == '__main__':
    print('source   points   rms_px   rise_m  crown_to_roll_m   parapet_m')
    for key, sample in TRACES.items():
        n, rms, rise, height, guard = profile(sample)
        print(f'{key:>6} {n:>8} {rms:8.2f} {rise:8.2f} {height:16.2f} {guard:11.2f}')
        if rms >= 3 or not 2.5 < rise < 3.5 or not .7 < guard < 1:
            raise ValueError('Unexpected projected silhouette')
