from pathlib import Path
import sys
from PIL import Image, ImageDraw

folder = Path(sys.argv[1])
images = sorted(folder.glob('[0-9][0-9][0-9][0-9].jpg'))
cell_width, cell_height = 221, 405
cols = min(5, len(images))
rows = (len(images) + cols - 1) // cols
sheet = Image.new('RGB', (cols * cell_width, rows * cell_height), '#35283f')
labels = ImageDraw.Draw(sheet)
for i, name in enumerate(images):
    x = (i % cols) * cell_width
    y = (i // cols) * cell_height
    frame = Image.open(name).resize((213,379), Image.Resampling.LANCZOS)
    sheet.paste(frame,(x+4,y+4))
    labels.text((x+8,y+386),f'{int(name.stem) / 30:.2f} s',fill='white')
sheet.save(folder/'contact.jpg', quality=92)