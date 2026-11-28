"""Resume a bounded YuE2 queue and publish validated, content-addressed MP3s."""
import argparse
import fcntl
import hashlib
import json
import os
import re
import subprocess
import time
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile

from mcp import DEFAULT_APP, DEFAULT_CONNECTION, MusicMCP

MODEL = {'provider': 'yue2', 'synthesis': 'yue2/YuE2-3B-BF16.gguf'}
QUEUE_LIMIT = 5
ATTEMPTS = 6
MAX_DURATION = 360
# Allow for MP3 encoder delay without cutting the musical ending during export.
REQUESTED_DURATION = MAX_DURATION - .2
SCENES = [
    ('Erstes Licht', 0, 1, 'dawn, an ascending motif in open intervals, gentle answering phrases, bright resolved cadence'),
    ('Aufbruch', 1, 2, 'island arrival, travelling motif in a light 6/8 pulse, two contrasting phrases and a firm landing'),
    ('Stiller Winkel', 2, 0, 'return to the safe start point, short familiar motif, quiet call and response with breathing space'),
    ('Weiter Blick', 1, 0, 'achievement, a clear rising fanfare developed into a celebratory chamber theme with a decisive cadence'),
    ('Wetterwechsel', 2, 1, 'change of weather, shifting syncopation, unstable harmony opening into a settled closing phrase'),
    ('Nachts', 0, 2, 'nightfall, unmetered descending motif, restrained dynamics, a quiet last note with a natural tail'),
]


def arguments_for(biome, number, attempt, palette):
    subtitle, lead, accompaniment, scene = SCENES[number - 1]
    mood, first, second, third, landscape = palette.split(', ', 4)
    instruments = (first, second, third)
    arrangement = f'{instruments[lead]} carries the theme, {instruments[accompaniment]} accompanies'
    digest = hashlib.sha256(f'wuerfelwild-yue2-cues-v2:{biome}-{number:02d}:{attempt}'.encode()).digest()
    return {
        'title': f'Browsercraft · {biome} {number:02d} · {subtitle} · Neufassung {attempt}',
        'style': (f'{mood.removesuffix(" ambient")}, {landscape}, {arrangement}, {scene}, '
                  'self-contained instrumental game cue, let the musical form determine the length, '
                  'resolve the final phrase before the time limit and let the instruments decay naturally, no vocals'),
        'duration': REQUESTED_DURATION, 'seed': int.from_bytes(digest[:4], 'big'),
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


def publish(folder, number, song, source):
    chosen = song['params']
    if (not chosen.get('instrumental') or chosen.get('model_selection', {}).get('synthesis') != MODEL['synthesis']
            or song.get('output_kind') != 'audio' or song.get('audio_missing')):
        raise ValueError('Unexpected model, vocal mode, or audio result')
    if not source.is_file():
        raise ValueError('Completed song audio file is unavailable')
    folder.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(suffix='.mp3', dir=folder) as output:
        subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', source, '-vn',
                        '-af', 'loudnorm=I=-20:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '2',
                        '-codec:a', 'libmp3lame', '-q:a', '4', output.name],
                       check=True, timeout=180)
        metadata = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
                                            'stream=codec_name,channels:format=duration',
                                            '-of', 'json', output.name], text=True, timeout=30)
        probe = json.loads(metadata)
        duration = float(probe['format']['duration'])
        if (probe['streams'] != [{'codec_name': 'mp3', 'channels': 2}] or
                not 0 < duration <= MAX_DURATION):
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
    expected = {}
    for biome, number, _ in slots:
        expected.setdefault(biome, []).append(number)
    for biome, numbers in expected.items():
        folder = output / biome
        catalog = read_catalog(folder)
        if len(numbers) < len(SCENES):
            catalog = [track for track in catalog if track['slot'] in numbers]
        if [track['slot'] for track in catalog] != sorted(numbers):
            raise ValueError(f'{biome}: missing or duplicate catalog slots')
        for track in catalog:
            slot = f'{biome}-{track["slot"]:02d}'
            audio = (folder / f'{track["id"]}.mp3').read_bytes()
            digest = hashlib.sha256(audio).hexdigest()[:16]
            if (track['id'] != f'{track["slot"]:02d}-{digest}' or digest in seen_audio
                    or track['songId'] in seen_songs or track['songId'] != work[slot]['song']
                    or track['model'] != MODEL['synthesis'] or not 0 < track['duration'] <= MAX_DURATION):
                raise ValueError(f'{slot}: invalid or duplicate soundtrack entry')
            seen_audio.add(digest)
            seen_songs.add(track['songId'])


