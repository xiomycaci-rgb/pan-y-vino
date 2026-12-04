#!/usr/bin/env python3
"""Sincroniza data/menu.json <-> data/menu.csv (el CSV se abre y edita en Excel, Numbers o Google Sheets).

  python3 tools/menu_sync.py to-csv    # genera data/menu.csv desde data/menu.json
  python3 tools/menu_sync.py to-json   # actualiza los platos de data/menu.json desde data/menu.csv

Columnas del CSV:
  category      id de la categoría (tapas, starters, sandwiches, grill, desserts)
  item          nombre del plato
  price         precio, con punto decimal (7.50)
  wine          tipo de vino sugerido: white, red, rose, sparkling, sweet (varios separados por |);
                vacío = hereda el de la categoría; none = sin punto
  pairing_wine  nombre del vino de su carta (cuando exista)
  serve         glass (por copa) o bottle (por botella)
  note          nota corta de maridaje
  check         solo para uso interno (no se muestra en la web)

El orden de las filas es el orden en la web. Solo se cambian los platos: los títulos de categoría,
la moneda, la paella, etc. se editan directamente en menu.json.
"""
import csv, json, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / 'data' / 'menu.json'
CSV_PATH = ROOT / 'data' / 'menu.csv'
FIELDS = ['category', 'item', 'price', 'wine', 'pairing_wine', 'serve', 'note', 'check']


def to_csv():
    data = json.loads(JSON_PATH.read_text(encoding='utf-8'))
    with open(CSV_PATH, 'w', newline='', encoding='utf-8-sig') as f:   # utf-8-sig: Excel abre bien los acentos
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for cat in data['categories']:
            for it in cat['items']:
                wine = it.get('wine', '')
                if isinstance(wine, list):
                    wine = '|'.join(wine)
                p = it.get('pairing', {})
                w.writerow({'category': cat['id'], 'item': it['name'], 'price': '%.2f' % it['price'], 'wine': wine,
                            'pairing_wine': p.get('wine', ''), 'serve': p.get('serve', ''), 'note': p.get('note', ''),
                            'check': it.get('check', '')})
    print('Escrito', CSV_PATH)


def to_json():
    data = json.loads(JSON_PATH.read_text(encoding='utf-8'))
    cats = {c['id']: c for c in data['categories']}
    rows = {cid: [] for cid in cats}
    with open(CSV_PATH, newline='', encoding='utf-8-sig') as f:
        for n, r in enumerate(csv.DictReader(f), start=2):
            cid = (r.get('category') or '').strip()
            name = (r.get('item') or '').strip()
            if not cid and not name:
                continue
            if cid not in cats:
                sys.exit('Fila %d: categoría desconocida "%s". Válidas: %s' % (n, cid, ', '.join(cats)))
            try:
                price = float((r.get('price') or '').replace(',', '.'))
            except ValueError:
                sys.exit('Fila %d (%s): el precio "%s" no es un número' % (n, name, r.get('price')))
            it = {'name': name, 'price': price}
            wine = (r.get('wine') or '').strip()
            if wine:
                it['wine'] = wine.split('|') if '|' in wine else wine
            p = {k: (r.get(c) or '').strip() for k, c in (('wine', 'pairing_wine'), ('serve', 'serve'), ('note', 'note'))}
            if p['serve'] and p['serve'] not in ('glass', 'bottle'):
                sys.exit('Fila %d (%s): "serve" debe ser glass o bottle' % (n, name))
            p = {k: v for k, v in p.items() if v}
            if p:
                it['pairing'] = p
            if (r.get('check') or '').strip():
                it['check'] = r['check'].strip()
            rows[cid].append(it)
    for cid, items in rows.items():
        cats[cid]['items'] = items
    JSON_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Actualizado', JSON_PATH)


if __name__ == '__main__' and len(sys.argv) == 2 and sys.argv[1] in ('to-csv', 'to-json'):
    to_csv() if sys.argv[1] == 'to-csv' else to_json()
else:
    sys.exit(__doc__)
