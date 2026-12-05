// =========================================================
// AI 助手：DeepSeek 接入（依据官方文档 api-docs.deepseek.com）
//
// · 接口：POST https://api.deepseek.com/chat/completions（OpenAI 兼容）
// · 模型：deepseek-flash（默认）/ deepseek-v4-pro
//   注：旧的 deepseek-chat / deepseek-reasoner 已于 2026-07-24 弃用
// · 思考模式：thinking 省略时默认开启，因此默认显式关闭以保证速度
// · 流式：SSE，delta.content / delta.reasoning_content，data: [DONE] 结束
// · 密钥：仅存本机 localStorage，请求由浏览器直连官方域名
// =========================================================

import { t, getLang, pick } from '../core/i18n.js';
import { icon } from '../ui/icons.js';
import { el, html, raw } from '../core/dom.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { renderMarkdown } from '../ui/markdown.js';
import { haptic } from '../core/haptics.js';
import { openTodos, recentNotes, todoOps, noteOps } from '../core/repo.js';
import { excerpt, describeDue } from '../core/utils.js';

const ENDPOINT = 'https://api.deepseek.com/chat/completions';
const KEY_STORE = 'fn.ai.key';
const CFG_STORE = 'fn.ai.cfg';

export const MODELS = [
  { id: 'deepseek-flash', label: 'ai.model.flash' },
  { id: 'deepseek-v4-pro', label: 'ai.model.pro' }
];

/* ---------------- 配置 ---------------- */

export function getKey() {
  try {
    return localStorage.getItem(KEY_STORE) || '';
  } catch (e) {
    return '';
  }
}

export function setKey(value) {
  try {
    if (value) localStorage.setItem(KEY_STORE, value);
    else localStorage.removeItem(KEY_STORE);
  } catch (e) {
    /* ignore */
  }
}

export function getConfig() {
  const base = { model: 'deepseek-flash', thinking: false, context: true };
  try {
    const saved = JSON.parse(localStorage.getItem(CFG_STORE) || 'null');
    if (saved && typeof saved === 'object') Object.assign(base, saved);
  } catch (e) {
    /* ignore */
  }
  if (!MODELS.some((m) => m.id === base.model)) base.model = 'deepseek-flash';
  return base;
}

export function setConfig(patch) {
  const next = { ...getConfig(), ...patch };
  try {
    localStorage.setItem(CFG_STORE, JSON.stringify(next));
  } catch (e) {
    /* ignore */
  }
  return next;
}

export function hasKey() {
  return !!getKey();
}

/** 掩码显示：sk-1234••••abcd */
export function maskKey(key) {
  if (!key) return '';
  if (key.length <= 10) return '••••••';
  return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}

/* ---------------- 错误 ---------------- */

