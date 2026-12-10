import { serveDesignerAsset } from '@/components/worlds/designer-private';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  return serveDesignerAsset(request, (await params).asset);
}
