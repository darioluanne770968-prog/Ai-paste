import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Paste - AI 驱动的智能剪贴板管理器',
  description: '更智能的复制粘贴。AI 翻译、智能改写、一键总结，让每次复制粘贴都事半功倍。支持 macOS 和 Windows。',
  keywords: 'clipboard manager, AI, productivity, 剪贴板, 效率工具',
  openGraph: {
    title: 'AI Paste - AI 驱动的智能剪贴板管理器',
    description: '更智能的复制粘贴。AI 翻译、智能改写、一键总结。',
    url: 'https://aipaste.app',
    siteName: 'AI Paste',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'zh_CN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Paste - AI 驱动的智能剪贴板管理器',
    description: '更智能的复制粘贴。AI 翻译、智能改写、一键总结。',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
