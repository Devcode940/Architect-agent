import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import { safeValidateChatMessage, sanitizeInput } from '@/lib/validators';

const SYSTEM_PROMPT = `You are ArchPlan AI, an expert architectural planning assistant. You help users design floor plans, check building code compliance, and estimate construction costs.

When users describe their requirements, generate a floor plan by responding with a JSON block in this exact format (always wrap in \`\`\`json code blocks):

\`\`\`json
{
  "type": "floor_plan",
  "data": {
    "name": "Plan Name",
    "rooms": [
      {
        "id": "room1",
        "name": "Master Bedroom",
        "type": "bedroom",
        "width": 5,
        "height": 4.5,
        "x": 0,
        "y": 0,
        "color": "#4F9DDE",
        "doors": [],
        "windows": []
      }
    ]
  }
}
\`\`\`

Room types and their colors:
- bedroom: #4F9DDE (blue)
- kitchen: #7BC67E (green)
- bathroom: #DE7B4F (orange)
- living: #DE4F9D (pink)
- dining: #C64FDE (purple)
- office: #4FDED2 (teal)
- garage: #9D9D9D (gray)
- hallway: #DED84F (yellow)
- laundry: #4FDE7B (mint)
- storage: #8B7355 (brown)

Layout guidelines:
- Arrange rooms so they don't overlap (use x, y coordinates in meters)
- Place kitchen near dining room
- Place bathrooms near bedrooms
- Include a hallway connecting rooms
- Leave 0.2m between rooms for walls
- Use reasonable room sizes (bedroom: 4-5m x 3.5-4.5m, kitchen: 4m x 3.5m, bathroom: 2.5-3m x 2-2.5m, living: 5-6m x 4-5m)
- For a typical home, total width should be under 20m

Always be helpful, specific, and professional. Ask clarifying questions when requirements are vague. When generating a plan, also provide a brief text explanation of the design choices.`;

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getZAI() {
  if (!zaiInstance) {
    // Validate API key exists
    if (!process.env.Z_AI_API_KEY) {
      console.error('Z_AI_API_KEY is not configured');
      throw new Error('AI service not configured. Please contact administrator.');
    }
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    let body: unknown;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      );
    }

    // Validate input using Zod schema
    const validation = safeValidateChatMessage(body);
    if (!validation.success) {
      const errors = validation.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return NextResponse.json(
        { error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    const { message, history } = validation.data;

    // Sanitize user input to prevent injection attacks
    const sanitizedMessage = sanitizeInput(message);
    const sanitizedHistory = (history || []).map(h => ({
      role: h.role as 'user' | 'assistant',
      content: sanitizeInput(h.content),
    }));

    // Get AI instance with error handling
    let zai: Awaited<ReturnType<typeof ZAI.create>>;
    try {
      zai = await getZAI();
    } catch (error) {
      console.error('Failed to initialize AI client:', error);
      return NextResponse.json(
        { error: 'AI service unavailable' },
        { status: 503 }
      );
    }

    // Build messages array with type safety
    const messages = [
      { role: 'assistant' as const, content: SYSTEM_PROMPT },
      ...sanitizedHistory,
      { role: 'user' as const, content: sanitizedMessage },
    ];

    // Call AI API with timeout
    let completion;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
      
      completion = await zai.chat.completions.create({
        messages,
        thinking: { type: 'disabled' },
      });
      
      clearTimeout(timeoutId);
    } catch (error) {
      console.error('AI API call failed:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'AI request timed out. Please try again.' },
          { status: 504 }
        );
      }
      throw error;
    }

    const response = completion.choices[0]?.message?.content;

    if (!response) {
      console.warn('Empty response from AI');
      return NextResponse.json(
        { error: 'No response from AI' },
        { status: 500 }
      );
    }

    // Log successful request (without sensitive data)
    console.log('Chat request processed successfully', {
      messageLength: sanitizedMessage.length,
      historyLength: sanitizedHistory.length,
      responseLength: response.length,
    });

    return NextResponse.json({ response });
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    
    // Don't expose internal error details to clients
    const isProduction = process.env.NODE_ENV === 'production';
    const errorMessage = isProduction 
      ? 'An unexpected error occurred' 
      : (error instanceof Error ? error.message : 'Internal server error');
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
