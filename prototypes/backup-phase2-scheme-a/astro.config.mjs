import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// Phase 2 原型配置
// 注意：目标是「用户站点」whaledown007.github.io，部署在根路径，
// 因此 base 固定为 '/'。/techlab/ 只是站内路由，不是 base 前缀。
export default defineConfig({
  site: 'https://whaledown007.github.io',
  base: '/',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'TechLab',
      description: '个人开源技术探索与学习分区',
      defaultLocale: 'root',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
      },
      customCss: ['./src/styles/starlight-theme.css'],
      credits: false,
      sidebar: [
        { label: '返回 WhaleSpace', link: '/' },
        { label: '分区概览', link: '/techlab/' },
        { label: '技术雷达', link: '/techlab/radar/' },
        { label: '项目资源库', link: '/techlab/projects/' },
        { label: '学习工作台', link: '/techlab/learning/' },
        {
          label: '技术知识库',
          items: [{ autogenerate: { directory: 'techlab/knowledge' } }],
        },
        { label: '成果展示', link: '/techlab/works/' },
      ],
    }),
  ],
});