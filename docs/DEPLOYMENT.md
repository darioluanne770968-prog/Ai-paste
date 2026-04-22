# AI Paste 部署指南

## 一、官网部署 (Vercel)

### 方式 1: 通过 GitHub 部署 (推荐)

1. **上传代码到 GitHub**
```bash
# 在项目根目录
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/你的用户名/ai-paste.git
git push -u origin main
```

2. **连接 Vercel**
   - 访问 https://vercel.com
   - 使用 GitHub 登录
   - 点击 "Import Project"
   - 选择你的 ai-paste 仓库
   - 设置：
     - Framework: Next.js
     - Root Directory: `website`
   - 点击 "Deploy"

3. **配置域名**
   - 在 Vercel Dashboard → Settings → Domains
   - 添加自定义域名，如 `aipaste.app`
   - 按照提示配置 DNS

### 方式 2: 通过 CLI 部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 进入官网目录
cd website

# 登录
vercel login

# 部署
vercel

# 部署到生产环境
vercel --prod
```

## 二、桌面应用发布

### macOS 发布

```bash
# 构建 macOS 版本
npm run package:mac
```

产出文件在 `release/` 目录：
- `AI Paste-x.x.x.dmg` - 安装包
- `AI Paste-x.x.x-mac.zip` - 便携版

### Windows 发布

```bash
# 构建 Windows 版本
npm run package:win
```

产出文件：
- `AI Paste Setup x.x.x.exe` - 安装程序
- `AI Paste x.x.x.exe` - 便携版

### Linux 发布

```bash
# 构建 Linux 版本
npm run package:linux
```

产出文件：
- `AI Paste-x.x.x.AppImage`
- `ai-paste_x.x.x_amd64.deb`

## 三、创建 GitHub Release

1. **打标签**
```bash
git tag v1.0.0
git push origin v1.0.0
```

2. **创建 Release**
   - 访问 GitHub → Releases → Create new release
   - 选择 tag: v1.0.0
   - 填写发布说明
   - 上传构建产物：
     - AI Paste-1.0.0.dmg
     - AI Paste Setup 1.0.0.exe
     - AI Paste-1.0.0.AppImage

3. **更新下载链接**
   - 复制 Release 中文件的下载链接
   - 更新 `website/app/page.tsx` 中的 `DOWNLOAD_URL`

## 四、提交到软件分发平台

### Mac App Store (可选)

需要额外步骤：
1. Apple Developer 账户 ($99/年)
2. 应用签名
3. 提交审核

### Windows Store (可选)

需要额外步骤：
1. Microsoft Partner Center 账户
2. 应用签名
3. 提交审核

### Homebrew (macOS)

创建 Homebrew Cask：
```ruby
cask "ai-paste" do
  version "1.0.0"
  sha256 "xxx"

  url "https://github.com/xxx/ai-paste/releases/download/v#{version}/AI.Paste-#{version}.dmg"
  name "AI Paste"
  desc "AI-powered clipboard manager"
  homepage "https://aipaste.app"

  app "AI Paste.app"
end
```

## 五、上线检查清单

### 发布前
- [ ] 所有功能测试通过
- [ ] License 验证正常工作
- [ ] 更新版本号
- [ ] 更新 CHANGELOG

### 官网
- [ ] 截图已更新
- [ ] 下载链接正确
- [ ] 购买链接正确
- [ ] 隐私政策页面
- [ ] 服务条款页面

### 支付
- [ ] LemonSqueezy 产品已发布
- [ ] 测试购买流程
- [ ] 收款方式已配置

### 发布后
- [ ] 在 Product Hunt 发布
- [ ] 发布社交媒体公告
- [ ] 监控错误报告
- [ ] 准备回应用户反馈
