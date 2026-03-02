import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID ? Number(process.env.TELEGRAM_ADMIN_CHAT_ID) : undefined;

if (!BOT_TOKEN) {
  console.error('Missing TELEGRAM_BOT_TOKEN in your .env');
  process.exit(1);
}

const apiBase = `https://api.telegram.org/bot${BOT_TOKEN}`;
const contentFile = path.resolve(process.cwd(), '.telegram-content.json');
const stateFile = path.resolve(process.cwd(), '.telegram-state.json');

const WALLPAPER_CATEGORIES = [
  'Bible Verses',
  'Jesus Art',
  'Worship',
  'Motivation',
  'Youth Style',
  'Cross Design',
];
const RINGTONE_CATEGORIES = ['Worship', 'Instrumental', 'Bible Audio', 'Gospel Beat'];

type ChatState =
  | { step: 'idle' }
  | { step: 'choose_type' }
  | { step: 'choose_category'; kind: 'wallpaper' | 'ringtone' }
  | { step: 'await_upload'; kind: 'wallpaper' | 'ringtone'; category: string }
  | { step: 'manage_choose_kind' }
  | { step: 'manage_pick_item'; kind: 'wallpaper' | 'ringtone' }
  | { step: 'manage_item_actions'; kind: 'wallpaper' | 'ringtone'; id: string }
  | { step: 'manage_edit_title'; kind: 'wallpaper' | 'ringtone'; id: string }
  | { step: 'manage_edit_category'; kind: 'wallpaper' | 'ringtone'; id: string };

type Store = { offset: number; wallpapers: any[]; ringtones: any[] };

type ChatSession = {
  flow: ChatState;
  // Telegram limits callback_data to 64 bytes. File ids are huge.
  // So we generate short tokens and map them to real ids per chat session.
  tokenToId?: Record<string, string>;
};

const uniqById = <T extends { id: string }>(items: T[]) => {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const it of items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
};

