# AI Paste 变现配置指南

## 1. LemonSqueezy 账户设置

### 1.1 注册账户

1. 访问 https://lemonsqueezy.com
2. 点击 "Get started free"
3. 使用邮箱注册或 Google 登录

### 1.2 完成商家资料

1. 进入 Settings → Store
2. 填写店铺信息：
   - Store name: `AI Paste`
   - Store URL: 会自动生成，如 `aipaste.lemonsqueezy.com`
3. 进入 Settings → Tax
   - 选择你的所在地
   - LemonSqueezy 会自动处理全球税务

### 1.3 设置收款方式

1. 进入 Settings → Payouts
2. 连接 Stripe 或输入银行账户信息
3. 验证身份（需要身份证/护照）

## 2. 创建产品

### 2.1 创建 Pro 许可证产品

1. 进入 Products → New Product
2. 填写产品信息：

```
Name: AI Paste Pro
Description: 解锁所有 AI 功能、无限历史记录、云同步等高级特性

Pricing:
- 方案1: $29 一次性付款（买断制）
- 方案2: $4.99/月 或 $49/年（订阅制，可选）
```

3. 设置 License Key：
   - 勾选 "Enable license keys"
   - License key activation limit: 3（允许 3 台设备）
   - License key expiration: Never（买断制）或 1 month（订阅制）

4. 点击 "Publish" 发布产品

### 2.2 获取产品 Checkout URL

1. 在产品页面，点击 "Share"
2. 复制 Checkout URL，格式如：
   ```
   https://aipaste.lemonsqueezy.com/checkout/buy/xxxxxxxx
   ```

## 3. 获取 API Key

### 3.1 创建 API Key

1. 进入 Settings → API
2. 点击 "Create API Key"
3. 命名为 `AI Paste App`
4. 权限选择：
   - `read:licenses` - 读取许可证
   - `write:licenses` - 激活/停用许可证
5. 复制生成的 API Key（只显示一次！）

### 3.2 配置 Webhook（可选但推荐）

用于实时接收购买通知：

1. 进入 Settings → Webhooks
2. 点击 "Create Webhook"
3. 填写：
   - URL: `https://your-api-server.com/webhooks/lemonsqueezy`
   - Secret: 生成一个随机字符串
   - Events: 选择 `order_created`, `subscription_created`, `license_key_created`

## 4. 在应用中配置

### 4.1 更新环境变量

创建 `.env` 文件（不要提交到 Git）：

```env
LEMONSQUEEZY_API_KEY=your_api_key_here
LEMONSQUEEZY_STORE_ID=your_store_id
LEMONSQUEEZY_PRODUCT_ID=your_product_id
```

### 4.2 更新购买链接

在以下文件中更新 `PURCHASE_URL`：

1. `src/renderer/components/UpgradeModal.tsx`
2. `website/app/page.tsx`

```typescript
const PURCHASE_URL = 'https://aipaste.lemonsqueezy.com/checkout/buy/xxxxxxxx';
```

## 5. 测试流程

### 5.1 测试模式

LemonSqueezy 提供测试模式：

1. 在 Dashboard 右上角切换到 "Test mode"
2. 创建测试产品
3. 使用测试卡号购买：
   - 卡号: `4242 4242 4242 4242`
   - 有效期: 任意未来日期
   - CVC: 任意 3 位数

### 5.2 在应用中测试

应用支持测试 License Key：

```
任何以 TEST- 开头的 Key 都会被接受
例如: TEST-1234-5678-9ABC-DEFG
```

## 6. 上线检查清单

- [ ] LemonSqueezy 账户已验证
- [ ] 收款方式已设置
- [ ] 产品已创建并发布
- [ ] API Key 已配置
- [ ] 购买链接已更新
- [ ] 测试购买流程正常
- [ ] Webhook 已配置（可选）

## 7. 定价建议

| 地区 | 买断价格 | 订阅价格 |
|------|----------|----------|
| 美国/欧洲 | $29 | $4.99/月 |
| 中国 | ¥199 | ¥29/月 |
| 东南亚 | $19 | $2.99/月 |

可使用 LemonSqueezy 的 "Purchasing Power Parity" 功能自动调整价格。

## 8. 常见问题

### Q: 如何处理退款？
A: LemonSqueezy Dashboard → Orders → 找到订单 → Refund

### Q: 如何撤销许可证？
A: LemonSqueezy Dashboard → Licenses → 找到许可证 → Deactivate

### Q: 收入什么时候到账？
A: 默认每周打款，可在 Settings → Payouts 中调整