export class AIError extends Error {
  constructor(code, status = 0, detail = '') {
    super(detail || code);
    this.name = 'AIError';
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
  get message_i18n() {
    const key = `ai.err.${this.code}`;
    const base = t(key);
    return this.detail && this.code !== 'network' ? `${base}（${this.detail}）` : base;
  }
}

/* ---------------- 请求 ---------------- */

/**
 * chat({ messages, onDelta, onReasoning, signal, json, maxTokens, temperature, stream })
 * 返回 { content, reasoning, usage }
 */
export async function chat(opts) {
  const key = getKey();
  if (!key) throw new AIError('nokey');
  const cfg = getConfig();

  const body = {
    model: cfg.model,
    messages: opts.messages,
    stream: opts.stream !== false
  };
  if (body.stream) body.stream_options = { include_usage: true };
  // 文档：thinking 省略时默认开启；这里显式声明，兼顾速度与可控性
  body.thinking = cfg.thinking ? { type: 'enabled' } : { type: 'disabled' };
  if (cfg.thinking) body.reasoning_effort = 'high';
  if (opts.maxTokens) body.max_tokens = opts.maxTokens;
  if (typeof opts.temperature === 'number') body.temperature = opts.temperature;
  if (opts.json) body.response_format = { type: 'json_object' };

  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        Accept: body.stream ? 'text/event-stream' : 'application/json'
      },
      body: JSON.stringify(body),
      signal: opts.signal
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new AIError('abort');
    throw new AIError('network');
  }

  if (!res.ok) {
    let detail = '';
    try {
      const j = await res.json();
      detail = (j && j.error && (j.error.message || j.error.code)) || '';
    } catch (e) {
      /* ignore */
    }
    const s = res.status;
    const code = s === 401 ? '401' : s === 402 ? '402' : s === 429 ? '429' : s === 400 ? '400' : s === 422 ? '422' : s >= 500 ? '5xx' : 'network';
    throw new AIError(code, s, String(detail).slice(0, 160));
  }

  if (!body.stream) {
    const j = await res.json();
    const msg = (j.choices && j.choices[0] && j.choices[0].message) || {};
    return { content: msg.content || '', reasoning: msg.reasoning_content || '', usage: j.usage || null };
  }

  if (!res.body) throw new AIError('empty');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let content = '';
  let reasoning = '';
  let usage = null;

  const consume = (line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    let j;
    try {
      j = JSON.parse(payload);
    } catch (e) {
      return;
    }
    const delta = j.choices && j.choices[0] && j.choices[0].delta;
    if (delta) {
      if (delta.content) {
        content += delta.content;
        if (opts.onDelta) opts.onDelta(delta.content, content);
      }
      if (delta.reasoning_content) {
        reasoning += delta.reasoning_content;
        if (opts.onReasoning) opts.onReasoning(delta.reasoning_content, reasoning);
      }
    }
    if (j.usage) usage = j.usage;
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        consume(buffer.slice(0, idx));
        buffer = buffer.slice(idx + 1);
      }
    }
    if (buffer) consume(buffer);
  } catch (err) {
    if (err && err.name === 'AbortError') throw new AIError('abort');
    throw new AIError('network');
  }

  return { content, reasoning, usage };
}

/** 连接测试 */
export async function testConnection() {
  const res = await chat({
    stream: false,
    maxTokens: 24,
    temperature: 0,
    messages: [
      { role: 'system', content: 'You are a connectivity probe. Reply with the single word OK.' },
      { role: 'user', content: 'ping' }
    ]
  });
  return res;
}

/* ---------------- 提示词 ---------------- */

function langRule() {
  return getLang() === 'zh' ? '请用简体中文回答。' : 'Respond in English.';
}

function contextBlock(useContext) {
  if (!useContext) return '';
  const open = openTodos(12);
  const recent = recentNotes(4);
  if (!open.length && !recent.length) return '';
  const zh = getLang() === 'zh';
  let s = zh ? '\n\n【我的待办】\n' : '\n\n[My open tasks]\n';
  s += open
    .map((x) => {
      const due = x.due ? describeDue(x.due, getLang()) : null;
      return `- ${x.title}${due ? `（${due.text}）` : ''}`;
    })
    .join('\n');
  if (recent.length) {
    s += zh ? '\n\n【我的最近笔记】\n' : '\n\n[My recent notes]\n';
    s += recent
      .map((n) => `- ${n.title || (zh ? '无标题' : 'Untitled')}：${excerpt(n.body, 120)}`)
      .join('\n');
  }
  return s;
}

