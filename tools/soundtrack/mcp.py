"""Speak MCP to the desktop app through its authenticated, loopback-only bridge."""
import json
import select
import subprocess
from pathlib import Path

DEFAULT_APP = Path('/Applications/Music Generator.app/Contents/MacOS/music-generator')
DEFAULT_CONNECTION = Path.home() / ('Library/Containers/de.alphatester.music-generator/Data/'
                                    'Library/Application Support/de.alphatester.music-generator/mcp.json')


class MusicMCP:
    def __init__(self, executable, connection):
        self.executable = executable
        self.connection = connection
        self.ident = 0

    def __enter__(self):
        self.process = subprocess.Popen([self.executable, '--mcp-stdio', self.connection],
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        try:
            self.request('initialize', {
                'protocolVersion': '2025-03-26', 'capabilities': {},
                'clientInfo': {'name': 'Wuerfelwild soundtrack', 'version': '1'},
            })
            self.send('notifications/initialized')
            return self
        except Exception:
            self.__exit__()
            raise

    def __exit__(self, *_):
        self.process.stdin.close()
        try:
            self.process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()

    def send(self, method, params=None, ident=None):
        data = {'jsonrpc': '2.0', 'method': method}
        if params is not None:
            data['params'] = params
        if ident is not None:
            data['id'] = ident
        self.process.stdin.write(json.dumps(data) + '\n')
        self.process.stdin.flush()

    def request(self, method, params):
        self.ident += 1
        self.send(method, params, self.ident)
        if not select.select([self.process.stdout], [], [], 20)[0]:
            raise TimeoutError(f'No reply to {method}')
        line = self.process.stdout.readline()
        if not line:
            raise ConnectionError('Music Generator bridge closed without a reply')
        response = json.loads(line)
        if response.get('id') != self.ident:
            raise ConnectionError('Unexpected Music Generator reply')
        if 'error' in response:
            raise RuntimeError(response['error'].get('message', 'MCP request failed'))
        return response['result']

    def call(self, name, arguments):
        reply = self.request('tools/call', {'name': name, 'arguments': arguments})
        body, = reply['content']
        if reply.get('isError'):
            raise RuntimeError(f'{name}: {body["text"]}')
        structured = reply.get('structuredContent')
        return structured.get('result', structured) if structured else json.loads(body['text'])
