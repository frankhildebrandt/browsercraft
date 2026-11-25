"""Resume a bounded YuE2 queue and publish validated, content-addressed MP3s."""
import argparse
import fcntl
import hashlib
import json
import os
import re
import subprocess
import time
from pathlib import Path
from tempfile import NamedTemporaryFile

from mcp import DEFAULT_APP, DEFAULT_CONNECTION, MusicMCP

MODEL = {'provider': 'yue2', 'synthesis': 'yue2/YuE2-3B-BF16.gguf'}
QUEUE_LIMIT = 5
ATTEMPTS = 3
MAX_DURATION = 180
SCENES = [
    ('Erstes Licht', 58, 'first light, tentative sparse melody, warm clear tones, gentle opening'),
    ('Aufbruch', 69, 'unhurried exploration, gentle walking pulse, spacious conversational phrases'),
    ('Stiller Winkel', 62, 'sheltered resting spot, intimate solo instrument, pauses between notes'),
    ('Weiter Blick', 75, 'overlook, widening soft harmonies, long phrases, restrained and spacious'),
    ('Wetterwechsel', 67, 'changing weather, recurring quiet motif, soft tension slowly resolving'),
    ('Nachts', 73, 'quiet starlight, low registers and delicate harmonics, little pulse'),
]


def arguments_for(biome, number, attempt, palette):
    subtitle, duration, scene = SCENES[number - 1]
    digest = hashlib.sha256(f'wuerfelwild-yue2-180:{biome}-{number:02d}:{attempt}'.encode()).digest()
    return {
        'title': f'Würfelwild · {biome} {number:02d} · {subtitle}' + (f' · Take {attempt}' if attempt > 1 else ''),
        'style': f'{palette}, {scene}, background game score, soft dynamics, instrumental, no vocals',
        'duration': min(duration, MAX_DURATION), 'seed': int.from_bytes(digest[:4], 'big'),
        'instrumental': True, 'lyrics': '[Instrumental]', 'variants': 1, 'model_selection': MODEL,
    }


def atomic_json(path, value, mode=0o600):
    with NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False) as temporary:
        json.dump(value, temporary, ensure_ascii=False, indent=2)
        temporary.write('\n')
        os.fchmod(temporary.fileno(), mode)
        name = temporary.name
    os.replace(name, path)


def read_catalog(folder):
    path = folder / 'catalog.json'
    return json.loads(path.read_text()) if path.is_file() else []


def publish(folder, number, song):
    chosen = song['params']
    if (not chosen.get('instrumental') or chosen.get('model_selection', {}).get('synthesis') != MODEL['synthesis']
            or song.get('output_kind') != 'audio' or song.get('audio_missing')):
        raise ValueError('Unexpected model, vocal mode, or audio result')
    if not song.get('path'):
        raise ValueError('Completed song has no audio file')
    source = Path(song['path'])
    if not source.is_file():
        raise ValueError('Completed song audio file is unavailable')
    folder.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(suffix='.mp3', dir=folder) as output:
        subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', source, '-vn',
                        '-af', 'loudnorm=I=-20:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '2',
                        '-t', str(MAX_DURATION - .15), '-codec:a', 'libmp3lame', '-q:a', '4', output.name],
                       check=True, timeout=180)
        metadata = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
                                            'stream=codec_name,channels:format=duration',
                                            '-of', 'json', output.name], text=True, timeout=30)
        probe = json.loads(metadata)
        duration = float(probe['format']['duration'])
        if (probe['streams'] != [{'codec_name': 'mp3', 'channels': 2}] or
                not 35 <= duration <= MAX_DURATION or Path(output.name).stat().st_size < 50_000):
            raise ValueError(f'Invalid stereo MP3 or duration: {duration:.1f} seconds')
        levels = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', output.name,
                                 '-af', 'volumedetect', '-f', 'null', '-'],
                                text=True, stderr=subprocess.PIPE, check=True, timeout=60).stderr
        mean = re.search(r'mean_volume: (-?\d+(?:\.\d+)?) dB', levels)
        if not mean or float(mean[1]) < -40:
            raise ValueError('MP3 is too quiet to publish')
        audio = Path(output.name).read_bytes()
        stem = f'{number:02d}-{hashlib.sha256(audio).hexdigest()[:16]}'
        final = folder / f'{stem}.mp3'
        if not final.is_file():
            # The catalog is published only after the whole MP3 is in place.
            with NamedTemporaryFile(dir=folder, delete=False) as complete:
                complete.write(audio)
                os.fchmod(complete.fileno(), 0o644)
            os.replace(complete.name, final)
        final.chmod(0o644)
    catalog = [entry for entry in read_catalog(folder) if entry['slot'] != number]
    catalog.append({'slot': number, 'id': stem, 'title': song['title'],
                    'duration': round(duration, 2), 'songId': song['id'], 'model': MODEL['synthesis']})
    atomic_json(folder / 'catalog.json', sorted(catalog, key=lambda entry: entry['slot']), mode=0o644)


