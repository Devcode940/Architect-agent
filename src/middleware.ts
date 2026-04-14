import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 requests per minute per IP
const RATE_LIMIT_MAX_AI_REQUESTS = 5; // 5 AI requests per minute per IP

// Simple in-memory rate limiter (for production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(identifier: string, maxRequests: number): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);
  
  if (!record || now > record.resetTime) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }
  
  if (record.count >= maxRequests) {
    return false;
  }
  
  record.count++;
  rateLimitStore.set(identifier, record);
  return true;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip rate limiting for static assets and non-API routes
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next();
  }
  
  // Get client identifier (IP address)
  const ip = request.headers.get('x-forwarded-for') || 
             request.headers.get('x-real-ip') || 
             'unknown';
  
  // Check general rate limit
  if (!checkRateLimit(`general:${ip}`, RATE_LIMIT_MAX_REQUESTS)) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }
  
  // Special rate limiting for AI chat endpoint
  if (pathname === '/api/chat') {
    if (!checkRateLimit(`ai:${ip}`, RATE_LIMIT_MAX_AI_REQUESTS)) {
      return NextResponse.json(
        { error: 'AI request limit exceeded. Please wait before sending more messages.' },
        { status: 429 }
      );
    }
    
    // Check authentication for AI endpoints (optional - can be disabled for demo)
    // Uncomment to require auth:
    // const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    // if (!token) {
    //   return NextResponse.json(
    //     { error: 'Authentication required' },
    //     { status: 401 }
    //   );
    // }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
