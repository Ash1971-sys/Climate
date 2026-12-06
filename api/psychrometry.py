import csv
import json
import logging
import os
import re
import sys
import tempfile
from calendar import month_name
from functools import lru_cache
from http.server import BaseHTTPRequestHandler
from io import StringIO
from pathlib import Path
from threading import Lock
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault('MPLBACKEND', 'Agg')
os.environ.setdefault('MPLCONFIGDIR', str(Path(tempfile.gettempdir()) / 'climate-matplotlib'))
sys.path.insert(0, str(ROOT / 'python'))
from passive_backend import render_svg

MONTHS = {name: number for number, name in enumerate(month_name) if name}
AIR_SPEEDS = {'0 - 0.5 m/s', '0.5 - 1.0 m/s', '1.0 - 1.5 m/s'}
RENDER_LOCK = Lock()

with (ROOT / 'backend/file_mappings/epwFileIds.json').open(encoding='utf-8') as file:
    FILE_IDS = json.load(file)
CASE_INSENSITIVE_IDS = {}
NORMALIZED_IDS = {}
for district_name, file_id in FILE_IDS.items():
    CASE_INSENSITIVE_IDS.setdefault(district_name.lower(), file_id)
    NORMALIZED_IDS.setdefault(re.sub(r'[\s_]+', '', district_name.lower()), file_id)


@lru_cache(maxsize=16)
def read_epw(file_id):
    query = urlencode({'export': 'download', 'id': file_id})
    with urlopen(f'https://drive.google.com/uc?{query}', timeout=15) as response:
        text = response.read(4_000_001)
    if len(text) > 4_000_000:
        raise ValueError('Weather file exceeds size limit')

    data = csv.reader(StringIO(text.decode('utf-8-sig')))
    location = next(data)
    if location[0] != 'LOCATION':
        raise ValueError('Invalid EPW header')
    elevation = float(location[9])
    for _ in range(7):
        next(data)
    rows = tuple(
        (int(row[1]), int(row[2]), int(row[3]), float(row[6]), float(row[8]))
        for row in data if len(row) > 8
    )
    return elevation, rows


class handler(BaseHTTPRequestHandler):
    def respond(self, status, body, content_type='text/plain; charset=utf-8'):
        payload = body.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(payload)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 16384:
                return self.respond(400, 'A valid chart request is required')
            options = json.loads(self.rfile.read(length))
            district = options['district'].strip()
            start_month = MONTHS[options.get('fromMonth', 'January')]
            end_month = MONTHS[options.get('toMonth', 'December')]
            start_day, end_day = int(options.get('fromDay', 1)), int(options.get('toDay', 31))
            start_hour, end_hour = int(options.get('fromHour', 1)), int(options.get('toHour', 24))
            speed = options.get('text', '0 - 0.5 m/s')
            efficiency = float(options.get('evap_efficiency', 100))
            if speed not in AIR_SPEEDS or not 0 <= efficiency <= 100:
                raise ValueError('Invalid chart settings')
        except (AttributeError, KeyError, TypeError, ValueError):
            return self.respond(400, 'Invalid chart settings')

        file_id = FILE_IDS.get(district) or CASE_INSENSITIVE_IDS.get(district.lower())
        if not file_id:
            file_id = NORMALIZED_IDS.get(re.sub(r'[\s_]+', '', district.lower()))
        if not file_id:
            return self.respond(404, 'EPW file not found for district')

        try:
            elevation, rows = read_epw(file_id)
        except (OSError, ValueError, IndexError, StopIteration):
            return self.respond(404, 'EPW file could not be downloaded')

        dbt, rh = [], []
        for month, day, hour, temperature, humidity in rows:
            in_month = (start_month <= month <= end_month if start_month <= end_month
                        else month >= start_month or month <= end_month)
            if in_month and start_day <= day <= end_day and start_hour <= hour <= end_hour:
                dbt.append(temperature)
                rh.append(humidity)
        params = {key: options.get(key, 0) for key in ('comf', 'epw', 'evap', 'thm', 'sun')}
        params.update(dbt=dbt, rh=rh, elevation=elevation, text=speed, evap_efficiency=efficiency)
        try:
            with RENDER_LOCK:
                svg = render_svg(params)
        except Exception:
            logging.exception('Psychrometric chart rendering failed')
            return self.respond(500, 'Error generating SVG')
        return self.respond(200, svg, 'image/svg+xml; charset=utf-8')
