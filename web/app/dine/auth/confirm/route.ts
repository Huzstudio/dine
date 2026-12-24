import { NextResponse } from 'next/server';
import { configuration } from '@/lib/auth/configuration';
export async function GET() {
  return NextResponse.redirect(configuration().auth + '/verify-email');
}
