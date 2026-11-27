/**
 * GET /api/admin/ipo-leads/export
 * Protected by proxy.ts Basic Auth. Every Go for IPO lead as a CSV file
 * (all pages, newest first), with a BOM so Excel reads it as UTF-8.
 */
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { IpoLead } from '@/models/IpoLead';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Quote a cell; neutralise values Excel would run as a formula (=, +, -, @). */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  try {
    await connectToDatabase();
    const leads = await IpoLead.find().sort({ createdAt: -1 }).lean();

    const header = ['Date', 'Name', 'Email', 'Phone', 'Company', 'Role'];
    const rows = leads.map((lead) => [
      new Date(lead.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      lead.name,
      lead.email,
      lead.phone,
      lead.company || '',
      lead.role || '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const filename = `go-for-ipo-leads-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse('﻿' + csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('[admin/ipo-leads] export failed:', err);
    return NextResponse.json({ ok: false, error: 'Export failed. Please try again.' }, { status: 500 });
  }
}
