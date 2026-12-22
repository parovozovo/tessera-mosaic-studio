import { NextResponse } from 'next/server';

/**
 * Architecture endpoint prepared for future Neural Pre-Stylization & Semantic Foreground Segmentation
 * (e.g., Replicate / Gemini Vision / OpenAI / ONNX Runtime on Vercel).
 *
 * Why neural pre-processing matters for physical mosaics:
 * 1. Subject vs Background Saliency Mask -> lets the mosaic engine lay smaller/split tiles on faces & eyes
 *    and larger calm Opus Tessellatum tiles on the background.
 * 2. Byzantine / Roman Painterly Simplification -> simplifies noisy photographic lighting into bold planes
 *    before CIELAB tessera matching.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mode = body?.mode ?? 'roman_simplification';
    const isUk = body?.locale === 'uk';

    const configuredProvider =
      process.env.AI_MOSAIC_PROVIDER ||
      (process.env.GEMINI_API_KEY
        ? 'gemini'
        : process.env.REPLICATE_API_TOKEN
          ? 'replicate'
          : null);

    if (!configuredProvider) {
      return NextResponse.json(
        {
          ready: false,
          mode,
          message: isUk
            ? 'API-маршрут /api/ai-prepare готовий до підключення моделі (Gemini Vision / Replicate / ControlNet) при деплої на Vercel. Наразі використовується локальний алгоритм збереження контурів (Bilateral + CIELAB).'
            : 'The /api/ai-prepare route is ready for a neural model (Gemini Vision / Replicate / ControlNet) once deployed on Vercel. Using local edge-preserving Bilateral + CIELAB simplification for now.',
          suggestedPresets: {
            smoothing: 3,
            contrast: 14,
            saturation: 12,
            despeckleLevel: 2,
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      ready: true,
      provider: configuredProvider,
      mode,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload for AI prep endpoint.' },
      { status: 400 }
    );
  }
}
