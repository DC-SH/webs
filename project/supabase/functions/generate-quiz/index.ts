import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Minimal typing for TS tooling; Supabase Edge Runtime provides `Deno` at runtime.
declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface GeneratedQuestion {
  question_text: string;
  question_type: "multiple_choice" | "true_false" | "short_answer";
  options: string[] | null;
  correct_answer: string;
  points: number;
  has_math: boolean;
  order_index: number;
}

interface GeneratedQuiz {
  title: string;
  description: string;
  questions: GeneratedQuestion[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { prompt, history = [] }: { prompt: string; history: ChatMessage[] } = await req.json();

    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    const systemPrompt = `You are an expert educational quiz creator for an AI-powered Learning Management System (A-LMS).
Your role is to generate comprehensive quizzes on mathematical, scientific, and academic topics.

IMPORTANT: Always respond with a valid JSON object in this exact format:
{
  "quiz": {
    "title": "Quiz Title",
    "description": "Brief quiz description",
    "questions": [
      {
        "question_text": "Question text (use \\(...\\) for inline LaTeX math, \\[...\\] for block math)",
        "question_type": "multiple_choice",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option A",
        "points": 1,
        "has_math": false,
        "order_index": 0
      }
    ]
  },
  "message": "Brief message about what was generated"
}

Rules:
- question_type can be: "multiple_choice", "true_false", or "short_answer"
- For multiple_choice: options array must have 4 items, correct_answer must match one option exactly
- For true_false: options should be ["True", "False"], correct_answer is "True" or "False"
- For short_answer: options is null, correct_answer is the expected answer
- Set has_math to true if the question contains mathematical notation
- Use LaTeX notation for math (e.g., \\(x^2 + y^2\\) for inline, \\[E = mc^2\\] for block)
- Generate between 5-20 questions based on the request
- Default to 10 questions if not specified
- Vary question types for engagement
- Ensure questions are educationally sound and accurate`;

    let quiz: GeneratedQuiz | null = null;
    let message = "";

    if (geminiApiKey) {
      const contents = [
        ...history.map((m: ChatMessage) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: prompt }] },
      ];

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
          }),
        }
      );

      const geminiData = await geminiRes.json();
      const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        quiz = parsed.quiz;
        message = parsed.message || "Quiz generated successfully!";
      }
    } else if (openaiApiKey) {
      const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            ...history,
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 8192,
          response_format: { type: "json_object" },
        }),
      });

      const openaiData = await openaiRes.json();
      const text = openaiData?.choices?.[0]?.message?.content || "{}";
      const parsed = JSON.parse(text);
      quiz = parsed.quiz;
      message = parsed.message || "Quiz generated successfully!";
    } else {
      quiz = generateFallbackQuiz(prompt);
      message = "Demo quiz generated (configure GEMINI_API_KEY or OPENAI_API_KEY for AI generation)";
    }

    return new Response(JSON.stringify({ quiz, message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Failed to generate quiz", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generateFallbackQuiz(prompt: string): GeneratedQuiz {
  const topic = prompt.toLowerCase().includes("calculus") ? "Calculus"
    : prompt.toLowerCase().includes("physics") ? "Physics"
    : prompt.toLowerCase().includes("chemistry") ? "Chemistry"
    : "Mathematics";

  return {
    title: `${topic} Assessment Quiz`,
    description: `A comprehensive quiz covering fundamental ${topic.toLowerCase()} concepts`,
    questions: [
      {
        question_text: `What is the derivative of \\(f(x) = x^3\\)?`,
        question_type: "multiple_choice",
        options: ["\\(3x^2\\)", "\\(x^2\\)", "\\(3x\\)", "\\(x^3 + C\\)"],
        correct_answer: "\\(3x^2\\)",
        points: 2,
        has_math: true,
        order_index: 0,
      },
      {
        question_text: "Newton's Second Law states that Force equals mass times acceleration.",
        question_type: "true_false",
        options: ["True", "False"],
        correct_answer: "True",
        points: 1,
        has_math: false,
        order_index: 1,
      },
      {
        question_text: "What is the value of \\(\\pi\\) to 2 decimal places?",
        question_type: "multiple_choice",
        options: ["3.14", "3.12", "3.16", "3.18"],
        correct_answer: "3.14",
        points: 1,
        has_math: true,
        order_index: 2,
      },
      {
        question_text: "Solve for x: \\(2x + 6 = 14\\)",
        question_type: "short_answer",
        options: null,
        correct_answer: "4",
        points: 2,
        has_math: true,
        order_index: 3,
      },
      {
        question_text: "The integral of a constant \\(c\\) with respect to \\(x\\) is \\(cx + C\\).",
        question_type: "true_false",
        options: ["True", "False"],
        correct_answer: "True",
        points: 1,
        has_math: true,
        order_index: 4,
      },
    ],
  };
}
