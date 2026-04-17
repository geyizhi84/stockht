import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'StockHT - 投研情报中枢',
  description: 'T+1 批量采集 · A股全覆盖 · 智能信号推送',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
