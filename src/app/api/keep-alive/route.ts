import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

// Called once a day by the Vercel cron in vercel.json. The free Atlas cluster pauses
// after weeks without connections, so a small read keeps it awake.
export async function GET(req: NextRequest) {
  // Vercel sends this header when CRON_SECRET is set; without the variable the route stays open
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const lists = await (await getDb()).collection('lists').estimatedDocumentCount()
    return NextResponse.json({ ok: true, lists, at: new Date().toISOString() })
  } catch {
    return NextResponse.json({ ok: false, error: 'Could not reach the database' }, { status: 503 })
  }
}
