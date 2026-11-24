declare const __CLIENT_VERSION__: string
declare const __MEDIA_PATH__: string

export const CLIENT_VERSION = __CLIENT_VERSION__
export const MEDIA_PATH = __MEDIA_PATH__
export const mediaUrl = (path: string) => import.meta.env.BASE_URL + MEDIA_PATH + path
