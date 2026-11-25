export interface RoomPublication {
  type: 'welcome' | 'state'
  code: string
  revision: number
}

export interface GameConnection {
  readonly open: boolean
  send(text: string, publication?: RoomPublication): void
  close(code: number, reason?: string): void
  onMessage(handler: (text: string) => void): void
  onClose(handler: () => void): void
}

export const MAX_CLIENT_MESSAGE = 4096
export const MAX_CLIENTS = 64
export const MAX_PENDING_BYTES = 4 * 1024 * 1024

export type Admission<Identity> = { identity?: Identity } | { status: 401 | 503 }
export interface GameEndpoint<Identity> {
  admit(cookie: string | undefined): Promise<Admission<Identity>>
  connect(connection: GameConnection, cookie: string | undefined, identity: Identity | undefined): void
  stopping(): boolean
}
