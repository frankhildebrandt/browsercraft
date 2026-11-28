"""Export the selected biome tracks and their recorded generation settings to a soundtrack checkout."""
import argparse
import hashlib
import json
import re
import sqlite3
from pathlib import Path

from mcp import DEFAULT_CONNECTION


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def generation_record(db, track):
    """Read only the selected song and fields intended for publication."""
    song = db.execute('SELECT created_at, caption, params, result_meta FROM songs WHERE id = ?',
                      (track['songId'],)).fetchone()
    if song is None:
        raise ValueError(f"Missing generation record for {track['songId']}")
    params = json.loads(song['params'])
    result = json.loads(song['result_meta'])
    profile = params['generation_profile']
    if params['model_selection']['synthesis'] != track['model'] or result['audio_provenance']['reference_audio']:
        raise ValueError(f"Review model or reference audio for {track['id']}")
    return {
        'createdAt': song['created_at'], 'caption': song['caption'],
        'parameters': {key: params[key] for key in (
            'style', 'prompt', 'lyrics', 'instrumental', 'seed', 'duration', 'variants',
            'inference_steps', 'bpm', 'keyscale', 'timesignature', 'lm_temperature', 'vocal_language',
            'keep_caption') if key in params},
        'model': {key: profile[key] for key in ('provider', 'model_revision', 'runtime', 'runtime_revision')},
        'modelFiles': [{'file': item['file'], 'sha256': item['sha256'],
                        'source': {k: item['source'][k] for k in ('repository', 'revision', 'path')}}
                       for item in profile['files']],
        'render': {key: result[key] for key in ('seed', 'lm_seed', 'effective_inference_steps',
                                                'backend', 'output_format', 'sample_rate', 'channels') if key in result},
        'referenceAudio': False,
    }


def export_biome(source, target, db):
    catalog = json.loads((source / 'catalog.json').read_text())
    if [track['slot'] for track in catalog] != list(range(1, 7)):
        raise ValueError(f'{source.name}: expected six selected tracks in slot order')
    target.mkdir(parents=True, exist_ok=True)
    for track in catalog:
        slot = track['slot']
        stem = track['id']
        if not isinstance(stem, str) or not re.fullmatch(rf'{slot:02d}-[0-9a-f]{{16}}', stem):
            raise ValueError(f'{source.name}: invalid track ID')
        file = stem + '.mp3'
        audio = (source / file).read_bytes()
        digest = hashlib.sha256(audio).hexdigest()
        if stem != f'{slot:02d}-{digest[:16]}':
            raise ValueError(f'{file}: MP3 checksum mismatch')
        record = generation_record(db, track)
        (target / file).write_bytes(audio)
        write_json(target / (stem + '.json'), {
            'biome': source.name, **track, 'file': file, 'sha256': digest,
            'generation': record, 'license': 'CC-BY-4.0',
        })
    write_json(target / 'catalog.json', [{k: t[k] for k in ('slot', 'id', 'title', 'duration')} for t in catalog])
    return len(catalog)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, help='Soundtrack repository checkout')
    parser.add_argument('--source', type=Path, default=Path('.soundtrack'))
    parser.add_argument('--database', type=Path, default=DEFAULT_CONNECTION.with_name('music.db'))
    args = parser.parse_args()
    biomes = json.loads(Path(__file__).with_name('biomes.json').read_text())
    if args.source.resolve() == args.destination.resolve():
        parser.error('The source and destination must be different directories')
    with sqlite3.connect(args.database.resolve().as_uri() + '?mode=ro', uri=True) as db:
        db.row_factory = sqlite3.Row
        count = sum(export_biome(args.source / biome, args.destination / biome, db) for biome in biomes)
    print(f'Exported {count} tracks across {len(biomes)} biomes.')


if __name__ == '__main__':
    main()
