import { orderTokenValid } from '@/lib/reviewToken';
import { reviewsDb } from '@/lib/reviews';
import { invoiceFile } from '@/lib/invoiceFile';
import { t } from '@/i18n';

export const dynamic = 'force-dynamic';

/** The factuur as a file: a click downloads it, on a phone as well. Same signed link as the order page. */
export async function GET(_request: Request, { params }: { params: Promise<{ order: string; token: string }> }) {
  const { order, token } = await params;
  const db = orderTokenValid(order, token) ? reviewsDb() : null;
  const file = db ? await invoiceFile(db, order) : null;
  if (!file) return new Response(t('inv.notFound'), { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  return new Response(new Uint8Array(file.pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Content-Length': String(file.pdf.length),
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
