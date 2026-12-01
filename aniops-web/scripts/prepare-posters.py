"""Extract local demo posters from the user-provided UI reference screenshots.

Usage: python scripts/prepare-posters.py
Requires Pillow. Generated WebP files are committed; this is not a build dependency.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
sources = root.parent / 'docs' / 'references'
destination = root / 'public' / 'images' / 'posters'
destination.mkdir(parents=True, exist_ok=True)
centers = [314, 694, 1073, 1453, 1833, 2213]
for offset, filename, top in [
    (0, '01-anime-library-collapsed.png', 552),
    (6, '03-weekly-ranking.png', 490),
]:
    with Image.open(sources / filename) as image:
        for index, center in enumerate(centers, start=1):
            # Interior crop excludes screenshot UI (rating badges and bottom labels).
            crop = image.crop((center - 144, top, center + 144, top + 432))
            crop.resize((320, 480), Image.Resampling.LANCZOS).save(
                destination / f'{offset + index:02}.webp', 'WEBP', quality=87)
print('Prepared 12 local demo posters.')
