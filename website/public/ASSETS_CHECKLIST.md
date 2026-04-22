# 官网素材清单

## 必须准备的文件

### 1. 产品截图
- [ ] `screenshot.png` - 主界面截图 (1280x800 推荐)
- [ ] `screenshot-dark.png` - 暗色模式截图 (可选)

### 2. Logo 和图标
- [ ] `logo.svg` - Logo (已提供模板)
- [ ] `favicon.ico` - 网站图标
- [ ] `apple-touch-icon.png` - iOS 图标 (180x180)

### 3. 社交分享图
- [ ] `og-image.png` - Open Graph 图片 (1200x630)
  - 用于社交媒体分享预览
  - 包含 Logo + 产品名 + 简短描述

## 如何制作截图

### 方法 1: 直接截图
1. 运行应用：`npm run dev`
2. 使用系统截图工具 (Mac: Cmd+Shift+4)
3. 保存为 `screenshot.png`

### 方法 2: 使用 Cleanshot X (推荐)
1. 下载 Cleanshot X
2. 设置背景渐变
3. 添加阴影效果
4. 导出为 PNG

### 方法 3: 使用在线工具
- https://shots.so - 添加设备框架
- https://screely.com - 添加浏览器框架
- https://www.screenstab.com - 3D 效果

## OG Image 制作

推荐使用：
- Figma (免费)
- Canva (免费)
- https://og-image.vercel.app (自动生成)

模板参考：
```
┌─────────────────────────────────┐
│                                 │
│     [Logo] AI Paste             │
│                                 │
│   AI 驱动的智能剪贴板管理器      │
│                                 │
│   翻译 | 改写 | 总结 | 更多      │
│                                 │
└─────────────────────────────────┘
1200 x 630 px
```

## 注意事项

1. 截图中不要包含敏感信息
2. 使用演示数据而不是真实数据
3. 确保 UI 干净整洁
4. 图片优化压缩 (使用 tinypng.com)