def verify(output, slots, work):
    seen_audio = set()
    seen_songs = set()
    for biome in dict.fromkeys(biome for biome, _, _ in slots):
        folder = output / biome
        catalog = read_catalog(folder)
        if [track['slot'] for track in catalog] != list(range(1, 7)):
            raise ValueError(f'{biome}: expected six catalog slots')
        for track in catalog:
            slot = f'{biome}-{track["slot"]:02d}'
            audio = (folder / f'{track["id"]}.mp3').read_bytes()
            digest = hashlib.sha256(audio).hexdigest()[:16]
            if (track['id'] != f'{track["slot"]:02d}-{digest}' or digest in seen_audio
                    or track['songId'] in seen_songs or track['songId'] != work[slot]['song']
                    or track['model'] != MODEL['synthesis'] or not 35 <= track['duration'] <= MAX_DURATION):
                raise ValueError(f'{slot}: invalid or duplicate soundtrack entry')
            seen_audio.add(digest)
            seen_songs.add(track['songId'])


def resolve_song(mcp, args):
    # A missing acknowledgement may still have queued a song. Check its unique
    # title and seed before submitting again.
    matches = mcp.call('list_songs', {'q': args['title'], 'limit': 20})
    results = matches.get('songs', matches.get('items', []))
    for song in results:
        if song['title'] == args['title'] and song['seed'] == args['seed']:
            return song['id']
    return mcp.call('generate_music', args)['ids'][0]


def run_batch(mcp, output, journal, work, slots):
    queue = mcp.call('get_context', {'sections': ['queue']})['queue']
    if not queue.get('ready'):
        raise RuntimeError('Music Generator queue is unavailable')
    for biome, number, _ in slots:
        slot = f'{biome}-{number:02d}'
        item = work.get(slot)
        if not item or item['status'] not in ('queued', 'running'):
            continue
        song = mcp.call('get_song', {'id': item['song']})
        status = song['status']
        if status == 'done':
            try:
                publish(output / biome, number, song)
            except (ValueError, subprocess.SubprocessError) as error:
                status = 'error'
                print(f'{slot} rejected: {error}', flush=True)
            else:
                print(f'{slot} published', flush=True)
        if status != item['status']:
            item['status'] = status
            atomic_json(journal, work)
            if status in ('error', 'cancelled'):
                print(f'{slot} {status} on attempt {item["attempt"]}', flush=True)
    reserve = max(0, QUEUE_LIMIT - int(queue.get('queued', 0)) - int(bool(queue.get('active'))))
    for biome, number, palette in slots:
        if not reserve:
            break
        slot = f'{biome}-{number:02d}'
        item = work.get(slot)
        if item and (item['status'] not in ('error', 'cancelled') or item['attempt'] >= ATTEMPTS):
            continue
        attempt = item['attempt'] + 1 if item else 1
        song = resolve_song(mcp, arguments_for(biome, number, attempt, palette))
        work[slot] = {'attempt': attempt, 'song': song, 'status': 'queued'}
        atomic_json(journal, work)
        print(f'{slot} queued: {song}', flush=True)
        reserve -= 1
    return sum(item['status'] == 'done' for item in work.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=Path('.soundtrack'))
    parser.add_argument('--connection', type=Path, default=DEFAULT_CONNECTION)
    parser.add_argument('--app', type=Path, default=DEFAULT_APP)
    parser.add_argument('--interval', type=float, default=25)
    parser.add_argument('--once', action='store_true')
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    with (options.output / 'generation.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return generate(options)


def generate(options):
    journal = options.output / 'generation.json'
    work = json.loads(journal.read_text()) if journal.exists() else {}
    atomic_json(journal, work)
    palettes = json.loads(Path(__file__).with_name('biomes.json').read_text())
    # Round robin provides an initial score for each biome early.
    biome_order = list(dict.fromkeys(['alpen', 'temperate', 'mondseen', 'wurzelwildnis', 'suedsee', *palettes]))
    slots = [(biome, number, palettes[biome]) for number in range(1, 7) for biome in biome_order]
    previous = -1
    while True:
        try:
            with MusicMCP(options.app, options.connection) as mcp:
                completed = run_batch(mcp, options.output, journal, work, slots)
                if completed != previous:
                    print(f'{completed}/{len(slots)} tracks published', flush=True)
                    previous = completed
                exhausted = sum(item['attempt'] >= ATTEMPTS and item['status'] in ('error', 'cancelled')
                                for item in work.values())
                if completed + exhausted == len(slots):
                    if exhausted:
                        return 1
                    verify(options.output, slots, work)
                    print(f'{completed} distinct tracks verified', flush=True)
                    return 0
        except (OSError, RuntimeError, ValueError) as error:
            print(f'Music pipeline will retry: {error}', flush=True)
            if options.once:
                return 1
        if options.once:
            return 0
        time.sleep(max(5, options.interval))


if __name__ == '__main__':
    raise SystemExit(main())
