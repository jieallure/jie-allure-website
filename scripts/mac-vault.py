"""Transfer or verify the encrypted v1.1 source backup. No database access."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile

ARCHIVE = 'catalog-3165008.tar.gz.gpg'
KEY = 'catalog-3165008.key'
FILES = {'products.json','looks.json','outfits.json','footwear-library.json',
         'supabase/import-catalog.sql','shop-look-preview.html','burgundy-city-edit.html',
         'docs/qa/final-v1.1.md','CONTENT-MANAGEMENT.md'}


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write_new(path, data):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with path.open('xb') as out:
        out.write(data)
    check(sha(path.read_bytes()) == sha(data), 'Copy failed verification')


def verify(archive, manifest, key):
    check(sha(archive.read_bytes()) == manifest['archive_sha256'], 'Archive checksum mismatch')
    check(set(manifest['files']) == FILES, 'Unexpected file list')
    plain = subprocess.check_output(['gpg','--batch','--no-symkey-cache','--pinentry-mode',
        'loopback','--passphrase-file',str(key),'--decrypt',str(archive)])
    data = {}
    with tarfile.open(fileobj=io.BytesIO(plain), mode='r:gz') as source:
        for item in source:
            check(item.isfile() and item.name in FILES and item.name not in data, 'Unsafe archive entry')
            content = source.extractfile(item).read()
            check(sha(content) == manifest['files'][item.name], 'File digest mismatch')
            data[item.name] = content
    check(set(data) == FILES, 'Incomplete archive')
    records = json.loads(data['products.json'])['products']
    check(len(records) == len({p['code'] for p in records}) == 22, 'Product count mismatch')
    return data


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['backup','verify','restore'])
    parser.add_argument('archive_folder', type=Path)
    parser.add_argument('key_folder', type=Path)
    parser.add_argument('--environment')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    folder = args.archive_folder.expanduser().resolve(strict=True)
    keys = args.key_folder.expanduser().resolve(strict=True)
    for directory in [folder, keys]:
        check(not any((p/'.git').is_file() or (p/'.git'/'HEAD').is_file() for p in (directory, *directory.parents)), 'Choose a location outside Git')
    archive, manifest, key = folder/ARCHIVE, folder/'manifest.json', keys/KEY
    if args.action == 'backup':
        check(folder.stat().st_dev != keys.stat().st_dev, 'Use separate volumes for archive and key')
        check(not any(p.exists() for p in (archive,manifest,key)), 'Choose fresh folders')
        check(re.fullmatch(r'ccarenv_[a-zA-Z0-9_-]+', args.environment or ''), 'Invalid Cloud ID')
        for dest, remote in [(archive,'private-jie'),(manifest,'private-jie'),(key,'recovery-jie')]:
            content = subprocess.check_output(['ssh','-T','-o','ForwardAgent=no','-o',
                'ProxyCommand=codex tcp-tunnel --environment-id %n','agent@'+args.environment,
                'cat /workspace/'+remote+'/'+dest.name])
            write_new(dest, content)
    data = verify(archive,json.loads(manifest.read_text()),key)
    if args.action == 'restore':
        check(args.output is not None, 'Specify --output with a new folder')
        output = args.output.expanduser().resolve()
        check(output.parent == folder and not output.exists(), 'Use a new folder inside the archive folder')
        output.mkdir(mode=0o700)
        for name, content in data.items():
            write_new(output/name, content)
    print('OK: 9 files, 22 unique products, all SHA-256 checks passed.')


if __name__ == '__main__':
    main()
