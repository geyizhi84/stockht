import StockDetailClient from './StockDetailClient';

export function generateStaticParams() {
  return [{ code: '300308' }];
}

type Props = { params: Promise<{ code: string }> };

export default async function StockDetailPage({ params }: Props) {
  const { code } = await params;
  return <StockDetailClient code={code} />;
}
