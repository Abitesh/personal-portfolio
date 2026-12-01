"""Acquire CC0 bark and grass maps into an isolated private cache."""
import argparse
import subprocess
from pathlib import Path
from material_assets import acquire, cache_dir

VEGETATION = {'bark': 'sakura_bark', 'grass': 'leafy_grass'}


def vegetation_dir(root):
    path = cache_dir(root).parent / 'vegetation-review'
    if path.resolve() != path or subprocess.run(
        ['git', 'check-ignore', '-q', str(path / 'manifest.json')], cwd=root
    ).returncode:
        raise ValueError('Unsafe or unignored vegetation cache')
    return path


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download', action='store_true')
    try:
        acquire(vegetation_dir(Path(__file__).resolve().parents[2]), parser.parse_args().download, VEGETATION)
    except (OSError, ValueError, KeyError) as exc:
        raise SystemExit('Vegetation acquisition stopped: ' + str(exc))
