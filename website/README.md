# AI Paste 官网

## 快速开始

```bash
cd website
npm install
npm run dev
```

访问 http://localhost:3000

## 部署

推荐使用 Vercel 一键部署：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

## 技术栈

- Next.js 14
- Tailwind CSS
- Framer Motion (动画)

## 页面结构

```
/                 首页（产品介绍）
/pricing          定价页
/docs             文档
/blog             博客（SEO）
/download         下载页
```

## 自定义

1. 修改 `app/page.tsx` 中的产品信息
2. 修改 `app/pricing/page.tsx` 中的价格
3. 替换 `public/` 中的截图和图标
4. 更新 `lib/constants.ts` 中的配置
