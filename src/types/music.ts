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
  al: {
    id: number
    name: string
    picUrl: string
    /** 320px 封面，用于卡片与封面墙 */
    picUrlMedium: string
    /** 640px 封面，用于头条大图 */
    picUrlLarge: string
  }

  /**
   * 时长，单位：毫秒
   */
  dt: number
}

export interface SongRecord extends Song {
  playCount?: number
  score?: number
}

export type NCMType = 'weekly' | 'likes'
