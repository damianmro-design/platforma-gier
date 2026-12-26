import json
import struct
import xml.etree.ElementTree as ET
from pathlib import Path

root = Path(__file__).resolve().parents[1]
p = root / 'webos'
j = json.loads((p / 'appinfo.json').read_text())
assert j['id'] == 'fun.zagraj.tv.test'
assert j['type'] == 'web'
for k in ('main', 'icon', 'largeIcon'):
    assert (p / j[k]).is_file()

def png_size(file):
    b = file.read_bytes()
    assert b[:8] == b'\x89PNG\r\n\x1a\n'
    return struct.unpack('>II', b[16:24])

assert png_size(p / j['icon']) == (80, 80)
assert png_size(p / j['largeIcon']) == (130, 130)
t = ET.parse(root / 'tizen/config.xml').getroot()
ns = {'w': 'http://www.w3.org/ns/widgets', 't': 'http://tizen.org/ns/widgets'}
a = t.find('t:application', ns)
assert len(a.attrib['package']) == 10
assert a.attrib['id'].startswith(a.attrib['package'] + '.')
assert t.find('t:profile', ns).attrib['name'] == 'tv-samsung'
assert [x.attrib['name'] for x in t.findall('t:privilege', ns)] == ['http://tizen.org/privilege/internet']
assert all(x.attrib['origin'].startswith('https://') and x.attrib['subdomains'] == 'false' for x in t.findall('w:access', ns))
assert set(t.find('t:allow-navigation', ns).text.split()) == {'zagraj.fun', 'www.zagraj.fun', 'zasieg.zagraj.fun'}
assert (root / 'tizen' / t.find('w:content', ns).attrib['src']).is_file()
assert (root / 'tizen' / t.find('w:icon', ns).attrib['src']).is_file()
for f in ('index.html', 'launcher.js', 'launcher.css'):
    assert (p/f).read_bytes() == (root/'tizen'/f).read_bytes()
print('Manifest, assets, scope and shared launcher checks PASS')
