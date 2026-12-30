import { githubHost } from './config'
import { ProjectList } from './projects'

export * from './config'
export * from './events'
export * from './projects'

/** 赞助对应的项目；按名字从项目表取，缺条目时退化为空链接而不是抛错 */
function sponsorProject(name: string): Sponsor['project'] {
  const project = ProjectList.find(item => item.name === name)

  if (!project) {
    console.warn(`[constant] SponsorList 引用了不存在的项目：${name}`)
    return { name, url: githubHost }
  }

  return { name: project.name, url: project.url }
}

const weibo = sponsorProject('Weibo-archiver')

export interface Sponsor {
  id: number
  name: string
  /** ISO 8601，精确到分钟，便于排序与格式化 */
  time: string
  amount: number
  message: string
  reply: string
  project: {
    name: string
    url: string
  }
}

export const SponsorList = ([
  {
    id: 0,
    name: 'SaraKale',
    time: '2024-01-14T10:07',
    amount: 50.00,
    message: '非常感谢您开发了方便的好工具~！',
    reply: '感谢你的支持😇',
    project: weibo,
  },
  {
    id: 1,
    name: '匿名',
    time: '2024-02-28T16:56',
    amount: 20.00,
    message: '感谢你！如果能用 index.html 直接查看就更好了。',
    reply: '现在能直接访问 weibo.chilfish.top 来查看了🥳，感谢你的支持',
    project: weibo,
  },
  {
    id: 2,
    name: '匿名',
    time: '2024-04-04T11:10',
    amount: 6.00,
    message: '软件做得很好！谢谢！',
    reply: '感谢你的支持',
    project: weibo,
  },
  {
    id: 3,
    name: '不动点明王',
    time: '2024-06-08T11:59',
    message: '感谢',
    reply: '谢谢你~',
    amount: 6.00,
    project: weibo,
  },
  {
    id: 4,
    name: '匿名',
    time: '2024-08-04T02:03',
    message: '感谢，很好的工具！开发辛苦了',
    amount: 10.00,
    reply: '',
    project: weibo,
  },
  {
    id: 5,
    name: 'M.R.',
    time: '2024-11-21T09:57',
    message: '感谢开发，再接再厉！',
    amount: 10.00,
    reply: '',
    project: weibo,
  },
  {
    id: 6,
    name: '远去之蓝',
    time: '2025-02-08T23:44',
    message: '非常好的项目，使我能保存微博。如果断网也能看到就好了',
    amount: 50.00,
    reply: '',
    project: weibo,
  },
  {
    id: 7,
    name: '醒酒器',
    time: '2025-02-15T15:19',
    message: '感谢开发工具，可以请教您刷新没有显示插件页面的问题吗',
    amount: 71.00,
    reply: '',
    project: weibo,
  },
  {
    id: 8,
    name: '匿名',
    time: '2025-05-09T03:06',
    message: '',
    amount: 25.00,
    reply: '',
    project: weibo,
  },
  {
    id: 9,
    name: '匿名',
    time: '2025-05-22T11:54',
    message: '',
    amount: 57.00,
    reply: '',
    project: weibo,
  },
  {
    id: 10,
    name: '阿尼亚是安妮亜',
    time: '2025-04-25T11:54',
    message: '',
    amount: 88.00,
    reply: '',
    project: weibo,
  },
  {
    id: 11,
    name: '匿名',
    time: '2025-03-28T11:54',
    message: '',
    amount: 50.00,
    reply: '',
    project: weibo,
  },
  {
    id: 13,
    name: '匿名',
    time: '2025-03-11T11:54',
    message: '',
    amount: 8.80,
    reply: '',
    project: weibo,
  },
] satisfies Sponsor[])
  .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
