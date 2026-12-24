import { NextRequest } from 'next/server';
import { startAuthorization } from '@/lib/auth/start-authorization';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  return startAuthorization(request, 'register');
}
