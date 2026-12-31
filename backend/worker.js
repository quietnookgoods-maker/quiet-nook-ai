const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const GEMINI_MODEL = "gemini-2.5-flash";

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
  });
}

async function callGemini(apiKey, payload) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}


async function publishApprovedDrafts(env) {
  if (!env.DB || !env.METRICOOL_USER_TOKEN) return;

  const { results } = await env.DB.prepare(
    `SELECT id, task_id, product_name, content, media_url
     FROM content_drafts
     WHERE status = 'approved'
       AND media_url IS NOT NULL
       AND media_url != ''
     ORDER BY created_at ASC
     LIMIT 1`
  ).all();

  const draft = results?.[0];
  if (!draft) return;

  const res = await fetch("https://app.metricool.com/api/v2/scheduler/posts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Mc-Auth": env.METRICOOL_USER_TOKEN
    },
    body: JSON.stringify({
      blogId: Number(env.METRICOOL_BRAND_ID || 9022092),
      text: draft.content,
      media: [draft.media_url],
      providers: ["instagram"]
    })
  });

  if (!res.ok) {
    await env.DB.prepare(
      "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_orbit', 'error', ?, ?, 0)"
    ).bind("Metricool publish failed (" + res.status + ") for " + draft.id, draft.task_id || null).run();
    return;
  }

  await env.DB.batch([
    env.DB.prepare("UPDATE content_drafts SET status = 'published' WHERE id = ?").bind(draft.id),
    env.DB.prepare(
      "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_orbit', 'info', ?, ?, 0)"
    ).bind("Published " + draft.id + " to Instagram via Metricool", draft.task_id || null)
  ]);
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
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        autonomousExecutionEnabled: false,
      });
    }

    if (!env.DB) {
      return json({ ok: false, error: "D1 binding DB is not configured." }, 500);
    }

    try {
      // AGENTS
      if (path === "/api/agents" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, name, role, status, enabled, model_provider, model_name, monthly_target, completed_count FROM agents ORDER BY id"
        ).all();
        return json({ ok: true, agents: results ?? [] });
      }

      // TASKS
      if (path === "/api/tasks" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, title, content_type, product_name, owner_agent_id, status, priority, scheduled_for, notes FROM tasks ORDER BY scheduled_for ASC, id ASC"
        ).all();
        return json({ ok: true, tasks: results ?? [] });
      }

      if (path === "/api/tasks" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const {
          id,
          title,
          content_type = "static_post",
          product_name = "Quiet Nook Goods",
          owner_agent_id = "agent_muse",
          status = "queued",
          priority = "normal",
          scheduled_for = null,
          notes = "",
        } = body || {};

        if (!title || !String(title).trim()) {
          return json({ ok: false, error: "Provide a task title." }, 400);
        }

        const taskId = id || `task_${Date.now()}`;
        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO tasks (id, title, content_type, product_name, owner_agent_id, status, priority, scheduled_for, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            taskId,
            String(title).trim(),
            content_type,
            product_name,
            owner_agent_id,
            status,
            priority,
            scheduled_for,
            notes
          ),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES (?, 'info', ?, ?, 0)"
          ).bind(owner_agent_id, `Created task ${taskId}: ${String(title).trim()}`, taskId),
        ]);

        const created = await env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
          .bind(taskId)
          .first();
        return json({ ok: true, task_id: taskId, task: created }, 201);
      }

      const taskMatch = path.match(/^\/api\/tasks\/([^/]+)$/);
      if (taskMatch && request.method === "PATCH") {
        const taskId = decodeURIComponent(taskMatch[1]);
        const body = await request.json().catch(() => ({}));
        const allowed = [
          "title",
          "content_type",
          "product_name",
          "owner_agent_id",
          "status",
          "priority",
          "scheduled_for",
          "notes",
        ];
        const sets = [];
        const values = [];

        for (const key of allowed) {
          if (Object.prototype.hasOwnProperty.call(body, key)) {
            sets.push(`${key} = ?`);
            values.push(body[key]);
          }
        }

        if (sets.length === 0) {
          return json({ ok: false, error: "No valid task fields provided to update." }, 400);
        }

        const existing = await env.DB.prepare("SELECT id FROM tasks WHERE id = ?")
          .bind(taskId)
          .first();
        if (!existing) {
          return json({ ok: false, error: "Task not found." }, 404);
        }

        values.push(taskId);
        await env.DB.prepare(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`)
          .bind(...values)
          .run();

        const updated = await env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
          .bind(taskId)
          .first();
        return json({ ok: true, task: updated });
      }

      if (taskMatch && request.method === "DELETE") {
        const taskId = decodeURIComponent(taskMatch[1]);
        const existing = await env.DB.prepare("SELECT id FROM tasks WHERE id = ?")
          .bind(taskId)
          .first();
        if (!existing) {
          return json({ ok: false, error: "Task not found." }, 404);
        }
        await env.DB.prepare("DELETE FROM tasks WHERE id = ?").bind(taskId).run();
        return json({ ok: true, deleted_id: taskId });
      }

      // CONTENT
      if (path === "/api/content" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, task_id, title, content_type, product_name, creator_agent_id, sentry_status, owner_approval_status, caption, hashtags, campaign, duration_seconds, aspect_ratio FROM content_items ORDER BY created_at DESC"
        ).all();
        return json({ ok: true, content: results ?? [] });
      }

      // DRAFTS
      if (path === "/api/drafts" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, task_id, agent_id, product_name, draft_type, content, status, media_url, media_status, created_at FROM content_drafts ORDER BY created_at DESC"
        ).all();
        return json({ ok: true, drafts: results ?? [] });
      }

      // APPROVALS
      if (path === "/api/approvals" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT a.id, a.content_id, a.decision, a.owner_notes, a.decided_at, c.title, c.product_name, c.owner_approval_status FROM approvals a LEFT JOIN content_items c ON a.content_id = c.id ORDER BY a.created_at DESC"
        ).all();
        return json({ ok: true, approvals: results ?? [] });
      }

      if (path === "/api/approvals" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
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
          env.DB.prepare("UPDATE content_items SET owner_approval_status = ? WHERE id = ?")
            .bind(decision, content_id),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_sentry', 'info', ?, NULL, 0)"
          ).bind(`Owner marked ${content_id} as ${decision}.`),
        ]);

        return json({ ok: true, id, content_id, decision, decided_at: now });
      }

      // PUBLISH QUEUE (DRAFT STAGING ONLY; AUTO-PUBLISH LOCKED)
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
            { ok: false, error: "Publish gate locked: item is not owner-approved." },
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

      // LOGS
      if (path === "/api/logs" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, agent_id, level, message, task_id, created_at FROM agent_logs ORDER BY id DESC LIMIT 50"
        ).all();
        return json({ ok: true, logs: results ?? [] });
      }

      // MUSE / NOVA DRAFT GENERATOR
      if (path === "/api/agents/generate-draft" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const product = body.product || "Ribbed Pillar Candle";
        const format = body.format || "Photo Post";
        const taskId = body.task_id || null;

        if (!env.GEMINI_API_KEY) {
          return json({ ok: false, error: "GEMINI_API_KEY is not configured" }, 500);
        }

        const prompt = `You are NOVA (Creative Director) and MUSE (Copywriter) for Quiet Nook Goods, an Indian e-commerce brand selling aesthetic craft kits and decorative candles. Create 1 Instagram ${format} draft for: "${product}". Return ONLY valid JSON with these exact keys: {"title": "short internal content title", "hook": "first 1-line hook", "caption": "warm, cozy Instagram caption with a clear CTA", "hashtags": "#QuietNookGoods ... (5-8 relevant tags)", "visual_prompt": "detailed photography or Reel scene direction for PIXEL"}`;

        const geminiRes = await callGemini(env.GEMINI_API_KEY, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        });

        if (!geminiRes.ok) {
          return json({ ok: false, step: "gemini", error: geminiRes.data }, geminiRes.status);
        }

        const rawText = geminiRes.data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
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
            `INSERT INTO content_drafts (id, task_id, agent_id, product_name, draft_type, content, status, media_status)
             VALUES (?, ?, 'agent_muse', ?, ?, ?, 'pending_approval', 'pending_media')`
          ).bind(draftId, taskId, product, draftType, JSON.stringify(draft)),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_muse', 'info', ?, ?, 0)"
          ).bind(`Drafted ${format} for ${product}: "${draft.title || "Untitled"}" (${draftId})`, taskId),
        ]);

        return json({ ok: true, draft_id: draftId, product, format, draft });
      }

      // AGENT TASK RUNNER
      if (path === "/api/agents/run" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const taskId = body.task_id;
        if (!taskId) {
          return json({ ok: false, error: "Provide task_id." }, 400);
        }
        if (!env.GEMINI_API_KEY) {
          return json({ ok: false, error: "GEMINI_API_KEY is not configured" }, 500);
        }

        const task = await env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
          .bind(taskId)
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
        const aiRes = await callGemini(env.GEMINI_API_KEY, {
          systemInstruction: { parts: [{ text: agent.system_instructions || "" }] },
          contents: [{ parts: [{ text: prompt }] }],
        });

        if (!aiRes.ok) {
          return json({ ok: false, error: aiRes.data }, aiRes.status);
        }

        const output = aiRes.data?.candidates?.[0]?.content?.parts?.[0]?.text || "No output generated.";
        const draftId = `draft_${Date.now()}`;

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO content_drafts (id, task_id, agent_id, product_name, draft_type, content, status, media_status)
             VALUES (?, ?, ?, ?, 'reel_script', ?, 'pending_approval', 'pending_media')`
          ).bind(draftId, taskId, task.owner_agent_id, task.product_name || "Quiet Nook Goods", output),
          env.DB.prepare("UPDATE tasks SET status = 'awaiting_owner_approval' WHERE id = ?")
            .bind(taskId),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES (?, 'info', ?, ?, 0)"
          ).bind(task.owner_agent_id, `Completed task ${taskId} -> draft ${draftId}`, taskId),
        ]);

        return json({ ok: true, task_id: taskId, draft_id: draftId, agent: agent.name, output });
      }

      // PIXEL MEDIA ATTACHMENT (SAVES ON DRAFTS + LOGS)
      if (path === "/api/media/draft" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const { draft_id, media_url, media_type = "image", provider = "manual_upload" } = body || {};

        if (!draft_id || !media_url) {
          return json({ ok: false, error: "Provide draft_id and media_url." }, 400);
        }

        const existing = await env.DB.prepare("SELECT id, task_id FROM content_drafts WHERE id = ?")
          .bind(draft_id)
          .first();
        if (!existing) {
          return json({ ok: false, error: "Draft not found" }, 404);
        }

        const mediaId = `media_${Date.now()}`;
        await env.DB.batch([
          env.DB.prepare(
            "UPDATE content_drafts SET media_url = ?, media_status = 'draft_ready' WHERE id = ?"
          ).bind(media_url, draft_id),
          env.DB.prepare(
            "INSERT INTO agent_logs (agent_id, level, message, task_id, is_demo) VALUES ('agent_pixel', 'info', ?, ?, 0)"
          ).bind(`Attached ${media_type} draft (${mediaId}) via ${provider}: ${media_url}`, existing.task_id),
        ]);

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
,
  async scheduled(event, env, ctx) {
    ctx.waitUntil(publishApprovedDrafts(env));
  }
}
