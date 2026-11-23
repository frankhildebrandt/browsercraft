import type { Connect, Avatar } from '../src/multiplayer/protocol'

/** Only resumptions can follow an account to its new island after an old island is retired. */
export function followSavedIsland(request: Connect, hasIsland: (code: string) => boolean,
  profile?: { code: string; avatar: Avatar }, startCode?: string): Connect {
  if (request.type !== 'join' || !request.resume || hasIsland(request.code)) return request
  const code = profile && hasIsland(profile.code) ? profile.code : startCode
  return code ? { ...request, code, avatar: profile?.avatar ?? request.avatar, resume: undefined } : request
}
