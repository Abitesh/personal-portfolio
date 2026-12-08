"""Optional, explicitly listed About runtime media. The existing loopback CORS gate applies."""
from __future__ import annotations
import hashlib
import json
import re
from pathlib import Path
from developer_environment import safe_file

REL = Path('private-assets/about/runtime')
NAME = re.compile(r'[a-z0-9][a-z0-9-]{0,79}\.(?:webp|mp3|ogg|wav)\Z')
MAX_TOTAL = 256 * 1024**2

def valid_signature(name, data):
    suffix = Path(name).suffix
    if suffix == '.webp':
        return data[:4] == b'RIFF' and data[8:12] == b'WEBP'
    if suffix == '.mp3':
        return data[:3] == b'ID3' or (len(data) >= 2 and data[0] == 255 and data[1] & 0xe0 == 0xe0)
    if suffix == '.ogg':
        return data[:4] == b'OggS'
    return data[:4] == b'RIFF' and data[8:12] == b'WAVE'


def about_routes(root: Path) -> dict[str, bytes]:
    manifest = root / REL / 'manifest.json'
    if not manifest.exists() and not manifest.is_symlink():
        return {}
    data = json.loads(safe_file(root, REL/'manifest.json', 1024**2))
    if not isinstance(data,dict) or data.get('version') != 1 or not isinstance(data.get('assets'), dict) or len(data['assets']) > 600:
        raise ValueError('invalid About asset inventory')
    routes, total = {}, 0
    for name, entry in data['assets'].items():
        if not isinstance(name,str) or not NAME.fullmatch(name) or not isinstance(entry, dict):
            raise ValueError('invalid About filename')
        limit = 8 * 1024**2 if name.endswith('.webp') else 32 * 1024**2
        body = safe_file(root, REL/name, limit)
        if not valid_signature(name, body) or len(body) != entry.get('bytes') or hashlib.sha256(body).hexdigest() != entry.get('sha256'):
            raise ValueError(f'invalid About asset: {name}')
        total += len(body)
        if total > MAX_TOTAL:
            raise ValueError('About runtime exceeds total review budget')
        routes[f'/about-media/{name}'] = body
    return routes
