import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ==================================================
// DELTA DEUTSCH ACADEMY
// SECURE STUDENT APP ACCESS SYSTEM
// Founder & CEO: MD SHAFIUL ALAM
// ==================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const STORAGE_BUCKET = "academy-apps";

const APP_FILES: Record<string, string> = {
  "wordbook": "wordbook/German-A1-Wordbook-v2(1).html",
  "email-studio": "Sentence Structure/DELTA_A1_SENTENCE_MASTER (1).html",
  "textbook": "textbook/DELTA_DEUTSCH_ACADEMY_German_A1_Master_Book_v8.html",
  "word-racer": "word-racer/Delta_German_Word_Racer_v5.html",
  "german-a1-drill": "German A1 Drill/Delta-Deutsch-A1-Master-Drill.html",
  "zeit-quest": "Delta Zeit Quest/Delta Zeit Quest .html",
  "skating-drill": "DELTA_DEUTSCH_A1_SKATING_DRILL/DELTA_DEUTSCH_A1_SKATING_DRILL.html",
  "self-introduction": "DELTA_GERMAN_SELF_INTRODUCTION_GAME/DELTA_GERMAN_SELF_INTRODUCTION_GAME.html",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const requestData = await req.json();
    const password = requestData.password;
    const action = requestData.action;
    const app = requestData.app;

    const commonPassword = Deno.env.get("APP_COMMON_PASSWORD");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!commonPassword || !supabaseUrl || !serviceRoleKey) {
      console.error("Server configuration missing");
      return jsonResponse({ error: "Server configuration missing" }, 500);
    }

    if (typeof password !== "string" || password !== commonPassword) {
      return jsonResponse({ error: "Incorrect academy password" }, 401);
    }

    if (action === "check") {
      return jsonResponse({
        success: true,
        message: "Academy access verified",
        academy: "DELTA DEUTSCH ACADEMY",
        founder: "MD SHAFIUL ALAM",
        availableApps: Object.keys(APP_FILES).length
      });
    }

    if (
      action !== "open" ||
      typeof app !== "string" ||
      !Object.prototype.hasOwnProperty.call(APP_FILES, app)
    ) {
      return jsonResponse({ error: "Invalid app selection" }, 400);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const filePath = APP_FILES[app];
    const { data, error } = await supabase
      .storage
      .from(STORAGE_BUCKET)
      .download(filePath);

    if (error || !data) {
      console.error("App download failed:", app, error?.message);
      return jsonResponse({
        error: "Unable to load app",
        app,
        details: error?.message ?? "File not found"
      }, 404);
    }

    return new Response(data, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": "inline",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("DELTA DEUTSCH ACADEMY ACCESS ERROR:", error);
    return jsonResponse({ error: "Invalid request" }, 400);
  }
});
