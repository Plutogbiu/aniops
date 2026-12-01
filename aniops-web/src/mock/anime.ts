import type { Anime } from '../types/anime'

// All dates, scores and counts are local fixtures, not authoritative title metadata.
const examples: Array<[string, string, number, string[], string, string, number | null, string]> = [
  ['超智游戏', 'ONE OUTS', 2008, ['运动', '悬疑'], 'TV番', '漫画改', 9.2, '已完结 · 全25集'],
  ['BLOOD 最后的吸血鬼', 'Blood The Last Vampire', 2000, ['动作', '恐怖'], '剧场版', '原创', 8.1, '剧场版'],
  ['血战 Blood+', 'Blood Plus', 2005, ['动作', '奇幻'], 'TV番', '原创', 8.6, '已完结 · 全50集'],
  ['归还者的魔法要特别 第二季', 'A Returner’s Magic Should Be Special', 2026, ['奇幻', '冒险'], 'TV番', '小说改', 8.5, '更新至07集 · 周四更新'],
  ['兽王武神邦帝拜恩', 'Dandelyon', 2026, ['机甲', '热血'], 'TV番', '原创', 7.8, '更新至07集 · 周四更新'],
  ['新网球王子 U-17世界杯 决赛成员决定战', 'The Prince of Tennis', 2026, ['运动', '热血'], 'TV番', '漫画改', 8.4, '更新至08集 · 周三更新'],
  ['五等分的新娘 剧场版', 'The Quintessential Quintuplets Movie', 2022, ['爱情', '校园'], '剧场版', '漫画改', 9.0, '剧场版'],
  ['新剧场版 银魂 吉原大炎上', 'Gintama', 2026, ['动作', '喜剧'], '剧场版', '漫画改', 9.6, '剧场版'],
  ['我心里危险的东西 剧场版', 'The Dangers in My Heart', 2026, ['爱情', '校园'], '剧场版', '漫画改', 9.4, '剧场版'],
  ['头文字D新剧场版：斗走', 'Initial D Legend 2', 2015, ['运动', '热血'], '剧场版', '漫画改', 8.8, '剧场版'],
  ['魔法科高校的劣等生 追忆篇', 'The Irregular at Magic High School', 2021, ['科幻', '校园'], '特别篇', '小说改', 8.3, '特别篇'],
  ['紫罗兰永恒花园 剧场版', 'Violet Evergarden', 2020, ['剧情', '爱情'], '剧场版', '小说改', 9.7, '剧场版'],
]

const descriptions = [
  '棒球场上的胜负，不只取决于球速与力量。一场关于策略、心理与信念的较量，在投手丘上缓缓展开。',
  '夜幕降临，平静的日常背后藏着另一个世界。一段追寻真相的旅程，将命运交织在一起。',
  '从熟悉的日常出发，遇见未曾想象的世界。在冒险与选择之中，寻找属于自己的答案。',
]

export const animeFixtures: Anime[] = examples.map((row, index) => ({
  id: String(index + 1), title: row[0], aliases: [row[1]],
  cover: `/images/posters/${String(index + 1).padStart(2, '0')}.webp`,
  year: row[2], quarter: ['10', '1', '7', '4'][index % 4]!, tags: row[3],
  format: row[4], source: row[5], score: row[6], ratingCount: 30 + index * 11,
  weeklyViews: 1600 - index * 73, updatedAt: new Date(Date.UTC(2026, 10, 30 - index)).toISOString(),
  statusText: row[7], description: descriptions[index % descriptions.length]!,
}))

// Extra fictional fixtures exercise pagination, unknown years, unrated titles and missing covers.
const extraTitles = ['星海来信', '雨后的放学路', '夏日回声', '远行的列车', '月色便利店', '零号机的约定', '森林里的星期天', '风与纸飞机', '第七个音符', '小城慢生活', '昨日的冒险家', '银河放映室', '尚未命名的故事']
animeFixtures.push(...extraTitles.map((title, index): Anime => ({
  id: String(index + 13), title, aliases: [], cover: null,
  year: index === 12 ? null : 2025 - index % 4, quarter: ['1', '4', '7', '10'][index % 4]!,
  tags: [['日常', '剧情'], ['音乐', '校园'], ['科幻', '冒险']][index % 3]!,
  format: ['TV番', 'OVA', 'ONA', '泡面番'][index % 4]!,
  source: ['原创', '小说改', '游戏改', '其他／未知'][index % 4]!,
  score: index % 3 === 0 ? null : 7 + index % 3 / 2,
  ratingCount: index % 3 === 0 ? 0 : 8 + index,
  weeklyViews: 400 - index * 17,
  updatedAt: new Date(Date.UTC(2026, 9, 20 - index)).toISOString(),
  statusText: '暂无可播放剧集', description: '这是一条用于页面展示的虚构作品资料。故事尚未开始，期待与你相遇。',
})))
