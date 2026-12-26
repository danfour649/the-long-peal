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

# The embeddable version: the same page, with everything below the hero
# folded away and the hero stretched to fill the frame, so another site can
# iframe the choir itself — identical art, identical bells, identical code.
embed_css = """<style id="embed-css">
nav#origin,#programme,#notes,footer{display:none!important}
html,body{height:100%}
body{overflow:hidden}
#hero{display:flex;flex-direction:column;height:100vh;height:100svh}
#scene{flex:1 1 auto;height:auto;min-height:0}
</style>
"""
embed = page.replace('</head>', embed_css + '</head>')
(here / 'embed.html').write_text(embed, encoding='utf8')
print('embed.html', len(embed.encode()) // 1024, 'KB')