def resolve_song(mcp, args, admission_end):
    # A missing acknowledgement may still have queued a song. Check its unique
    # title and seed before submitting again.
    matches = mcp.call('list_songs', {'q': args['title'], 'limit': 20})
    results = matches.get('songs', matches.get('items', []))
    for song in results:
        if song['title'] == args['title'] and song['seed'] == args['seed']:
            return song['id']
    if time.time() >= admission_end:
        return None
    return mcp.call('generate_music', args)['ids'][0]


def run_batch(mcp, output, journal, work, slots, admission_end):
    queue = mcp.call('get_context', {'sections': ['queue']})['queue']
    if not queue.get('ready'):
        raise RuntimeError('Music Generator queue is unavailable')
    for biome, number, _ in slots:
        slot = f'{biome}-{number:02d}'
        item = work.get(slot)
        if not item or item['status'] not in ('queued', 'running', 'export'):
            continue
        song = mcp.call('get_song', {'id': item['song']})
        status = song['status']
        if status == 'done':
            status = 'export'
            source = output / 'source' / f'{song["id"]}.mp3'
            if source.is_file():
                try:
                    publish(output / biome, number, song, source)
                except (OSError, RuntimeError, ValueError, subprocess.SubprocessError) as error:
                    print(f'{slot} export pending: {error}', flush=True)
                else:
                    status = 'done'
                    print(f'{slot} published', flush=True)
        if status != item['status']:
            item['status'] = status
            atomic_json(journal, work)
            if status == 'export':
                print(f'{slot} ready for native MP3 export: {item["song"]}', flush=True)
            if status in ('error', 'cancelled'):
                print(f'{slot} {status} on attempt {item["attempt"]}', flush=True)
    reserve = max(0, QUEUE_LIMIT - int(queue.get('queued', 0)) - int(bool(queue.get('active'))))
    for biome, number, palette in slots:
        if not reserve or time.time() >= admission_end:
            break
        slot = f'{biome}-{number:02d}'
        item = work.get(slot)
        if item and (item['status'] not in ('error', 'cancelled') or item['attempt'] >= ATTEMPTS):
            continue
        attempt = item['attempt'] + 1 if item else 1
        song = resolve_song(mcp, arguments_for(biome, number, attempt, palette), admission_end)
        if song is None:
            break
        work[slot] = {'attempt': attempt, 'song': song, 'status': 'queued'}
        atomic_json(journal, work)
        print(f'{slot} queued: {song}', flush=True)
        reserve -= 1
    return sum(work.get(f'{biome}-{number:02d}', {}).get('status') == 'done' for biome, number, _ in slots)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=Path('.soundtrack'))
    parser.add_argument('--connection', type=Path, default=DEFAULT_CONNECTION)
    parser.add_argument('--app', type=Path, default=DEFAULT_APP)
    parser.add_argument('--interval', type=float, default=25)
    parser.add_argument('--once', action='store_true')
    parser.add_argument('--slot', action='append', help='Limit generation to a biome and track slot, e.g. vulkan-03')
    parser.add_argument('--cutoff', type=datetime.fromisoformat, required=True)
    options = parser.parse_args()
    if options.cutoff.tzinfo is None:
        parser.error('cutoff must include a UTC offset')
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
    if options.slot:
        by_slot = {f'{biome}-{number:02d}': (biome, number, palette) for biome, number, palette in slots}
        invalid = set(options.slot) - by_slot.keys()
        if invalid:
            raise ValueError(f'Unknown soundtrack slots: {", ".join(sorted(invalid))}')
        slots = [by_slot[slot] for slot in dict.fromkeys(options.slot)]
    previous = -1
    cutoff = options.cutoff.timestamp()
    while time.time() < cutoff:
        try:
            with MusicMCP(options.app, options.connection) as mcp:
                completed = run_batch(mcp, options.output, journal, work, slots, cutoff - 180)
                if completed != previous:
                    print(f'{completed}/{len(slots)} tracks published', flush=True)
                    previous = completed
                if completed == len(slots):
                    verify(options.output, slots, work)
                    print(f'{completed} distinct tracks verified', flush=True)
                    return 0
        except (OSError, RuntimeError, ValueError) as error:
            print(f'Music pipeline will retry: {error}', flush=True)
            if options.once:
                return 1
        if options.once:
            return 0
        time.sleep(max(0, min(cutoff - time.time(), max(5, options.interval))))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
