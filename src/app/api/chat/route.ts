import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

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
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history } = body as {
      message: string;
      history: { role: string; content: string }[];
    };

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const zai = await getZAI();

    const messages = [
      { role: 'assistant' as const, content: SYSTEM_PROMPT },
      ...(history || []).map((m: { role: string; content: string }) => ({
        role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
        content: m.content,
      })),
      { role: 'user' as const, content: message },
    ];

    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' },
    });

    const response = completion.choices[0]?.message?.content;

    if (!response) {
      return NextResponse.json(
        { error: 'No response from AI' },
        { status: 500 }
      );
    }

    return NextResponse.json({ response });
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
