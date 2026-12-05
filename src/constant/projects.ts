import { z } from 'astro/zod'
import { githubHost, imgHost } from './config'

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  banner: z.url().optional(),
  url: z.url(),
  repo: z.url().optional(),
})

export type Project = z.infer<typeof projectSchema>
export type BannerProject = Project & { banner: string }

const projects: Project[] = [
  {
    name: 'Weibo-archiver',
    description: '将新浪微博导出存档备份的在线工具，趁号被夹没前未雨绸缪 😭',
    banner: `${imgHost}/weibo/cover.webp`,
    url: 'https://weibo-archiver.chilfish.top',
    repo: `${githubHost}/Weibo-archiver`,
  },
  {
    name: 'AnonTweet',
    description: '匿名浏览推特 / X 推文的阅读器，配套 Worker 聚合接口',
    banner: 'https://anon-tweet.chilfish.top/screenshots/pwa-home-wide.png',
    url: 'https://anon-tweet.chilfish.top',
    repo: `${githubHost}/anonTweet`,
  },
  {
    name: 'Tweets Viewer',
    description: '推特存档的阅读器',
    url: 'https://tweet.chilfish.top',
    repo: `${githubHost}/tweets-viewer`,
  },
  {
    name: 'replive-oyu',
    description: '西尾夕香 replive fanclub 存档',
    url: 'https://replive-oyu.chilfish.top',
    repo: `${githubHost}/replive-oyu`,
  },
  {
    name: 'NishioCalendar',
    description: '西尾夕香的活动日历（西尾文明暦）',
    url: 'https://nishio.chilfish.top',
    repo: `${githubHost}/NishioCalendar`,
  },
  {
    name: 'yumemita-stream-dashboard',
    description: '夢限大みゅーたいぷ 成员直播数据的可视化数据台',
    url: 'https://ymmt.chilfish.top',
    repo: `${githubHost}/yumemita-stream-dashboard`,
  },
  {
    name: 'bangdream-capture',
    description: 'BanG Dream! 截图搜寻器',
    url: 'https://bangdream-capture.chilfish.top',
    repo: `${githubHost}/bangdream-capture`,
  },
  {
    name: 'oshitabi',
    description: 'Oshitabi Cam 电子透卡',
    url: 'https://oshitabi.chilfish.top',
    repo: `${githubHost}/oshitabi`,
  },
  {
    name: 'youtube-chat-viewer',
    description: '存档并观看 YouTube 直播弹幕，连未开播的等待室聊天也能抓',
    url: 'https://youtube-chat-viewer.chill4fish.workers.dev',
  },
  {
    name: 'scripts-online',
    description: '在线工具箱，把零散的命令行脚本变成点按钮就能跑的 Web UI',
    url: 'https://scripts.chilfish.top',
  },
  {
    name: 'tweet-sdk',
    description: 'X (Twitter) 推文抓取与数据增强 SDK，平台无关核心 + Node 适配器 + CLI',
    url: `${githubHost}/tweet-sdk`,
  },
  {
    name: 'weibo-sdk',
    description: '用 TypeScript 读取微博公开数据的 SDK 与 CLI，支持归档、媒体下载与流式分页',
    url: 'https://weibo-sdk.chilfish.top',
    repo: `${githubHost}/weibo-sdk`,
  },
  {
    name: 'NCMconverter',
    description: '把网易云音乐的 .ncm 加密文件转成 mp3 / flac，保留元数据与封面',
    url: `${githubHost}/NCMconverter`,
  },
  {
    name: 'CameraSync',
    description: '用 USB-C 线把尼康相机的照片同步到 Android 手机，基于 rock3r/CameraSync 重写',
    url: `${githubHost}/CameraSync`,
  },
  {
    name: 'react-router-cossui',
    description: 'React Router v8 + coss-ui + Tailwind v4 的脚手架模板',
    url: `${githubHost}/react-router-cossui`,
  },
]

/** 构建期校验，数据结构错误直接让构建失败而不是悄悄上线 */
export const ProjectList: Project[] = z.array(projectSchema).parse(projects)

export const BannerProjects = ProjectList.filter(
  (project): project is BannerProject => project.banner !== undefined,
)
export const OtherProjects = ProjectList.filter(project => project.banner === undefined)
