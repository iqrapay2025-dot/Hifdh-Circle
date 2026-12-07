"""Render a self-contained sharing card from the existing brand artwork."""
import base64
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
public = root / "public"
logo = base64.b64encode((public / "logo-light.png").read_bytes()).decode("ascii")
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#193e30"/>
<circle cx="1120" cy="90" r="340" fill="#214f3d"/>
<circle cx="1120" cy="90" r="270" fill="none" stroke="#b2ea2e" stroke-opacity=".18" stroke-width="2"/>
<rect x="64" y="60" width="8" height="44" rx="4" fill="#b2ea2e"/>
<g font-family="DejaVu Sans,sans-serif">
<text x="92" y="95" font-size="34" font-weight="bold" fill="#f5f5ed">HifdhCircle</text>
<text x="64" y="185" font-size="18" letter-spacing="3" fill="#c8d8cb">QURAN MEMORISATION &amp; MURAJA’AH</text>
<text x="60" y="287" font-size="66" font-weight="bold" fill="#f5f5ed">Memorise together.</text>
<text x="60" y="376" font-size="66" font-weight="bold" fill="#b2ea2e">Keep what you learn.</text>
<text x="64" y="453" font-size="25" fill="#dce5dc">Your plan. Your revision rhythm. Your trusted circle.</text>
<rect x="64" y="516" width="278" height="50" rx="25" fill="#b2ea2e"/>
<text x="87" y="548" font-size="19" font-weight="bold" fill="#193e30">Private by default.</text>
</g>
<image x="910" y="170" width="235" height="201" href="data:image/png;base64,{logo}"/>
<path d="M1110 500 h28 v28" fill="none" stroke="#b2ea2e" stroke-width="5" stroke-linecap="round"/>
<path d="M1094 544 l44 -44" fill="none" stroke="#b2ea2e" stroke-width="5" stroke-linecap="round"/>
</svg>'''
destination = public / "images/social-preview.svg"
destination.write_text(svg)
subprocess.run(["magick", "-background", "#193e30", str(destination), str(public / "images/social-preview.png")], check=True)
print("Generated 1200×630 branded sharing image.")
