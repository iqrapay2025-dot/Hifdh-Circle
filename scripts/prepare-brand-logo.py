"""Extract and recolour the supplied calligraphy without generating new lettering."""
import base64
import colorsys
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "attached_assets/Hifdh_Circle_logo_calligraphy_a0f14118_1796645775108.jpg"
PUBLIC = ROOT / "artifacts/hifdhcircle/public"
WIDTH, HEIGHT = 425, 362


def colour(hue, saturation, lightness):
    return tuple(round(c * 255) for c in colorsys.hls_to_rgb(hue / 360, lightness / 100, saturation / 100))


FOREST = colour(158, 42, 17)
LIME = colour(78, 82, 55)
CREAM = (245, 245, 237)
pixels = subprocess.run(
    ["magick", str(SOURCE), "-resize", "1024x", "-crop", f"{WIDTH}x{HEIGHT}+300+70", "+repage", "-depth", "8", "rgb:-"],
    check=True, capture_output=True,
).stdout
assert len(pixels) == WIDTH * HEIGHT * 3

for filename, ink in [("logo.png", FOREST), ("logo-light.png", CREAM)]:
    rgba = bytearray()
    for offset in range(0, len(pixels), 3):
        red, green, blue = pixels[offset:offset + 3]
        luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
        # Paper is near-white. Preserve the original ink silhouette and soften
        # its boundary; never trace, regenerate or replace the Arabic lettering.
        alpha = round(max(0, min(1, (195 - luminance) / 35)) * 255)
        is_accent = red - blue > 22 and red - green > 6
        rgba.extend((*(LIME if is_accent else ink), alpha))
    subprocess.run(
        ["magick", "-size", f"{WIDTH}x{HEIGHT}", "-depth", "8", "rgba:-",
         "-trim", "+repage", "-bordercolor", "none", "-border", "12",
         f"PNG32:{PUBLIC / filename}"],
        input=rgba, check=True,
    )

forest_hex = "#%02x%02x%02x" % FOREST
subprocess.run(
    ["magick", "-size", "256x256", f"xc:{forest_hex}",
     "(", str(PUBLIC / "logo-light.png"), "-resize", "236x218", ")",
     "-gravity", "center", "-composite",
     "(", "+clone", "-alpha", "extract", "-fill", "black", "-draw", "rectangle 0,0 255,255",
     "-fill", "white", "-draw", "roundrectangle 0,0 255,255 40,40", ")",
     "-alpha", "off", "-compose", "CopyOpacity", "-composite",
     f"PNG32:{PUBLIC / 'favicon.png'}"],
    check=True,
)
subprocess.run(["magick", str(PUBLIC / "favicon.png"), "-define", "icon:auto-resize=64,48,32,16", str(PUBLIC / "favicon.ico")], check=True)
subprocess.run(["magick", str(PUBLIC / "favicon.png"), "-resize", "180x180", str(PUBLIC / "apple-touch-icon.png")], check=True)

# SVG wrappers keep existing SVG integrations working with the exact source art.
for svg_name, png_name in [("logo.svg", "logo.png"), ("favicon.svg", "favicon.png")]:
    dimensions = subprocess.run(["magick", "identify", "-format", "%w %h", str(PUBLIC / png_name)], check=True, capture_output=True, text=True).stdout
    width, height = dimensions.split()
    encoded = base64.b64encode((PUBLIC / png_name).read_bytes()).decode("ascii")
    (PUBLIC / svg_name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">'
        f'<image width="{width}" height="{height}" href="data:image/png;base64,{encoded}"/></svg>\n'
    )
print("Prepared transparent forest/lime and light/lime logos, favicon PNG/ICO/SVG and Apple touch icon.")