async function tgCall<T>(method: string, params: Record<string, unknown>) {
  const res = await fetch(`${apiBase}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
  if (!json.ok) throw new Error(json.description || `Telegram API error calling ${method}`);
  return json.result as T;
}

async function sendMessage(chatId: number, text: string, replyMarkup?: any) {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text,
    reply_markup: replyMarkup,
  });
}

async function sendPhoto(chatId: number, fileId: string, caption?: string, replyMarkup?: any) {
  await tgCall('sendPhoto', {
    chat_id: chatId,
    photo: fileId,
    caption,
    reply_markup: replyMarkup,
  });
}

async function sendAudio(chatId: number, fileId: string, caption?: string, replyMarkup?: any) {
  await tgCall('sendAudio', {
    chat_id: chatId,
    audio: fileId,
    caption,
    reply_markup: replyMarkup,
  });
}

const keyboard = (rows: string[][]) => ({
  keyboard: rows.map((r) => r.map((t) => ({ text: t }))),
  resize_keyboard: true,
  one_time_keyboard: true,
});

const inlineKeyboard = (rows: Array<Array<{ text: string; callback_data: string }>>) => ({
  inline_keyboard: rows,
});

async function answerCallbackQuery(id: string, text?: string) {
  await tgCall('answerCallbackQuery', {
    callback_query_id: id,
    text,
    show_alert: false,
  });
}

function parseMeta(raw?: string) {
  const text = (raw || '').trim();
  const stripped = text.startsWith('/wallpaper')
    ? text.replace(/^\/wallpaper\s*/i, '')
    : text.startsWith('/ringtone')
      ? text.replace(/^\/ringtone\s*/i, '')
      : text;

  if (!stripped)
    return {
      title: 'Untitled',
      category: 'Bible Verses',
      command: undefined as undefined | 'wallpaper' | 'ringtone',
    };

  const [left, right] = stripped.split('|').map((s) => String(s).trim());
  return {
    title: left && left.length > 0 ? left : 'Untitled',
    category: right && right.length > 0 ? right : 'Bible Verses',
    command: text.startsWith('/ringtone')
      ? ('ringtone' as const)
      : text.startsWith('/wallpaper')
        ? ('wallpaper' as const)
        : undefined,
  };
}

function pickBestPhoto(photo?: any[]) {
  if (!photo || photo.length === 0) return undefined;
  return photo[photo.length - 1];
}

function isAudioDocument(doc?: any) {
  if (!doc) return false;
  if (typeof doc.mime_type === 'string' && doc.mime_type.startsWith('audio/')) return true;
  const name = String(doc.file_name || '').toLowerCase();
  return name.endsWith('.mp3') || name.endsWith('.m4a') || name.endsWith('.wav') || name.endsWith('.ogg');
}

async function loadStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(contentFile, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      offset: Number(parsed.offset) || 0,
      wallpapers: Array.isArray(parsed.wallpapers) ? parsed.wallpapers : [],
      ringtones: Array.isArray(parsed.ringtones) ? parsed.ringtones : [],
    };
  } catch {
    return { offset: 0, wallpapers: [], ringtones: [] };
  }
}

async function loadState(): Promise<Record<string, ChatState>> {
  try {
    const raw = await fs.readFile(stateFile, 'utf8');
    const parsed = JSON.parse(raw);
    // Backwards compatible with older format
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const sessions: Record<string, ChatSession> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v === 'object' && (v as any).flow) sessions[k] = v as ChatSession;
        else sessions[k] = { flow: v as ChatState };
      }
      return sessions as any;
    }
    return {} as any;
  } catch {
    return {} as any;
  }
}

async function saveAll(store: Store, state: Record<string, ChatSession>) {
  await fs.writeFile(contentFile, JSON.stringify(store, null, 2));
  await fs.writeFile(stateFile, JSON.stringify(state, null, 2));
}

function newToken() {
  return Math.random().toString(36).slice(2, 10);
}

function telegramFileIdFromStoreId(id: string) {
  return id.startsWith('tg_') ? id.slice(3) : id;
}

async function run() {
  let store = await loadStore();
  let state = (await loadState()) as any as Record<string, ChatSession>;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const updates = await tgCall<any[]>('getUpdates', {
      offset: store.offset,
      timeout: 25,
      allowed_updates: ['message', 'channel_post', 'callback_query'],
    });

    if (!updates || updates.length === 0) continue;

    for (const upd of updates) {
      // Inline button clicks (fast manage UX)
      if (upd.callback_query?.id) {
        const cq = upd.callback_query;
        const chatId = Number(cq.message?.chat?.id);
        if (!chatId) continue;
        if (ADMIN_CHAT_ID && chatId !== ADMIN_CHAT_ID) continue;

        const getSession = (): ChatSession => state[String(chatId)] || { flow: { step: 'idle' } };
        const setSession = (s: ChatSession) => {
          state[String(chatId)] = s;
        };
        const getFlow = (): ChatState => getSession().flow;
        const setFlow = (flow: ChatState) => setSession({ ...getSession(), flow });
        const rememberToken = (token: string, id: string) => {
          const sess = getSession();
          setSession({ ...sess, tokenToId: { ...(sess.tokenToId || {}), [token]: id } });
        };
        const resolveToken = (token: string) => getSession().tokenToId?.[token];

        const data = String(cq.data || '');

        const findItem = (kind: 'wallpaper' | 'ringtone', id: string) => {
          const list = kind === 'wallpaper' ? store.wallpapers : store.ringtones;
          return list.find((x: any) => String(x.id) === id);
        };

        if (data === 'mg:wallpaper' || data === 'mg:ringtone') {
          const kind = data.endsWith('wallpaper') ? ('wallpaper' as const) : ('ringtone' as const);
          setFlow({ step: 'manage_pick_item', kind });
          // Reset token map for a fresh listing
          setSession({ flow: { step: 'manage_pick_item', kind }, tokenToId: {} });

          const list = (kind === 'wallpaper' ? store.wallpapers : store.ringtones) as any[];
          const rows: Array<Array<{ text: string; callback_data: string }>> = [];
          const top = list.slice(0, 8);
          for (const it of top) {
            const label = kind === 'wallpaper' ? `🖼 ${it.title || 'Untitled'}` : `🔊 ${it.title || 'Ringtone'}`;
            const token = newToken();
            rememberToken(token, String(it.id));
            rows.push([{ text: label.slice(0, 40), callback_data: `mi:${kind}:${token}` }]);
          }
          rows.push([
            { text: '⬅ Back', callback_data: 'mg:back' },
          ]);

          await sendMessage(
            chatId,
            top.length ? `Pick a ${kind} to manage (showing latest ${top.length}).` : `No ${kind}s saved yet.`,
            inlineKeyboard(rows)
          );
          await answerCallbackQuery(String(cq.id));
          continue;
        }

        if (data === 'mg:back') {
          setFlow({ step: 'manage_choose_kind' });
          await sendMessage(
            chatId,
            'Manage what?',
            inlineKeyboard([
              [{ text: '🖼 Wallpapers', callback_data: 'mg:wallpaper' }],
              [{ text: '🔊 Ringtones', callback_data: 'mg:ringtone' }],
            ])
          );
          await answerCallbackQuery(String(cq.id));
          continue;
        }

        if (data.startsWith('mi:')) {
          const [, kindRaw, token] = data.split(':');
          const kind = kindRaw === 'wallpaper' ? ('wallpaper' as const) : ('ringtone' as const);
          const id = resolveToken(token);
          if (!id) {
            await answerCallbackQuery(String(cq.id), 'Expired. Open Manage again.');
            continue;
          }
          const item = findItem(kind, id);
          if (!item) {
            await answerCallbackQuery(String(cq.id), 'Item not found.');
            continue;
          }
          setFlow({ step: 'manage_item_actions', kind, id });
          const buttons = inlineKeyboard([
            [
              { text: '✏️ Edit title', callback_data: `ma:title:${kind}:${token}` },
              { text: '🏷 Edit category', callback_data: `ma:cat:${kind}:${token}` },
            ],
            [{ text: '🗑 Delete', callback_data: `ma:del:${kind}:${token}` }],
            [{ text: '⬅ Back', callback_data: `mg:${kind}` }],
          ]);

          const caption = `Title: ${item.title || 'Untitled'}\nCategory: ${item.category || '—'}`;

          // Show a real preview in Telegram
          const tgFileId = telegramFileIdFromStoreId(String(item.id));
          if (kind === 'wallpaper') {
            await sendPhoto(chatId, tgFileId, caption, buttons);
          } else {
            await sendAudio(chatId, tgFileId, caption, buttons);
          }
          await answerCallbackQuery(String(cq.id));
          continue;
        }

        if (data.startsWith('ma:del:')) {
          const [, , kindRaw, token] = data.split(':');
          const kind = kindRaw === 'wallpaper' ? ('wallpaper' as const) : ('ringtone' as const);
          const id = resolveToken(token);
          if (!id) {
            await answerCallbackQuery(String(cq.id), 'Expired. Open Manage again.');
            continue;
          }
          const beforeLen = kind === 'wallpaper' ? store.wallpapers.length : store.ringtones.length;
          if (kind === 'wallpaper') store.wallpapers = store.wallpapers.filter((x: any) => String(x.id) !== id);
          else store.ringtones = store.ringtones.filter((x: any) => String(x.id) !== id);
          const afterLen = kind === 'wallpaper' ? store.wallpapers.length : store.ringtones.length;

          await saveAll(store, state);
          await answerCallbackQuery(String(cq.id), afterLen < beforeLen ? 'Deleted.' : 'Not found.');
          await sendMessage(chatId, afterLen < beforeLen ? '✅ Deleted.' : 'Item not found.');
          continue;
        }

        if (data.startsWith('ma:title:')) {
          const [, , kindRaw, token] = data.split(':');
          const kind = kindRaw === 'wallpaper' ? ('wallpaper' as const) : ('ringtone' as const);
          const id = resolveToken(token);
          if (!id) {
            await answerCallbackQuery(String(cq.id), 'Expired. Open Manage again.');
            continue;
          }
          const item = findItem(kind, id);
          if (!item) {
            await answerCallbackQuery(String(cq.id), 'Item not found.');
            continue;
          }
          setFlow({ step: 'manage_edit_title', kind, id });
          await answerCallbackQuery(String(cq.id));
          await sendMessage(chatId, `Send the new title for:\n${item.title || 'Untitled'}`);
          continue;
        }

        if (data.startsWith('ma:cat:')) {
          const [, , kindRaw, token] = data.split(':');
          const kind = kindRaw === 'wallpaper' ? ('wallpaper' as const) : ('ringtone' as const);
          const id = resolveToken(token);
          if (!id) {
            await answerCallbackQuery(String(cq.id), 'Expired. Open Manage again.');
            continue;
          }
          const item = findItem(kind, id);
          if (!item) {
            await answerCallbackQuery(String(cq.id), 'Item not found.');
            continue;
          }
          setFlow({ step: 'manage_edit_category', kind, id });
          await answerCallbackQuery(String(cq.id));

          const cats = kind === 'wallpaper' ? WALLPAPER_CATEGORIES : RINGTONE_CATEGORIES;
          const rows: Array<Array<{ text: string; callback_data: string }>> = [];
          for (let i = 0; i < cats.length; i += 2) {
            rows.push(
              cats.slice(i, i + 2).map((c) => ({ text: c, callback_data: `mc:${kind}:${token}:${c}` }))
            );
          }
          rows.push([{ text: '⬅ Back', callback_data: `mi:${kind}:${token}` }]);
          await sendMessage(chatId, 'Pick a new category:', inlineKeyboard(rows));
          continue;
        }

        if (data.startsWith('mc:')) {
          const [, kindRaw, token, ...rest] = data.split(':');
          const kind = kindRaw === 'wallpaper' ? ('wallpaper' as const) : ('ringtone' as const);
          const id = resolveToken(token);
          if (!id) {
            await answerCallbackQuery(String(cq.id), 'Expired. Open Manage again.');
            continue;
          }
          const category = rest.join(':'); // keep full text
          const list = kind === 'wallpaper' ? store.wallpapers : store.ringtones;
          const idx = list.findIndex((x: any) => String(x.id) === id);
          if (idx === -1) {
            await answerCallbackQuery(String(cq.id), 'Item not found.');
            continue;
          }
          list[idx] = { ...list[idx], category };
          await saveAll(store, state);
          await answerCallbackQuery(String(cq.id), 'Category updated.');
          await sendMessage(chatId, `✅ Category updated to: ${category}`);
          setFlow({ step: 'manage_item_actions', kind, id });
          continue;
        }

        await answerCallbackQuery(String(cq.id));
        continue;
      }

      const msg = upd.message ?? upd.channel_post;
      if (!msg?.chat?.id) continue;
      const chatId = Number(msg.chat.id);
      if (ADMIN_CHAT_ID && chatId !== ADMIN_CHAT_ID) continue;

      const rawText = String(msg.text || '').trim();
      const cmdWord = rawText.startsWith('/') ? rawText.split(/\s+/)[0].split('@')[0].toLowerCase() : '';
      const text = rawText;

      const getSession = (): ChatSession => state[String(chatId)] || { flow: { step: 'idle' } };
      const setSession = (s: ChatSession) => {
        state[String(chatId)] = s;
      };
      const getState = (): ChatState => getSession().flow;
      const setState = (s: ChatState) => setSession({ ...getSession(), flow: s });

      if (cmdWord === '/help') {
        await sendMessage(
          chatId,
          [
            '✅ FaithVibe Bot Help',
            '',
            '1) Upload',
            '- /start → choose Wallpaper/Ringtone → choose category → send photo/audio',
            '',
            '2) Manage',
            '- /manage → pick item → edit/delete',
            '',
            'Tip: The Telegram command menu (burger) only fills the command in the input. You must press Send.',
          ].join('\n')
        );
        continue;
      }

      // Manage menu (text command)
      if (cmdWord === '/manage' || text.toLowerCase() === 'manage') {
        setState({ step: 'manage_choose_kind' });
        await sendMessage(
          chatId,
          'Manage what?',
          inlineKeyboard([
            [{ text: '🖼 Wallpapers', callback_data: 'mg:wallpaper' }],
            [{ text: '🔊 Ringtones', callback_data: 'mg:ringtone' }],
          ])
        );
        continue;
      }

      if (cmdWord === '/start' || text.toLowerCase() === 'start') {
        setState({ step: 'choose_type' });
        await sendMessage(
          chatId,
          'What do you want to do?',
          keyboard([['Wallpaper', 'Ringtone'], ['Manage'], ['Cancel']])
        );
        continue;
      }
      if (cmdWord === '/cancel' || text.toLowerCase() === 'cancel') {
        setState({ step: 'idle' });
        await sendMessage(chatId, 'Cancelled.', { remove_keyboard: true });
        continue;
      }
      if (text.toLowerCase() === 'manage') {
        setState({ step: 'manage_choose_kind' });
        await sendMessage(
          chatId,
          'Manage what?',
          inlineKeyboard([
            [{ text: '🖼 Wallpapers', callback_data: 'mg:wallpaper' }],
            [{ text: '🔊 Ringtones', callback_data: 'mg:ringtone' }],
          ])
        );
        continue;
      }
      if (text.toLowerCase() === 'wallpaper') {
        setState({ step: 'choose_category', kind: 'wallpaper' });
        const rows: string[][] = [];
        for (let i = 0; i < WALLPAPER_CATEGORIES.length; i += 2) rows.push(WALLPAPER_CATEGORIES.slice(i, i + 2));
        rows.push(['Cancel']);
        await sendMessage(chatId, 'Choose a wallpaper category.', keyboard(rows));
        continue;
      }
      if (text.toLowerCase() === 'ringtone') {
        setState({ step: 'choose_category', kind: 'ringtone' });
        const rows: string[][] = [];
        for (let i = 0; i < RINGTONE_CATEGORIES.length; i += 2) rows.push(RINGTONE_CATEGORIES.slice(i, i + 2));
        rows.push(['Cancel']);
        await sendMessage(chatId, 'Choose a ringtone category.', keyboard(rows));
        continue;
      }

      // If user typed a slash command we don't recognize, guide them.
      if (cmdWord.startsWith('/') && cmdWord !== '/start' && cmdWord !== '/manage' && cmdWord !== '/cancel' && cmdWord !== '/help') {
        await sendMessage(chatId, 'Unknown command. Use /start or /manage. Type /help for instructions.');
        continue;
      }

      const st = getState();
      if (st.step === 'choose_category') {
        const allowed = st.kind === 'wallpaper' ? WALLPAPER_CATEGORIES : RINGTONE_CATEGORIES;
        if (allowed.includes(text)) {
          setState({ step: 'await_upload', kind: st.kind, category: text });
          await sendMessage(
            chatId,
            st.kind === 'wallpaper'
              ? 'Send me the wallpaper photo now.\n(Optional caption = title)'
              : 'Send me the ringtone audio/mp3 now.\n(Optional caption = title)',
            { remove_keyboard: true }
          );
          continue;
        }
      }

      const meta = parseMeta(msg.caption ?? msg.text);
      const pending = getState();

      // Text edits for manage flow
      if (pending.step === 'manage_edit_title') {
        const kind = pending.kind;
        const id = pending.id;
        const list = kind === 'wallpaper' ? store.wallpapers : store.ringtones;
        const idx = list.findIndex((x: any) => String(x.id) === id);
        if (idx === -1) {
          await sendMessage(chatId, 'Item not found.');
          setState({ step: 'idle' });
          continue;
        }
        const newTitle = text.trim();
        if (!newTitle) {
          await sendMessage(chatId, 'Title cannot be empty. Send a new title.');
          continue;
        }
        list[idx] = { ...list[idx], title: newTitle };
        await saveAll(store, state);
        await sendMessage(chatId, `✅ Title updated to: ${newTitle}`);
        setState({ step: 'manage_item_actions', kind, id });
        continue;
      }

      const bestPhoto = pickBestPhoto(msg.photo);
      if (bestPhoto?.file_id) {
        const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'wallpaper';
        if (kind !== 'wallpaper') continue;
        const category =
          pending.step === 'await_upload' && pending.kind === 'wallpaper' ? pending.category : meta.category;
        const title = pending.step === 'await_upload' ? (msg.caption?.trim() || meta.title) : meta.title;
        store.wallpapers = uniqById([
          {
            id: `tg_${bestPhoto.file_id}`,
            title,
            category,
            url: `/api/telegram/file/${encodeURIComponent(bestPhoto.file_id)}`,
          },
          ...store.wallpapers,
        ]);
        await sendMessage(chatId, `✅ Wallpaper saved: ${title} (${category})`);
        if (pending.step === 'await_upload') setState({ step: 'idle' });
        continue;
      }

      if (msg.audio?.file_id) {
        const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'ringtone';
        if (kind !== 'ringtone') continue;
        const category =
          pending.step === 'await_upload' && pending.kind === 'ringtone' ? pending.category : meta.category || 'Worship';
        const title = pending.step === 'await_upload' ? (msg.caption?.trim() || meta.title || msg.audio.title || 'Ringtone') : (meta.title || msg.audio.title || 'Ringtone');
        store.ringtones = uniqById([
          {
            id: `tg_${msg.audio.file_id}`,
            title,
            artist: msg.audio.performer || 'Telegram',
            duration: msg.audio.duration
              ? `${Math.floor(msg.audio.duration / 60)}:${String(msg.audio.duration % 60).padStart(2, '0')}`
              : '—',
            url: `/api/telegram/file/${encodeURIComponent(msg.audio.file_id)}`,
            category,
            coverUrl: 'https://picsum.photos/seed/tg-audio/300/300',
          },
          ...store.ringtones,
        ]);
        await sendMessage(chatId, `✅ Ringtone saved: ${title} (${category})`);
        if (pending.step === 'await_upload') setState({ step: 'idle' });
        continue;
      }

      if (isAudioDocument(msg.document) && msg.document?.file_id) {
        const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'ringtone';
        if (kind !== 'ringtone') continue;
        const category =
          pending.step === 'await_upload' && pending.kind === 'ringtone' ? pending.category : meta.category || 'Worship';
        const title = pending.step === 'await_upload' ? (msg.caption?.trim() || meta.title || msg.document.file_name || 'Ringtone') : (meta.title || msg.document.file_name || 'Ringtone');
        store.ringtones = uniqById([
          {
            id: `tg_${msg.document.file_id}`,
            title,
            artist: 'Telegram',
            duration: '—',
            url: `/api/telegram/file/${encodeURIComponent(msg.document.file_id)}`,
            category,
            coverUrl: 'https://picsum.photos/seed/tg-doc-audio/300/300',
          },
          ...store.ringtones,
        ]);
        await sendMessage(chatId, `✅ Ringtone saved: ${title} (${category})`);
        if (pending.step === 'await_upload') setState({ step: 'idle' });
        continue;
      }
    }

    store.offset = Number(updates[updates.length - 1].update_id) + 1;
    await saveAll(store, state);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

