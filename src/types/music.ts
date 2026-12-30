export interface SongAlbum {
  id: number
  name: string
  /** 原图，https */
  picUrl: string
  picUrlSmall: string
  /** 320px 封面，用于卡片与封面墙 */
  picUrlMedium: string
  /** 640px 封面，用于头条大图 */
  picUrlLarge: string
}

export interface Song {
  id: number
  name: string

  /**
   * 歌手
   */
  ar: {
    id: number
    name: string
  }[]

  /**
   * 专辑
   */
  al: SongAlbum

  /**
   * 时长，单位：毫秒
   */
  dt: number
}

export interface SongRecord extends Song {
  playCount?: number
  score?: number
}

/** 播放记录聚合出的歌曲 / 歌手 / 专辑条目 */
export interface RecordSummaryItem {
  id: number
  name: string
  playCount: number
  songCount: number
  picUrl?: string
}

/** `/user/record/trends` 的区间统计 */
export interface RecordSummary {
  type: 'week' | 'all'
  songCount: number
  totalPlayCount: number
  /** 按 `dt × playCount` 估算的总收听时长，毫秒 */
  totalDurationMs: number
  topArtists: RecordSummaryItem[]
  topAlbums: RecordSummaryItem[]
}

export interface PlaylistSummary {
  id: number
  name: string
  coverImgUrl: string
  coverImgUrlSmall: string
  coverImgUrlMedium: string
  coverImgUrlLarge: string
  description?: string
  trackCount: number
  playCount: number
  subscribedCount?: number
  updateTime?: number
  createTime?: number
  tags: string[]
  creator?: {
    userId: number
    nickname: string
    avatarUrl?: string
  }
}

export type NCMType = 'weekly' | 'likes'
