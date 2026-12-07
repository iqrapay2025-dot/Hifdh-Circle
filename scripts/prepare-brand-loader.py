"""Preserve the supplied animated mark; remove its paper and recolour its ink."""
import base64
import math
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "attached_assets/Animate_logo_website_loader_650b311f_1796647148513.gif"
IMAGES = ROOT / "artifacts/hifdhcircle/public/images"
WIDTH, HEIGHT, CROP = 220, 185, "220x185+130+22"
FOREST = (25, 62, 48)
LIME = (178, 234, 46)
PAPER = (240, 238, 230)


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


delays = [int(value) for value in run(
    ["magick", "identify", "-format", "%T\\n", str(SOURCE)],
    capture_output=True, text=True,
).stdout.split()]

with tempfile.TemporaryDirectory(prefix="hifdhcircle-loader-") as directory:
    temp = Path(directory)
    run(["magick", str(SOURCE), "-coalesce", "-strip", str(temp / "frame-%03d.png")])
    frames = sorted(temp.glob("frame-*.png"))
    if len(frames) != len(delays):
        raise RuntimeError("Source animation frame and timing counts differ.")

    names = []
    sampled = list(range(0, len(frames), 2))
    for index in sampled:
        frame = frames[index]
        rgb = run(
            ["magick", str(frame), "-crop", CROP, "+repage", "-depth", "8", "rgb:-"],
            capture_output=True,
        ).stdout
        if len(rgb) != WIDTH * HEIGHT * 3:
            raise RuntimeError(f"Unexpected image data in loader frame {index}.")

        rgba = bytearray()
        for offset in range(0, len(rgb), 3):
            red, green, blue = rgb[offset:offset + 3]
            distance = math.sqrt(
                (red - PAPER[0]) ** 2 + (green - PAPER[1]) ** 2 + (blue - PAPER[2]) ** 2
            )
            alpha = round(max(0, min(1, (distance - 28) / 52)) * 255)
            is_lime_ink = red - green > 8 and red - blue > 25
            rgba.extend((*(LIME if is_lime_ink else FOREST), alpha))

        png = temp / f"recoloured-{index:03d}.png"
        run(
            ["magick", "-size", f"{WIDTH}x{HEIGHT}", "-depth", "8", "rgba:-",
             "-strip", f"PNG32:{png}"],
            input=rgba,
        )
        duration = sum(delays[index:min(index + 2, len(delays))])
        names.extend(["-delay", str(max(duration, 2)), str(png)])

    webp = IMAGES / "hifdhcircle-loader.webp"
    run([
        "magick", *names, "-loop", "0", "-quality", "70",
        "-define", "webp:lossless=false", "-define", "webp:alpha-quality=85",
        "-define", "webp:method=6", str(webp),
    ])
    (IMAGES / "hifdhcircle-loader.png").write_bytes(
        (temp / f"recoloured-{sampled[-1]:03d}.png").read_bytes()
    )

print(f"Created a transparent, recoloured {len(sampled)}-frame animated logo loader.")
