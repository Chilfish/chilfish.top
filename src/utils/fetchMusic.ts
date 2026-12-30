import type { Song, SongRecord } from '~/types'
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

interface RecordItem {
  playCount: number
  score: number
  song: Song
}

interface RecordData {
  weekData: RecordItem[]
  allData: RecordItem[]
  code: number
}

interface TrackListData {
  songs: Song[]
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
  return `${toHttps(url)}?param=${COVER_SIZES[size]}`
}

function parseSong(song: Song): Song {
  return {
    id: song.id,
    name: song.name,
    ar: song.ar.map(({ id, name }) => ({ id, name })),
    al: {
      id: song.al.id,
      name: song.al.name,
      picUrl: coverUrl(song.al.picUrl, 'small'),
      picUrlMedium: coverUrl(song.al.picUrl, 'medium'),
      picUrlLarge: coverUrl(song.al.picUrl, 'large'),
    },
    dt: song.dt,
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

  const payload = await request<{ data: RecordData | null }>(
    `/user/record?uid=${NCM_UID}&type=1`,
  )

  const weekData = payload?.data?.weekData
  if (!Array.isArray(weekData))
    return []

  return weekData.slice(0, RANK_LIMIT).map(({ song, playCount, score }) => ({
    ...parseSong(song),
    playCount: playCount ?? 0,
    score,
  }))
}

export async function musicLikes(): Promise<SongRecord[]> {
  if (!NCM_API)
    return []

  const payload = await request<{ data: TrackListData | null }>(
    `/playlist/track/all?id=${LIKED_PLAYLIST_ID}&limit=${RANK_LIMIT}`,
  )

  const songs = payload?.data?.songs
  if (!Array.isArray(songs))
    return []

  return songs.map(parseSong)
}
