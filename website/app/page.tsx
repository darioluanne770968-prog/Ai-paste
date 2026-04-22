'use client';

import {
  Clipboard, Sparkles, Zap, Shield, Globe,
  ArrowRight, Check, Download, Star, ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';

const DOWNLOAD_URL = 'https://github.com/yourusername/ai-paste/releases/latest';
const PURCHASE_URL = 'https://aipaste.lemonsqueezy.com/checkout';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-900 to-black text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-gray-900/80 backdrop-blur-lg border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clipboard className="text-purple-400" size={24} />
            <span className="font-bold text-xl">AI Paste</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-gray-300 hover:text-white transition">功能</a>
            <a href="#pricing" className="text-gray-300 hover:text-white transition">价格</a>
            <a href="/docs" className="text-gray-300 hover:text-white transition">文档</a>
          </div>
          <a
            href={DOWNLOAD_URL}
            className="bg-purple-500 hover:bg-purple-600 px-4 py-2 rounded-lg font-medium transition"
          >
            免费下载
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-4 py-2 mb-8">
              <Sparkles className="text-purple-400" size={16} />
              <span className="text-purple-300 text-sm">AI 驱动的剪贴板管理器</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
              更智能的复制粘贴
            </h1>

            <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
              AI Paste 让你的剪贴板更强大。自动翻译、智能改写、一键总结，
              让每次复制粘贴都事半功倍。
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href={DOWNLOAD_URL}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 px-8 py-4 rounded-xl font-medium text-lg transition w-full sm:w-auto justify-center"
              >
                <Download size={20} />
                免费下载
              </a>
              <a
                href="#demo"
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 px-8 py-4 rounded-xl font-medium text-lg transition w-full sm:w-auto justify-center"
              >
                观看演示
                <ChevronRight size={20} />
              </a>
            </div>

            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Check size={16} className="text-green-400" />
                macOS & Windows
              </span>
              <span className="flex items-center gap-1">
                <Check size={16} className="text-green-400" />
                免费基础版
              </span>
              <span className="flex items-center gap-1">
                <Check size={16} className="text-green-400" />
                隐私优先
              </span>
            </div>
          </motion.div>
        </div>

        {/* Hero Image */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-5xl mx-auto mt-16"
        >
          <div className="relative rounded-2xl overflow-hidden border border-gray-800 shadow-2xl">
            <img
              src="/screenshot.png"
              alt="AI Paste Screenshot"
              className="w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">强大的 AI 功能</h2>
            <p className="text-gray-400 text-lg">让你的剪贴板成为生产力工具</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Globe className="text-blue-400" size={24} />,
                title: 'AI 翻译',
                description: '复制外文自动翻译，支持 100+ 语言互译',
              },
              {
                icon: <Sparkles className="text-purple-400" size={24} />,
                title: 'AI 改写',
                description: '一键改写文本风格：正式、轻松、简洁、详细',
              },
              {
                icon: <Zap className="text-yellow-400" size={24} />,
                title: 'AI 总结',
                description: '长文秒变要点，快速理解核心内容',
              },
              {
                icon: <Shield className="text-green-400" size={24} />,
                title: '隐私保护',
                description: '本地存储，数据不上传，敏感内容自动过滤',
              },
              {
                icon: <Clipboard className="text-pink-400" size={24} />,
                title: '无限历史',
                description: '永不丢失复制内容，随时搜索回溯',
              },
              {
                icon: <ArrowRight className="text-orange-400" size={24} />,
                title: 'Pipeline',
                description: '自定义处理流程：复制 → 翻译 → 改写 → 粘贴',
              },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="bg-gray-800/50 border border-gray-700 rounded-2xl p-6 hover:border-purple-500/50 transition"
              >
                <div className="w-12 h-12 bg-gray-700 rounded-xl flex items-center justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 bg-gray-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">简单透明的定价</h2>
            <p className="text-gray-400 text-lg">基础功能永久免费，Pro 版解锁全部能力</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Free Plan */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-2xl p-8">
              <h3 className="text-xl font-semibold mb-2">免费版</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-bold">¥0</span>
                <span className="text-gray-400">永久</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  '50 条历史记录',
                  '基础搜索',
                  '收藏功能',
                  '3 个模板',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-gray-300">
                    <Check size={16} className="text-green-400" />
                    {item}
                  </li>
                ))}
              </ul>
              <a
                href={DOWNLOAD_URL}
                className="block text-center bg-gray-700 hover:bg-gray-600 py-3 rounded-lg font-medium transition"
              >
                免费下载
              </a>
            </div>

            {/* Pro Plan */}
            <div className="bg-gradient-to-b from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-2xl p-8 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-1 rounded-full text-sm font-medium">
                推荐
              </div>
              <h3 className="text-xl font-semibold mb-2">Pro</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-bold">¥199</span>
                <span className="text-gray-400">一次性</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  '无限历史记录',
                  'AI 翻译、改写、总结',
                  'AI 语法修复',
                  'AI 代码解释',
                  'OCR 文字识别',
                  'Pipeline 工作流',
                  '自动化规则',
                  '云同步',
                  'Notion/Obsidian 集成',
                  '优先支持',
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-gray-300">
                    <Check size={16} className="text-purple-400" />
                    {item}
                  </li>
                ))}
              </ul>
              <a
                href={PURCHASE_URL}
                className="block text-center bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 py-3 rounded-lg font-medium transition"
              >
                立即购买
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">用户评价</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: '张三',
                role: '产品经理',
                content: '终于找到一个真正好用的剪贴板工具！AI 翻译功能太方便了，处理英文文档效率翻倍。',
              },
              {
                name: '李四',
                role: '开发者',
                content: 'Pipeline 功能简直是神器，复制代码自动格式化，省了很多时间。',
              },
              {
                name: '王五',
                role: '自由职业者',
                content: '之前用过很多剪贴板工具，AI Paste 是唯一一个让我愿意付费的。',
              },
            ].map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="bg-gray-800/50 border border-gray-700 rounded-2xl p-6"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[1,2,3,4,5].map(n => (
                    <Star key={n} size={16} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-300 mb-4">"{testimonial.content}"</p>
                <div>
                  <div className="font-medium">{testimonial.name}</div>
                  <div className="text-sm text-gray-500">{testimonial.role}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            准备好提升效率了吗？
          </h2>
          <p className="text-gray-400 text-lg mb-8">
            下载 AI Paste，体验更智能的复制粘贴
          </p>
          <a
            href={DOWNLOAD_URL}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 px-8 py-4 rounded-xl font-medium text-lg transition"
          >
            <Download size={20} />
            免费下载
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-12 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clipboard className="text-purple-400" size={20} />
            <span className="font-bold">AI Paste</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <a href="/privacy" className="hover:text-white transition">隐私政策</a>
            <a href="/terms" className="hover:text-white transition">服务条款</a>
            <a href="mailto:support@aipaste.app" className="hover:text-white transition">联系我们</a>
          </div>
          <div className="text-sm text-gray-500">
            © 2024 AI Paste. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
