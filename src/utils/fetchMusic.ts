import type { PlaylistSummary, RecordSummary, RecordSummaryItem, Song, SongRecord } from '~/types'
import { NCM_API, NCM_UID } from 'astro:env/server'
import { ofetch } from 'ofetch'

const REQUEST_TIMEOUT = 8000
const RANK_LIMIT = 20
/** 我喜欢的音乐歌单 id */
const LIKED_PLAYLIST_ID = 2648568306
const COVER_SIZES = {
  small: '128y128',
  medium: '320y320',
  large: '640y640',
} as const

interface Envelope<T> {
  status: number
  data: T
}

interface RawAlbum {
  id: number
  name: string
  picUrl?: string
  picUrlSmall?: string
  picUrlMedium?: string
  picUrlLarge?: string
}

interface RawSong extends Omit<Song, 'al'> {
  al: RawAlbum
}

interface RecordItem {
  playCount?: number
  score?: number
  song?: RawSong
}

interface RecordData {
  code: number
  weekData?: RecordItem[]
  allData?: RecordItem[]
}

interface TrackListData {
  code: number
  playlist?: RawPlaylist
  songs?: RawSong[]
}

interface RawPlaylist {
  id?: number
  name?: string
  coverImgUrl?: string
  coverImgUrlSmall?: string
  coverImgUrlMedium?: string
  coverImgUrlLarge?: string
  description?: string
  trackCount?: number
  playCount?: number
  subscribedCount?: number
  updateTime?: number
  createTime?: number
  tags?: string[]
  creator?: {
    userId?: number
    nickname?: string
    avatarUrl?: string
  }
}

interface RawSummaryItem {
  id?: number
  name?: string
  playCount?: number
  songCount?: number
  picUrl?: string
}

interface RawSummary {
  songCount?: number
  totalPlayCount?: number
  totalDurationMs?: number
  topArtists?: RawSummaryItem[]
  topAlbums?: RawSummaryItem[]
}

interface TrendsData {
  code: number
  week?: RawSummary
  all?: RawSummary
}

export interface MusicLikes {
  records: SongRecord[]
  playlist: PlaylistSummary | null
}

export interface MusicTrends {
  week: RecordSummary | null
}

const client = ofetch.create({
  baseURL: NCM_API,
  timeout: REQUEST_TIMEOUT,
})

