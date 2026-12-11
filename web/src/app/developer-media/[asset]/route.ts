import { serveDeveloperContent } from '@/components/developer/developer-private';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, { params }: { params: Promise<{asset:string}> }) {
  return serveDeveloperContent(request, (await params).asset);
}
