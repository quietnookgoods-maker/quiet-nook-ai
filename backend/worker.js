const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") {
      return json({
        ok: true,
        service: "quiet-nook-ai-worker",
        phase: 2,
        mode: "managed_autonomy",
        d1Configured: Boolean(env.DB),
        autonomousExecutionEnabled: false,
      });
    }

    try {
      if (path === "/api/agents" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, name, role, status, enabled, model_provider, model_name, monthly_target, completed_count FROM agents ORDER BY id"
        ).all();
        return json({ ok: true, agents: results });
      }

      if (path === "/api/tasks" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, title, content_type, product_name, owner_agent_id, status, priority, scheduled_for, notes FROM tasks ORDER BY scheduled_for ASC"
        ).all();
        return json({ ok: true, tasks: results });
      }

      if (path === "/api/content" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, task_id, title, content_type, product_name, creator_agent_id, sentry_status, owner_approval_status, caption, hashtags, campaign, duration_seconds, aspect_ratio FROM content_items ORDER BY created_at DESC"
        ).all();
        return json({ ok: true, content: results });
      }

      if (path === "/api/drafts" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          `SELECT id, task_id, agent_id, product_name, draft_type, content, status, created_at
           FROM content_drafts
           ORDER BY created_at DESC`
        ).all();
        return json({ ok: true, drafts: results ?? [] });
      }

      if (path === "/api/approvals" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT a.id, a.content_id, a.decision, a.owner_notes, a.decided_at, c.title, c.product_name, c.owner_approval_status FROM approvals a LEFT JOIN content_items c ON a.content_id = c.id ORDER BY a.created_at DESC"
        ).all();
        return json({ ok: true, approvals: results });
      }

      if (path === "/api/approvals" && request.method === "POST") {
        const body = await request.json();
        const { id, content_id, decision, owner_notes = "" } = body || {};
        if (!id || !content_id || !["approved", "rejected"].includes(decision)) {
          return json(
            { ok: false, error: "Provide id, content_id, and decision ('approved' or 'rejected')." },
            400
          );
        }

        const now = new Date().toISOString();
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE approvals SET decision = ?, owner_notes = ?, decided_at = ? WHERE id = ?"
          ).bind(decision, owner_notes, now, id),
          env.DB.prepare(
            "UPDATE content_items SET owner_approval_status = ? WHERE id = ?"
          ).bind(decision, content_id),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_sentry', 'info', ?, NULL, 0)"
          ).bind(`Owner marked ${content_id} as ${decision}.`),
        ]);

        return json({ ok: true, id, content_id, decision, decided_at: now });
      }

      if (path === "/api/publish/queue" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const {
          content_id,
          media_url,
          scheduled_for = "",
          channel = "instagram",
          owner_confirm = false,
        } = body || {};

        if (!content_id || !media_url || owner_confirm !== true) {
          return json(
            {
              ok: false,
              error: "Publish gate locked: provide content_id, media_url, and owner_confirm: true.",
            },
            400
          );
        }

        const approval = await env.DB.prepare(
          "SELECT decision FROM approvals WHERE content_id = ? ORDER BY decided_at DESC LIMIT 1"
        )
          .bind(content_id)
          .first();
        if (!approval || approval.decision !== "approved") {
          return json(
            {
              ok: false,
              error: "Publish gate locked: item is not owner-approved.",
            },
            403
          );
        }

        const queueId = `pub_${content_id}_${Date.now()}`;
        const now = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_orbit', 'info', ?, NULL, 0)"
          ).bind(
            `Queued ${content_id} for Metricool Brand 9022092 (Asia/Calcutta, ${channel}) with media ${media_url}${scheduled_for ? ` at ${scheduled_for}` : ""}.`
          ),
        ]);

        return json({
          ok: true,
          queue_id: queueId,
          content_id,
          brand_id: "9022092",
          timezone: "Asia/Calcutta",
          channel,
          media_url,
          scheduled_for: scheduled_for || null,
          publish_status: "queued_draft_only",
          queued_at: now,
        });
      }

      if (path === "/api/logs" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, agent_id, level, message, task_id, created_at FROM agent_logs ORDER BY id DESC LIMIT 50"
        ).all();
        return json({ ok: true, logs: results });
      }

      if (path === "/api/agents/generate-draft" && request.method === "POST") {
        try {
          const body = await request.json().catch(() => ({}));
          const product = body.product || "Ribbed Pillar Candle";
          const format = body.format || "Photo Post";
          const taskId = body.task_id || null;

          if (!env.GEMINI_API_KEY) {
            return json({ ok: false, error: "GEMINI_API_KEY is not configured" }, 500);
          }

          const prompt = `You are NOVA (Creative Director) and MUSE (Copywriter) for Quiet Nook Goods, an Indian e-commerce brand selling aesthetic craft kits and decorative candles.
Create 1 Instagram ${format} draft for: "${product}".
Return ONLY valid JSON with these exact keys:
{
  "title": "short internal content title",
  "hook": "first 1-line hook",
  "caption": "warm, cozy Instagram caption with a clear CTA",
  "hashtags": "#QuietNookGoods ... (5-8 relevant tags)",
  "visual_prompt": "detailed photography or Reel scene direction for PIXEL"
}`;

          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: "application/json" },
              }),
            }
          );

          const geminiData = await geminiRes.json().catch(() => ({}));
          if (!geminiRes.ok) {
            return json({ ok: false, step: "gemini", error: geminiData }, geminiRes.status);
          }

          const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
          let draft;
          try {
            draft = JSON.parse(rawText);
          } catch {
            draft = { title: "Draft", hook: "", caption: rawText, hashtags: "", visual_prompt: "" };
          }

          const draftId = `draft_${Date.now()}`;
          const draftType = format.toLowerCase().includes("reel") ? "reel_script" : "photo_post";

          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO content_drafts (id, task_id, agent_id, product_name, draft_type, content, status)
               VALUES (?, ?, 'agent_muse', ?, ?, ?, 'pending_approval')`
            ).bind(draftId, taskId, product, draftType, JSON.stringify(draft)),
            env.DB.prepare(
              `INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo)
               VALUES ('agent_muse', 'info', ?, ?, 0)`
            ).bind(`Drafted ${format} for ${product}: "${draft.title || "Untitled"}" (${draftId})`, taskId),
          ]);

          return json({ ok: true, draft_id: draftId, product, format, draft });
        } catch (err) {
          return json({ ok: false, step: "generate-draft", error: err.message }, 500);
        }
      }

      if (path === "/api/agents/run" && request.method === "POST") {
        const { task_id } = await request.json();
        const task = await env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
          .bind(task_id)
          .first();
        if (!task) {
          return json({ ok: false, error: "Task not found" }, 404);
        }

        const agent = await env.DB.prepare("SELECT * FROM agents WHERE id = ?")
          .bind(task.owner_agent_id)
          .first();
        if (!agent) {
          return json({ ok: false, error: "Agent not found" }, 404);
        }

        const prompt = `Task: ${task.title}\nProduct: ${task.product_name || "Quiet Nook Goods"}\nNotes: ${task.notes || ""}`;
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: agent.system_instructions }] },
              contents: [{ parts: [{ text: prompt }] }],
            }),
          }
        );

        const aiData = await aiRes.json();
        if (!aiRes.ok) {
          return json({ ok: false, error: aiData }, aiRes.status);
        }

        const output =
          aiData?.candidates?.[0]?.content?.parts?.[0]?.text || "No output generated.";
        const draftId = `draft_${Date.now()}`;

        await env.DB.prepare(
          `INSERT INTO content_drafts (id, task_id, agent_id, product_name, draft_type, content, status)
           VALUES (?, ?, ?, ?, 'reel_script', ?, 'pending_approval')`
        )
          .bind(draftId, task_id, task.owner_agent_id, task.product_name || "Quiet Nook Goods", output)
          .run();

        await env.DB.prepare("UPDATE tasks SET status = 'awaiting_owner_approval' WHERE id = ?")
          .bind(task_id)
          .run();

        return json({ ok: true, task_id, draft_id: draftId, agent: agent.name, output });
      }

      if (path === "/api/media/draft" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const { draft_id, media_url, media_type = "image", provider = "manual_upload" } = body || {};
        if (!draft_id || !media_url) {
          return json({ ok: false, error: "Provide draft_id and media_url." }, 400);
        }

        const existing = await env.DB.prepare(
          "SELECT id, task_id FROM content_drafts WHERE id = ?"
        )
          .bind(draft_id)
          .first();
        if (!existing) {
          return json({ ok: false, error: "Draft not found" }, 404);
        }

        const mediaId = `media_${Date.now()}`;
        await env.DB.prepare(
          `INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo)
           VALUES ('agent_pixel', 'info', ?, ?, 0)`
        )
          .bind(`Attached ${media_type} draft (${mediaId}) via ${provider}: ${media_url}`, existing.task_id)
          .run();

        return json({
          ok: true,
          media_id: mediaId,
          draft_id,
          media_type,
          media_url,
          media_status: "draft_ready",
          publish_status: "locked",
        });
      }

      return json({ ok: false, error: "Not found" }, 404);
    } catch (err) {
      return json({ ok: false, error: err.message }, 500);
    }
  },
};