/** 网易云返回的封面是 http，统一升级为 https，否则 https 页面会被当作混合内容拦截 */
function toHttps(url: string): string {
  return url.replace(/^http:\/\//, 'https://')
}

function coverUrl(url: string, size: keyof typeof COVER_SIZES): string {
  const base = toHttps(url)
  return `${base}${base.includes('?')
    ? '&'
    : '?'}param=${COVER_SIZES[size]}`
}

function resolveCover(raw: string | undefined, fallback: string | undefined, size: keyof typeof COVER_SIZES): string {
  if (raw)
    return toHttps(raw)
  return fallback
    ? coverUrl(fallback, size)
    : ''
}

function parseAlbum(album: RawAlbum): Song['al'] {
  const picUrl = toHttps(album.picUrl ?? '')
  return {
    id: album.id,
    name: album.name,
    picUrl,
    picUrlSmall: resolveCover(album.picUrlSmall, picUrl, 'small'),
    picUrlMedium: resolveCover(album.picUrlMedium, picUrl, 'medium'),
    picUrlLarge: resolveCover(album.picUrlLarge, picUrl, 'large'),
  }
}

function parseSong(song: RawSong): Song {
  return {
    id: song.id,
    name: song.name,
    ar: song.ar.map(({ id, name }) => ({ id, name })),
    al: parseAlbum(song.al),
    dt: song.dt,
  }
}

function parsePlaylist(raw: RawPlaylist | undefined): PlaylistSummary | null {
  if (!raw?.id || !raw.name)
    return null

  const coverImgUrl = toHttps(raw.coverImgUrl ?? '')
  return {
    id: raw.id,
    name: raw.name,
    coverImgUrl,
    coverImgUrlSmall: resolveCover(raw.coverImgUrlSmall, coverImgUrl, 'small'),
    coverImgUrlMedium: resolveCover(raw.coverImgUrlMedium, coverImgUrl, 'medium'),
    coverImgUrlLarge: resolveCover(raw.coverImgUrlLarge, coverImgUrl, 'large'),
    description: raw.description,
    trackCount: raw.trackCount ?? 0,
    playCount: raw.playCount ?? 0,
    subscribedCount: raw.subscribedCount,
    updateTime: raw.updateTime,
    createTime: raw.createTime,
    tags: raw.tags ?? [],
    creator: raw.creator?.nickname
      ? {
          userId: raw.creator.userId ?? 0,
          nickname: raw.creator.nickname,
          avatarUrl: raw.creator.avatarUrl
            ? toHttps(raw.creator.avatarUrl)
            : undefined,
        }
      : undefined,
  }
}

function parseSummaryItem(item: RawSummaryItem): RecordSummaryItem | null {
  if (item.id === undefined || !item.name)
    return null
  return {
    id: item.id,
    name: item.name,
    playCount: item.playCount ?? 0,
    songCount: item.songCount ?? 0,
    picUrl: item.picUrl
      ? toHttps(item.picUrl)
      : undefined,
  }
}

function parseSummary(raw: RawSummary | undefined, type: RecordSummary['type']): RecordSummary | null {
  if (!raw)
    return null
  const items = (list?: RawSummaryItem[]): RecordSummaryItem[] =>
    (Array.isArray(list)
      ? list
      : [])
      .map(parseSummaryItem)
      .filter((item): item is RecordSummaryItem => item !== null)

  return {
    type,
    songCount: raw.songCount ?? 0,
    totalPlayCount: raw.totalPlayCount ?? 0,
    totalDurationMs: raw.totalDurationMs ?? 0,
    topArtists: items(raw.topArtists),
    topAlbums: items(raw.topAlbums),
  }
}

/** 失败时返回 null，调用方退回空列表，避免把异常抛进页面渲染 */
async function request<T>(path: string): Promise<T | null> {
  try {
    return await client<T>(path)
  }
  catch (error) {
    console.warn(`[music] 请求网易云接口失败：${path}`, error)
    return null
  }
}

export async function musicRank(): Promise<SongRecord[]> {
  if (!NCM_API)
    return []

  const payload = await request<Envelope<RecordData>>(
    `/user/record?uid=${NCM_UID}&type=1`,
  )

  const weekData = payload?.data?.weekData
  if (!Array.isArray(weekData))
    return []

  return weekData
    .filter((item): item is RecordItem & { song: RawSong } => !!item.song)
    .slice(0, RANK_LIMIT)
    .map(({ song, playCount, score }) => ({
      ...parseSong(song),
      playCount: playCount ?? 0,
      score,
    }))
}

/** 最近一周的聚合统计；上游「全部时间」口径不准，不展示 */
export async function musicTrends(): Promise<MusicTrends> {
  if (!NCM_API)
    return { week: null }

  const payload = await request<Envelope<TrendsData>>(
    `/user/record/trends?uid=${NCM_UID}`,
  )

  return {
    week: parseSummary(payload?.data?.week, 'week'),
  }
}

export async function musicLikes(): Promise<MusicLikes> {
  if (!NCM_API)
    return { records: [], playlist: null }

  const payload = await request<Envelope<TrackListData>>(
    `/playlist/track/all?id=${LIKED_PLAYLIST_ID}&limit=${RANK_LIMIT}`,
  )

  const songs = payload?.data?.songs
  const playlist = parsePlaylist(payload?.data?.playlist)
  if (Array.isArray(songs)) {
    return {
      records: songs.map(parseSong),
      playlist,
    }
  }

  // track/all 偶尔会被上游风控（-462），退回到不带曲目详情的歌单元信息，封面墙由歌单封面兜底
  const detail = await request<Envelope<{ playlist?: RawPlaylist }>>(
    `/playlist/detail?id=${LIKED_PLAYLIST_ID}`,
  )
  return {
    records: [],
    playlist: playlist ?? parsePlaylist(detail?.data?.playlist),
  }
}