function buildMessages(kind, payload, useContext) {
  const zh = getLang() === 'zh';
  const ctx = contextBlock(useContext);

  switch (kind) {
    case 'explain': {
      const q = payload.quote;
      const quote = pick({ zh: q.zh, en: q.en });
      const author = pick(q.author);
      const work = pick(q.work);
      return [
        {
          role: 'system',
          content:
            (zh
              ? '你是一位科学哲学与批判性思维导师。解读名言时要准确、有洞见、联系实际；不确定的出处或背景请直接说明，不要编造。'
              : 'You are a mentor in philosophy of science and critical thinking. Interpret quotes accurately and insightfully; if unsure about a source or background, say so rather than inventing it.') +
            langRule()
        },
        {
          role: 'user',
          content:
            (zh
              ? `请解读这句名言：\n「${quote}」\n—— ${author}${work ? `《${work}》` : ''}\n\n`
              : `Interpret this quote:\n"${quote}"\n— ${author}${work ? `, ${work}` : ''}\n\n`) +
            (zh
              ? '用 Markdown 输出，包含四个小节：\n## 这句话在说什么\n## 背景\n## 怎么用（结合我的待办与笔记，如果上面提供了）\n## 一句话行动\n控制在 400 字以内。'
              : 'Reply in Markdown with four sections:\n## What it means\n## Background\n## How to use it (tie it to my tasks and notes if provided above)\n## One-line action\nKeep it under 300 words.') +
            ctx
        }
      ];
    }

    case 'polish':
      return [
        {
          role: 'system',
          content:
            (zh
              ? '你是一位资深编辑。润色笔记时保留原意与语气，修正错别字与语法，理顺结构与分段，适度使用 Markdown（标题、列表、加粗）。只输出润色后的正文，不要任何解释或开场白。'
              : 'You are a senior editor. Polish the note while preserving meaning and voice: fix typos and grammar, improve structure and paragraphing, use light Markdown (headings, lists, bold). Output only the polished body, no explanations or preamble.') +
            langRule()
        },
        {
          role: 'user',
          content: `${payload.note.title ? (zh ? `标题：${payload.note.title}\n\n` : `Title: ${payload.note.title}\n\n`) : ''}${payload.note.body}`
        }
      ];

    case 'summarize':
      return [
        {
          role: 'system',
          content:
            (zh
              ? '你是一位擅长提炼要点的笔记助手。输出 3-5 条要点，每条一行并以 "- " 开头，最后一行用 "> 一句话结论：…" 收尾。只输出要点，不要解释。'
              : 'You are a note assistant that distills key points. Output 3-5 bullets, each on its own line starting with "- ", and finish with "> Bottom line: …". Output only the bullets.') +
            langRule()
        },
        {
          role: 'user',
          content: `${payload.note.title ? (zh ? `标题：${payload.note.title}\n\n` : `Title: ${payload.note.title}\n\n`) : ''}${payload.note.body}`
        }
      ];

    case 'title':
      return [
        {
          role: 'system',
          content:
            (zh
              ? '你为笔记拟标题。标题不超过 14 个字，准确、有信息量，只输出标题本身，不要引号、书名号或任何解释。'
              : 'You write note titles. At most 8 words, accurate and informative. Output only the title, no quotes or explanation.') +
            langRule()
        },
        { role: 'user', content: payload.note.body.slice(0, 2000) }
      ];

    case 'suggest':
      return [
        {
          role: 'system',
          content:
            (zh
              ? '你是一位务实的效率顾问。建议必须具体、可执行、以动词开头，不重复已有待办。只输出合法 JSON，不要 Markdown 或其他说明。'
              : 'You are a pragmatic productivity coach. Suggestions must be concrete, actionable, start with a verb, and not duplicate existing tasks. Output valid JSON only, no Markdown.') +
            langRule()
        },
        {
          role: 'user',
          content:
            (zh
              ? `今天是 ${new Date().toLocaleDateString('zh-CN')}。请根据我的待办与笔记，建议 3-5 条新的下一步待办。\n\n输出格式：\n{"tasks":[{"title":"动词开头的具体行动，不超过 24 字","why":"一句话理由","priority":1|2|3,"due":"today|tomorrow|week|none"}]}\npriority 1 表示重要紧急，3 表示低。`
              : `Today is ${new Date().toLocaleDateString('en-US')}. Based on my tasks and notes, suggest 3-5 new next-step tasks.\n\nOutput format:\n{"tasks":[{"title":"concrete action starting with a verb, under 12 words","why":"one-line reason","priority":1|2|3,"due":"today|tomorrow|week|none"}]}\npriority 1 = urgent & important, 3 = low.`) +
            ctx +
            (ctx ? '' : zh ? '\n\n（我还没有待办和笔记，请给出通用的效率建议。）' : '\n\n(I have no tasks or notes yet; give general productivity suggestions.)')
        }
      ];

    default:
      throw new AIError('400');
  }
}

const TITLES = {
  explain: 'ai.explain',
  polish: 'ai.polish',
  summarize: 'ai.summarize',
  title: 'ai.title',
  suggest: 'ai.suggest'
};

/* ---------------- AI 面板 ---------------- */

/**
 * openAI({ kind, quote, note, onReplace, onAppend, onTitle })
 * kind: explain | polish | summarize | title | suggest
 */
