"""Cancel only active Browsercraft songs once the session's cutoff approaches."""
import argparse
from datetime import datetime
import subprocess
import time

from mcp import DEFAULT_APP, DEFAULT_CONNECTION, MusicMCP


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cutoff', type=datetime.fromisoformat)
    parser.add_argument('--launch-label')
    args = parser.parse_args()
    if args.cutoff.tzinfo is None:
        parser.error('cutoff must include a UTC offset')
    start = args.cutoff.timestamp() - 120
    while (remaining := start - time.time()) > 0:
        time.sleep(min(30, remaining))
    while True:
        try:
            with MusicMCP(DEFAULT_APP, DEFAULT_CONNECTION) as mcp:
                queue = mcp.call('get_context', {'sections': ['queue']})['queue']
                jobs = [job for job in queue['jobs'] if job.get('title', '').startswith('Browsercraft · ')]
                if not jobs and time.time() >= args.cutoff.timestamp():
                    print('Browsercraft queue cleared', flush=True)
                    if args.launch_label:
                        subprocess.run(['/bin/launchctl', 'remove', args.launch_label], check=True)
                    return
                for job in reversed(jobs):
                    mcp.call('cancel_job', {'target': 'song', 'id': job['id']})
        except (OSError, RuntimeError, ValueError) as error:
            print(f'Cancellation retry: {error}', flush=True)
        time.sleep(3)


if __name__ == '__main__':
    main()
