"""Focused private-pack validation, with no dependency on the owner's city cache."""
import hashlib
import http.client
import json
import struct
import subprocess
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

from day3_preview import handler_for, HOST
from miniature_preview import EMPTY, SOURCES, miniature_routes, verify_miniatures


def tiny_glb():
    # One valid indexed-free triangle, with a physical binary buffer.
    binary = struct.pack('<9f', 0, 0, 0, 1, 0, 0, 0, 1, 0)
    doc = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
           'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0}}]}],
           'buffers': [{'byteLength': len(binary)}], 'bufferViews': [{'buffer': 0, 'byteLength': len(binary)}],
           'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': 3, 'type': 'VEC3',
                          'min': [0, 0, 0], 'max': [1, 1, 0]}]}
    encoded = json.dumps(doc).encode()
    encoded += b' ' * (-len(encoded) % 4)
    return (struct.pack('<4sIIII', b'glTF', 2, 28 + len(encoded) + len(binary), len(encoded), 0x4e4f534a)
            + encoded + struct.pack('<II', len(binary), 0x004e4942) + binary)


class MiniaturePreviewTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        subprocess.run(['git', 'init', '-q', str(self.root)], check=True)
        (self.root / '.gitignore').write_text('/private-assets/\n')
        self.directory = self.root / 'private-assets/day3-assets/miniature-runtime'
        self.directory.mkdir(parents=True)
        self.body = tiny_glb()
        digest = hashlib.sha256(self.body).hexdigest()
        self.rows = [{'id': ident, 'source': source, 'file': ident + '.glb', 'bytes': len(self.body),
                      'sha256': digest, 'source_sha256': digest} for ident, source in SOURCES.items()]
        for row in self.rows:
            (self.directory / row['file']).write_bytes(self.body)
        self.manifest()

    def manifest(self):
        (self.directory / 'manifest.json').write_text(json.dumps({'version': 1, 'review_only': True, 'models': self.rows}))

    def test_exact_allowlist_and_absent_pack(self):
        routes = miniature_routes(self.root)
        self.assertEqual(set(routes), {'/miniatures/index.json'} | {'/miniatures/' + ident + '.glb' for ident in SOURCES})
        self.assertEqual([row['id'] for row in json.loads(routes['/miniatures/index.json'])['models']], list(SOURCES))
        (self.directory / 'manifest.json').unlink()
        self.assertEqual(miniature_routes(self.root), {'/miniatures/index.json': EMPTY})

    def test_tampered_digest(self):
        self.rows[0]['sha256'] = '0' * 64
        self.manifest()
        with self.assertRaises(ValueError):
            verify_miniatures(self.directory)

    def test_duplicate_or_traversal_metadata(self):
        self.rows[0]['file'] = '../elsewhere.glb'
        self.manifest()
        with self.assertRaises(ValueError):
            verify_miniatures(self.directory)
        self.rows[0] = dict(self.rows[1])
        self.manifest()
        with self.assertRaises(ValueError):
            verify_miniatures(self.directory)

    def test_reject_symlink_and_tracked_asset(self):
        path = self.directory / self.rows[0]['file']
        path.unlink()
        path.symlink_to(self.directory / self.rows[1]['file'])
        with self.assertRaises(ValueError):
            miniature_routes(self.root)
        path.unlink()
        path.write_bytes(self.body)
        subprocess.run(['git', 'add', '-f', str(path)], cwd=self.root, check=True)
        with self.assertRaises(ValueError):
            miniature_routes(self.root)

    def test_malformed_glb_and_byte_budget(self):
        path = self.directory / self.rows[0]['file']
        path.write_bytes(b'invalid glb')
        self.rows[0].update(bytes=11, sha256=hashlib.sha256(b'invalid glb').hexdigest())
        self.manifest()
        with self.assertRaises(ValueError):
            verify_miniatures(self.directory)
        self.rows[0]['bytes'] = 100 * 1024**2
        self.manifest()
        with self.assertRaises(ValueError):
            verify_miniatures(self.directory)

    def test_existing_http_host_origin_and_path_checks(self):
        routes = miniature_routes(self.root)
        with ThreadingHTTPServer(('127.0.0.1', 0), handler_for(routes)) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                def get(path, host=HOST, origin='http://127.0.0.1:3000'):
                    conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
                    try:
                        conn.request('GET', path, headers={'Host': host, 'Origin': origin})
                        response = conn.getresponse()
                        return response.status, response.read(), response.getheader('Access-Control-Allow-Origin')
                    finally:
                        conn.close()
                path = '/miniatures/' + next(iter(SOURCES)) + '.glb'
                self.assertEqual(get(path), (200, self.body, 'http://127.0.0.1:3000'))
                self.assertEqual(get(path, host='example.com')[0], 404)
                self.assertEqual(get(path, origin='https://example.com')[0], 404)
                self.assertEqual(get('/miniatures/../editor/black_suited_spider_man.glb')[0], 404)
                self.assertEqual(get('/miniatures/asset-inventory.json')[0], 404)
            finally:
                server.shutdown()
                thread.join()


if __name__ == '__main__':
    unittest.main()