export function openAI(opts = {}) {
  const { kind = 'explain', quote, note, onReplace, onAppend, onTitle } = opts;
  const cfg = getConfig();
  let useContext = cfg.context !== false;

  const body = el(
    html`<div class="stack stack--sm">
      <div data-role="head"></div>
      <div data-role="output-wrap"></div>
      <div data-role="actions"></div>
    </div>`
  );

  const footer = el(
    html`<div style="display:flex;gap:10px;width:100%">
      <button type="button" class="btn btn--soft" data-role="stop" style="flex:1" disabled>${raw(icon('stop'))}<span>${t('ai.stop')}</span></button>
      <button type="button" class="btn btn--primary" data-role="again" style="flex:1.4" disabled>${raw(icon('refresh'))}<span>${t('ai.regenerate')}</span></button>
    </div>`
  );

  const sheet = openSheet({
    title: t(TITLES[kind] || 'ai.title'),
    body,
    footer,
    tall: kind === 'suggest' || kind === 'explain'
  });

  const head = body.querySelector('[data-role="head"]');
  const wrap = body.querySelector('[data-role="output-wrap"]');
  const actions = body.querySelector('[data-role="actions"]');
  const stopBtn = footer.querySelector('[data-role="stop"]');
  const againBtn = footer.querySelector('[data-role="again"]');

  /* 没有密钥：引导配置 */
  if (!hasKey()) {
    footer.hidden = true;
    head.innerHTML = '';
    wrap.innerHTML = '';
    wrap.appendChild(
      el(
        html`<div class="empty" style="padding:26px 8px">
          <div class="dialog__icon" style="background:var(--ai-soft);color:var(--ai)">${raw(icon('key'))}</div>
          <h3 class="empty__title">${t('ai.noKey.title')}</h3>
          <p class="empty__desc">${t('ai.noKey.desc')}</p>
          <button type="button" class="btn btn--primary" data-role="config">${t('ai.noKey.go')}</button>
        </div>`
      )
    );
    wrap.querySelector('[data-role="config"]').addEventListener('click', () => {
      sheet.close();
      openAISettings();
    });
    return sheet;
  }

  /* 上下文说明 */
  const showContextToggle = kind === 'explain' || kind === 'suggest';
  head.innerHTML =
    html`<div class="callout callout--ai">
      ${raw(icon('sparkle'))}
      <span>${t('ai.privacy')} · ${t(getConfig().model === 'deepseek-v4-pro' ? 'ai.model.pro' : 'ai.model.flash')}</span>
    </div>` +
    (showContextToggle
      ? html`<div class="row" style="margin-top:10px;border-radius:var(--r-md);background:var(--surface-2);border:0">
          <span class="row__main">
            <span class="row__title">${t('ai.context')}</span>
            <span class="row__sub">${t('ai.context.desc')}</span>
          </span>
          <button type="button" class="switch" role="switch" data-role="ctx" aria-checked="${useContext ? 'true' : 'false'}"></button>
        </div>`
      : '');

  if (showContextToggle) {
    const sw = head.querySelector('[data-role="ctx"]');
    sw.addEventListener('click', () => {
      useContext = !useContext;
      sw.setAttribute('aria-checked', String(useContext));
      setConfig({ context: useContext });
      haptic('light');
    });
  }

  const output = el(
    html`<div class="ai-output" data-placeholder="${t('ai.placeholder')}" style="white-space:pre-wrap"></div>`
  );
  const think = el(
    html`<details class="ai-think" hidden><summary>${t('ai.thinking.label')}</summary><div class="ai-think__body"></div></details>`
  );
  wrap.append(think, output);

  let controller = null;
  let running = false;
  let lastResult = '';

  const setBusy = (busy) => {
    running = busy;
    stopBtn.disabled = !busy;
    stopBtn.hidden = !busy;
    againBtn.disabled = busy;
    againBtn.style.flex = busy ? '1.4' : '1';
    output.classList.toggle('is-streaming', busy);
  };

  function showError(err) {
    const msg = err instanceof AIError ? err.message_i18n : String(err.message || err);
    const box = el(
      html`<div class="ai-error">${raw(icon('alert'))}<div><b>${t('ai.test.fail')}</b><br>${msg}</div></div>`
    );
    wrap.appendChild(box);
    if (err instanceof AIError && (err.code === '401' || err.code === 'nokey')) {
      const fix = el(
        html`<button type="button" class="btn btn--soft btn--sm" style="margin-top:10px">${raw(icon('key'))}<span>${t('ai.noKey.go')}</span></button>`
      );
      fix.addEventListener('click', () => {
        sheet.close();
        openAISettings();
      });
      box.querySelector('div').appendChild(fix);
    }
  }

  function renderActions(result) {
    actions.innerHTML = '';
    if (!result) return;
    const add = (label, iconName, fn, cls = 'btn--soft') => {
      const b = el(
        html`<button type="button" class="btn ${cls} btn--sm">${raw(icon(iconName))}<span>${label}</span></button>`
      );
      b.addEventListener('click', fn);
      actions.appendChild(b);
      return b;
    };

    const copy = () => {
      navigator.clipboard?.writeText(result).then(
        () => toast(t('common.copied')),
        () => toast(t('common.retry'), { type: 'error' })
      );
    };

    if (kind === 'title') {
      add(t('ai.result.useTitle'), 'check', () => {
        if (onTitle) onTitle(result);
        toast(t('common.done'));
        sheet.close();
      }, 'btn--primary');
      add(t('ai.result.copy'), 'copy', copy);
      return;
    }

    if (kind === 'polish' && onReplace) {
      add(t('ai.result.replace'), 'check', () => {
        onReplace(result);
        sheet.close();
      }, 'btn--primary');
    }
    if ((kind === 'polish' || kind === 'summarize') && onAppend) {
      add(t('ai.result.append'), 'plus', () => {
        onAppend(result);
        sheet.close();
      }, kind === 'summarize' ? 'btn--primary' : 'btn--soft');
    }
    add(t('ai.result.copy'), 'copy', copy);
    add(t('ai.result.newNote'), 'note', async () => {
      await noteOps.create({
        title: kind === 'explain' && quote ? pick(quote.author) : note?.title || '',
        body: result,
        tags: [kind === 'explain' ? 'quote' : 'ai']
      });
      toast(t('ai.createdNote'));
    });
  }

  function renderSuggestions(result) {
    actions.innerHTML = '';
    let parsed = null;
    try {
      const cleaned = result.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      parsed = JSON.parse(cleaned);
    } catch (e) {
      parsed = null;
    }
    const list = parsed && Array.isArray(parsed.tasks) ? parsed.tasks.slice(0, 6) : [];
    if (!list.length) {
      renderActions(result);
      return;
    }

    const head = el(
      html`<div class="section__head" style="margin:14px 0 8px"><h3 class="section__title">${t('ai.suggest.title')}</h3></div>`
    );
    actions.appendChild(head);

    const dueMap = { today: 0, tomorrow: 1, week: 7 };
    const items = list
      .map((item) => ({
        title: String(item.title || '').trim().slice(0, 120),
        why: String(item.why || '').trim().slice(0, 160),
        priority: [1, 2, 3].includes(Number(item.priority)) ? Number(item.priority) : 2,
        due: dueMap[item.due] !== undefined ? Date.now() + dueMap[item.due] * 86400000 : null
      }))
      .filter((x) => x.title);

    const nodes = items.map((item) => {
      const node = el(
        html`<button type="button" class="ai-suggest">
          <span class="ai-suggest__plus">${raw(icon('plus'))}</span>
          <span style="flex:1;min-width:0">
            <span class="ai-suggest__title">${item.title}</span>
            ${item.why ? html`<span class="ai-suggest__why">${item.why}</span>` : ''}
          </span>
        </button>`
      );
      node.addEventListener('click', async () => {
        if (node.classList.contains('is-added')) return;
        node.classList.add('is-added');
        node.querySelector('.ai-suggest__plus').innerHTML = icon('check');
        await todoOps.create({ title: item.title, note: item.why, priority: item.priority, due: item.due });
        haptic('success');
        toast(t('ai.suggest.added'), { duration: 1400 });
      });
      actions.appendChild(node);
      return node;
    });

    const all = el(
      html`<button type="button" class="btn btn--primary btn--block" style="margin-top:12px">${raw(icon('plus'))}<span>${t('ai.suggest.addAll')}</span></button>`
    );
    all.addEventListener('click', async () => {
      const pending = nodes.filter((n) => !n.classList.contains('is-added'));
      if (!pending.length) return;
      for (const node of pending) node.click();
      all.remove();
    });
    actions.appendChild(all);
  }

  async function run() {
    if (running) return;
    wrap.querySelectorAll('.ai-error').forEach((n) => n.remove());
    actions.innerHTML = '';
    output.textContent = '';
    output.style.whiteSpace = 'pre-wrap';
    think.hidden = true;
    think.querySelector('.ai-think__body').textContent = '';
    think.open = false;
    lastResult = '';
    setBusy(true);
    controller = new AbortController();

    let messages;
    try {
      messages = buildMessages(kind, { quote, note }, useContext);
    } catch (e) {
      setBusy(false);
      showError(e);
      return;
    }

    const started = Date.now();
    try {
      const res = await chat({
        messages,
        json: kind === 'suggest',
        signal: controller.signal,
        maxTokens: kind === 'suggest' ? 1200 : 2000,
        onDelta: (_chunk, all) => {
          output.textContent = all;
          sheet.body.scrollTop = sheet.body.scrollHeight;
        },
        onReasoning: (_chunk, all) => {
          think.hidden = false;
          think.querySelector('.ai-think__body').textContent = all;
        }
      });

      lastResult = (res.content || '').trim();
      if (!lastResult) {
        if (res.reasoning) {
          think.hidden = false;
          think.open = true;
        }
        throw new AIError('empty');
      }

      // 完成后渲染 Markdown
      if (kind === 'suggest') {
        output.style.display = 'none';
      } else {
        output.classList.add('md');
        output.style.whiteSpace = '';
        output.innerHTML = renderMarkdown(lastResult);
      }

      if (kind === 'suggest') renderSuggestions(lastResult);
      else renderActions(lastResult);

      if (res.usage && res.usage.total_tokens) {
        actions.appendChild(
          el(html`<p class="ai-status" style="margin-top:10px">${t('ai.tokens', { n: res.usage.total_tokens })} · ${((Date.now() - started) / 1000).toFixed(1)}s</p>`)
        );
      }
      haptic('success');
    } catch (err) {
      if (err instanceof AIError && err.code === 'abort') {
        toast(t('ai.err.abort'), { type: 'info', duration: 1400 });
        if (output.textContent.trim()) {
          lastResult = output.textContent.trim();
          output.classList.add('md');
          output.style.whiteSpace = '';
          output.innerHTML = renderMarkdown(lastResult);
          if (kind === 'suggest') renderSuggestions(lastResult);
          else renderActions(lastResult);
        }
      } else {
        showError(err);
        haptic('error');
      }
    } finally {
      setBusy(false);
      controller = null;
    }
  }

  stopBtn.addEventListener('click', () => controller && controller.abort());
  againBtn.addEventListener('click', run);

  run();
  return sheet;
}

