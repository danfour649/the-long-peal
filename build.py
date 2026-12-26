"""Puts the page together: src/ in, one self-contained index.html out."""
import base64, pathlib

here = pathlib.Path(__file__).parent
src = lambda name: (here / 'src' / name).read_text(encoding='utf8')

fonts = ''
for style, name in (('normal', 'radley.woff2'), ('italic', 'radley-italic.woff2')):
    data = base64.b64encode((here / 'src/fonts' / name).read_bytes()).decode()
    fonts += f"@font-face{{font-family:Radley;font-style:{style};font-display:swap;src:url(data:font/woff2;base64,{data}) format('woff2')}}\n"

page = src('page.html')
page = page.replace('/*FONTS*/', fonts.strip())
page = page.replace('<!--HANDBELLS-->', src('handbells.js').rstrip())
page = page.replace('<!--CONCERT-->', '\n\n'.join(src(f).rstrip() for f in ('carols.js', 'arranger.js', 'choir.js', 'concert.js')))
for name in ('choir', 'choir-upright', 'hands', 'handbell'):
    asset = here / 'src/art' / (name + '.webp')
    data = base64.b64encode(asset.read_bytes()).decode()
    page = page.replace('art/' + asset.name, 'data:image/webp;base64,' + data)
(here / 'index.html').write_text(page, encoding='utf8')
print('index.html', len(page.encode()) // 1024, 'KB')

# The pocket player other sites can iframe: same foundry and carols, a
# scheduler of its own, no choir scene and no fonts to keep it light.
embed = src('embed.html')
embed = embed.replace('<!--HANDBELLS-->', src('handbells.js').rstrip())
embed = embed.replace('<!--SONGS-->', '\n\n'.join(src(f).rstrip() for f in ('carols.js', 'arranger.js')))
embed = embed.replace('<!--PLAYER-->', src('embed.js').rstrip())
(here / 'embed.html').write_text(embed, encoding='utf8')
print('embed.html', len(embed.encode()) // 1024, 'KB')
