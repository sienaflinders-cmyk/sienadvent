"""Convert a design-handoff reference (.dc.html) body into JSX, unchanged.

Usage: python3 scripts/port_dc.py design-handoff/reference/House.dc.html > out.jsx

Every coordinate, colour and class is copied as-is. Only the syntax changes:
  class -> className, stroke-width -> strokeWidth, style="a: b" -> style={{a: 'b'}},
  {{binding}} -> {binding}, <sc-if value=X> -> {X && (<>...</>)},
  <dc-import name="Siena" .../> -> <Siena .../>.
"""
import re
import sys

KEEP_CASE = {'viewBox', 'stdDeviation', 'baseFrequency', 'numOctaves', 'patternUnits'}
RENAME = {'class': 'className', 'onClick': 'onClick', 'xlink:href': 'href'}

TOKEN = re.compile(r'<(/?)([A-Za-z][\w-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(/?)>|([^<]+)')
ATTR = re.compile(r'([\w:-]+)="([^"]*)"')
BIND = re.compile(r'\{\{\s*(.*?)\s*\}\}')


def camel(name: str) -> str:
    if name in KEEP_CASE or name.startswith(('aria-', 'data-')):
        return name
    if name in RENAME:
        return RENAME[name]
    return re.sub(r'-([a-z])', lambda m: m.group(1).upper(), name)


def value(v: str) -> str:
    whole = BIND.fullmatch(v.strip())
    if whole:
        return '{' + whole.group(1) + '}'
    if BIND.search(v):
        return '{`' + BIND.sub(lambda m: '${' + m.group(1) + '}', v) + '`}'
    return '"' + v + '"'


def style(v: str) -> str:
    parts = []
    for decl in filter(None, (d.strip() for d in v.split(';'))):
        k, _, val = decl.partition(':')
        k = re.sub(r'-([a-z])', lambda m: m.group(1).upper(), k.strip())
        val = val.strip()
        whole = BIND.fullmatch(val)
        if whole:
            parts.append(f'{k}: {whole.group(1)}')
        elif BIND.search(val):
            parts.append(f"{k}: `{BIND.sub(lambda m: '${' + m.group(1) + '}', val)}`")
        else:
            parts.append(f"{k}: '{val}'")
    return '{{ ' + ', '.join(parts) + ' }}'


def convert(src: str) -> str:
    out = []
    for close, tag, attrs, selfclose, text in TOKEN.findall(src):
        if text:
            t = text if text.strip() else text.strip('\n')
            out.append(BIND.sub(lambda m: '{' + m.group(1) + '}', t))
            continue
        pairs = dict(ATTR.findall(attrs))
        if tag == 'sc-if':
            out.append(')}' if close else '{' + BIND.fullmatch(pairs['value']).group(1) + ' && (<>')
            if close:
                out[-1] = '</>)}'
            continue
        if tag == 'dc-import':
            if close:
                continue
            props = ' '.join(f'{camel(k)}={value(v)}' for k, v in pairs.items()
                             if k not in ('name', 'hint-size'))
            out.append(f'<{pairs["name"]} {props} />')
            continue
        if close:
            out.append(f'</{tag}>')
            continue
        bits = []
        for k, v in pairs.items():
            if k.startswith('hint-'):
                continue
            bits.append(f'style={style(v)}' if k == 'style' else f'{camel(k)}={value(v)}')
        out.append(f'<{tag}' + (' ' + ' '.join(bits) if bits else '') + (' />' if selfclose else '>'))
    return ''.join(out)


if __name__ == '__main__':
    html = open(sys.argv[1], encoding='utf-8').read()
    body = re.search(r'</helmet>(.*)</x-dc>', html, re.S).group(1)
    print(convert(body).strip())