/* ---------------- AI 设置 ---------------- */

export function openAISettings() {
  const cfg = getConfig();
  const body = el(
    html`<div class="stack">
      <div class="callout callout--warn">
        ${raw(icon('lock'))}
        <span><b>${t('ai.security.title')}</b><br>${t('ai.security.body')}</span>
      </div>

      <label class="field">
        <span class="field__label">${t('ai.key.label')}<a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener noreferrer" style="color:var(--ai);text-transform:none;letter-spacing:0">${t('ai.getKey')} ↗</a></span>
        <div class="keyfield">
          <input type="password" name="key" autocomplete="off" spellcheck="false" placeholder="${t('ai.key.placeholder')}" value="${getKey()}">
          <button type="button" class="iconbtn iconbtn--sm" data-role="eye" aria-label="${t('ai.key.show')}">${raw(icon('eye'))}</button>
          <button type="button" class="iconbtn iconbtn--sm" data-role="clear" aria-label="${t('ai.key.cleared')}">${raw(icon('x'))}</button>
        </div>
        <div class="ai-status" data-role="status"><i class="ai-status__dot"></i><span>${getKey() ? t('ai.key.saved') : t('ai.key.empty')}</span></div>
      </label>

      <div class="field">
        <span class="field__label">${t('ai.model')}</span>
        <div class="select-row" data-role="model">
          ${raw(
            MODELS.map(
              (m) => html`<button type="button" class="choice${cfg.model === m.id ? ' is-active' : ''}" data-model="${m.id}">${t(m.label)}</button>`
            ).join('')
          )}
        </div>
      </div>

      <div class="row" style="border-radius:var(--r-md);background:var(--surface-2);border:0">
        <span class="row__main">
          <span class="row__title">${t('ai.thinking')}</span>
          <span class="row__sub">${t('ai.thinking.desc')}</span>
        </span>
        <button type="button" class="switch" role="switch" data-role="thinking" aria-checked="${cfg.thinking ? 'true' : 'false'}"></button>
      </div>

      <button type="button" class="btn btn--ai btn--block" data-role="test">${raw(icon('bolt'))}<span>${t('ai.test')}</span></button>
    </div>`
  );

  const footer = el(
    html`<div style="display:flex;gap:10px;width:100%">
      <button type="button" class="btn btn--soft" data-role="close" style="flex:1">${t('common.close')}</button>
      <button type="button" class="btn btn--primary" data-role="save" style="flex:1.4">${t('ai.key.save')}</button>
    </div>`
  );

  const sheet = openSheet({ title: t('me.ai.config'), body, footer });

  const keyInput = body.querySelector('input[name="key"]');
  const status = body.querySelector('[data-role="status"]');
  const eye = body.querySelector('[data-role="eye"]');
  const testBtn = body.querySelector('[data-role="test"]');

  const setStatus = (text, cls = '') => {
    status.className = `ai-status ${cls}`;
    status.querySelector('span').textContent = text;
  };

  const readKey = () => keyInput.value.trim();

  eye.addEventListener('click', () => {
    const hidden = keyInput.type === 'password';
    keyInput.type = hidden ? 'text' : 'password';
    eye.innerHTML = icon(hidden ? 'eye-off' : 'eye');
    eye.setAttribute('aria-label', hidden ? t('ai.key.hide') : t('ai.key.show'));
  });

  body.querySelector('[data-role="clear"]').addEventListener('click', () => {
    keyInput.value = '';
    setKey('');
    setStatus(t('ai.key.cleared'));
    haptic('light');
  });

  body.querySelector('[data-role="model"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-model]');
    if (!btn) return;
    setConfig({ model: btn.dataset.model });
    body.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('is-active', b === btn));
    haptic('light');
  });

  const thinkingSw = body.querySelector('[data-role="thinking"]');
  thinkingSw.addEventListener('click', () => {
    const next = thinkingSw.getAttribute('aria-checked') !== 'true';
    thinkingSw.setAttribute('aria-checked', String(next));
    setConfig({ thinking: next });
    haptic('light');
  });

  const persistKey = () => {
    const value = readKey();
    if (!value) {
      setKey('');
      setStatus(t('ai.key.empty'));
      return false;
    }
    if (!value.startsWith('sk-')) {
      setStatus(t('ai.key.invalid'), 'is-error');
      keyInput.classList.remove('shake');
      void keyInput.offsetWidth;
      keyInput.classList.add('shake');
      haptic('error');
      return false;
    }
    setKey(value);
    setStatus(`${t('ai.key.saved')} · ${maskKey(value)}`, 'is-ok');
    return true;
  };

  footer.querySelector('[data-role="save"]').addEventListener('click', () => {
    if (persistKey()) {
      toast(t('ai.key.saved'));
      sheet.close();
    }
  });
  footer.querySelector('[data-role="close"]').addEventListener('click', () => sheet.close());

  keyInput.addEventListener('change', persistKey);

  testBtn.addEventListener('click', async () => {
    if (!persistKey()) return;
    testBtn.classList.add('is-loading');
    testBtn.querySelector('span').textContent = t('ai.testing');
    setStatus(t('ai.testing'), 'is-busy');
    try {
      await testConnection();
      setStatus(t('ai.test.ok'), 'is-ok');
      toast(t('ai.test.ok'));
      haptic('success');
    } catch (err) {
      const msg = err instanceof AIError ? err.message_i18n : String(err.message || err);
      setStatus(msg, 'is-error');
      toast(t('ai.test.fail'), { type: 'error' });
      haptic('error');
    } finally {
      testBtn.classList.remove('is-loading');
      testBtn.querySelector('span').textContent = t('ai.test');
    }
  });

  return sheet;
}
