import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// WhaleSpace 正式本地版本（Phase 4）
// 用户站点 whaledown007.github.io 部署在根路径，base 保持 '/'。
// /techlab/ 首页与雷达/资源库/工作台/成果为自定义页；
// /techlab/knowledge/** 由 Starlight 文档集合渲染（含全文搜索）。
// 品牌：Starlight 外壳也使用 WhaleSpace，与主站导航/主题保持一致。
export default defineConfig({
  site: 'https://whaledown007.github.io',
  base: '/',
  trailingSlash: 'always',
  markdown: {
    // 数学公式（$...$ / $$...$$）：随笔等内容集合使用；KaTeX 样式由随笔详情页引入。
    // 代码块高亮由 Starlight 的 Expressive Code 全局接管（随 data-theme 深浅色切换），无需再配 Shiki。
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
  },
  integrations: [
    starlight({
      title: 'WhaleSpace',
      description: 'WhaleSpace 的个人技术探索与学习分区',
      defaultLocale: 'root',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
      },
      customCss: ['./src/styles/tokens.css', './src/styles/starlight.css'],
      credits: false,
      lastUpdated: true,
      pagination: false,
      // 404 由 src/pages/404.astro 提供（与主站同一套导航与主题）
      disable404Route: true,
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/whaledown007',
        },
      ],
      sidebar: [
        { label: '返回 WhaleSpace 主站', link: '/' },
        { label: '分区概览', link: '/techlab/' },
        {
          label: 'TechLab 分区',
          items: [
            { label: '技术雷达', link: '/techlab/radar/' },
            { label: '项目资源库', link: '/techlab/projects/' },
            { label: '学习工作台', link: '/techlab/learning/' },
            {
              label: '技术知识库',
              items: [{ autogenerate: { directory: 'techlab/knowledge' } }],
            },
            { label: '成果展示', link: '/techlab/works/' },
          ],
        },
      ],
    }),
  ],
});