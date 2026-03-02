import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'node:fs/promises';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const TELEGRAM_BOT_TOKEN = env.TELEGRAM_BOT_TOKEN;
  const TELEGRAM_ADMIN_CHAT_ID = env.TELEGRAM_ADMIN_CHAT_ID ? Number(env.TELEGRAM_ADMIN_CHAT_ID) : undefined;
  const ackFile = path.resolve(process.cwd(), '.telegram-ack.json');
  const stateFile = path.resolve(process.cwd(), '.telegram-state.json');
  const contentFile = path.resolve(process.cwd(), '.telegram-content.json');

  const WALLPAPER_CATEGORIES = [
    'Bible Verses',
    'Jesus Art',
    'Worship',
    'Motivation',
    'Youth Style',
    'Cross Design',
  ];
  const RINGTONE_CATEGORIES = ['Worship', 'Instrumental', 'Bible Audio', 'Gospel Beat'];

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'telegram-dev-endpoints',
        configureServer(server) {
          // Fast local content endpoint (no Telegram call).
          server.middlewares.use('/api/content', async (_req, res) => {
            try {
              const raw = await fs.readFile(contentFile, 'utf8');
              res.setHeader('content-type', 'application/json');
              res.end(raw);
            } catch {
              res.setHeader('content-type', 'application/json');
              res.end(JSON.stringify({ offset: 0, wallpapers: [], ringtones: [] }));
            }
          });

          server.middlewares.use('/api/telegram/content', async (req, res) => {
            try {
              if (!TELEGRAM_BOT_TOKEN) {
                res.setHeader('content-type', 'application/json');
                res.end(JSON.stringify({ wallpapers: [], ringtones: [], nextOffset: 0 }));
                return;
              }

              const url = new URL(req.url || '', 'http://localhost');
              const debug = url.searchParams.get('debug') === '1';

              const apiBase = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;
              const sendMessage = async (chatId: number, text: string, replyMarkup?: any) => {
                await fetch(`${apiBase}/sendMessage`, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: chatId,
                    text,
                    reply_markup: replyMarkup,
                  }),
                });
              };

              const keyboard = (rows: string[][]) => ({
                keyboard: rows.map((r) => r.map((t) => ({ text: t }))),
                resize_keyboard: true,
                one_time_keyboard: true,
              });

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

              // Persistent content store (so "web" always shows saved items)
              let store: { offset: number; wallpapers: any[]; ringtones: any[] } = {
                offset: 0,
                wallpapers: [],
                ringtones: [],
              };
              try {
                const raw = await fs.readFile(contentFile, 'utf8');
                const parsed = JSON.parse(raw);
                store = {
                  offset: Number(parsed.offset) || 0,
                  wallpapers: Array.isArray(parsed.wallpapers) ? parsed.wallpapers : [],
                  ringtones: Array.isArray(parsed.ringtones) ? parsed.ringtones : [],
                };
              } catch {
                // first run
              }

              const offset = store.offset;

              const tgRes = await fetch(`${apiBase}/getUpdates`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                  offset,
                  // Long polling makes the bot feel instant:
                  // this request will wait up to N seconds for a new update.
                  timeout: 20,
                  allowed_updates: ['message', 'channel_post'],
                }),
              });
              const tgJson = await tgRes.json();
              if (!tgJson.ok) throw new Error(tgJson.description || 'Telegram API error');

              const updates = tgJson.result as any[];
              const maxUpdateId = updates.length > 0 ? Number(updates[updates.length - 1].update_id) : undefined;

              let lastAckedUpdateId = 0;
              try {
                const raw = await fs.readFile(ackFile, 'utf8');
                lastAckedUpdateId = Number(JSON.parse(raw).lastAckedUpdateId) || 0;
              } catch {
                lastAckedUpdateId = 0;
              }

              type ChatState =
                | { step: 'idle' }
                | { step: 'choose_type' }
                | { step: 'choose_category'; kind: 'wallpaper' | 'ringtone' }
                | { step: 'await_upload'; kind: 'wallpaper' | 'ringtone'; category: string };

              let state: Record<string, ChatState> = {};
              try {
                const raw = await fs.readFile(stateFile, 'utf8');
                state = (JSON.parse(raw) as Record<string, ChatState>) || {};
              } catch {
                state = {};
              }

              const getState = (chatId: number): ChatState => state[String(chatId)] || { step: 'idle' };
              const setState = (chatId: number, next: ChatState) => {
                state[String(chatId)] = next;
              };

              const parseMeta = (raw?: string) => {
                const text = (raw || '').trim();
                // Supports:
                // 1) "Title | Category"
                // 2) "/wallpaper Title | Category"
                // 3) "/ringtone Title | Category"
                const stripped = text.startsWith('/wallpaper')
                  ? text.replace(/^\/wallpaper\s*/i, '')
                  : text.startsWith('/ringtone')
                    ? text.replace(/^\/ringtone\s*/i, '')
                    : text;

                if (!stripped) return { title: 'Untitled', category: 'Bible Verses', command: undefined as undefined | 'wallpaper' | 'ringtone' };
                const [left, right] = stripped.split('|').map((s) => String(s).trim());
                return {
                  title: left && left.length > 0 ? left : 'Untitled',
                  category: right && right.length > 0 ? right : 'Bible Verses',
                  command: text.startsWith('/ringtone') ? ('ringtone' as const) : text.startsWith('/wallpaper') ? ('wallpaper' as const) : undefined,
                };
              };

              const pickBestPhoto = (photo?: any[]) => {
                if (!photo || photo.length === 0) return undefined;
                return photo[photo.length - 1];
              };

              const isAudioDocument = (doc?: any) => {
                if (!doc) return false;
                if (typeof doc.mime_type === 'string' && doc.mime_type.startsWith('audio/')) return true;
                const name = String(doc.file_name || '').toLowerCase();
                return name.endsWith('.mp3') || name.endsWith('.m4a') || name.endsWith('.wav') || name.endsWith('.ogg');
              };

              const wallpapers: any[] = [];
              const ringtones: any[] = [];
              const seenChats = new Map<number, { type?: string; title?: string; username?: string }>();
              let filteredOutByChatId = 0;
              const acksToSend: Array<{ chatId: number; text: string }> = [];

              for (const upd of updates) {
                const msg = upd.message ?? upd.channel_post;
                if (!msg?.chat?.id) continue;
                if (!seenChats.has(Number(msg.chat.id))) {
                  seenChats.set(Number(msg.chat.id), {
                    type: msg.chat.type,
                    title: msg.chat.title,
                    username: msg.chat.username,
                  });
                }
                if (TELEGRAM_ADMIN_CHAT_ID && Number(msg.chat.id) !== TELEGRAM_ADMIN_CHAT_ID) {
                  filteredOutByChatId += 1;
                  continue;
                }

                const chatId = Number(msg.chat.id);
                const text = String(msg.text || '').trim();
                const captionOrText = msg.caption ?? msg.text;
                const meta = parseMeta(captionOrText);

                // Wizard commands
                if (text === '/start' || text.toLowerCase() === 'start') {
                  setState(chatId, { step: 'choose_type' });
                  await sendMessage(
                    chatId,
                    'What do you want to upload?',
                    keyboard([['Wallpaper', 'Ringtone'], ['Cancel']])
                  );
                  continue;
                }
                if (text === '/cancel' || text.toLowerCase() === 'cancel') {
                  setState(chatId, { step: 'idle' });
                  await sendMessage(chatId, 'Cancelled.', { remove_keyboard: true });
                  continue;
                }
                if (text.toLowerCase() === 'wallpaper') {
                  setState(chatId, { step: 'choose_category', kind: 'wallpaper' });
                  const rows: string[][] = [];
                  for (let i = 0; i < WALLPAPER_CATEGORIES.length; i += 2) {
                    rows.push(WALLPAPER_CATEGORIES.slice(i, i + 2));
                  }
                  rows.push(['Cancel']);
                  await sendMessage(chatId, 'Choose a wallpaper category.', keyboard(rows));
                  continue;
                }
                if (text.toLowerCase() === 'ringtone') {
                  setState(chatId, { step: 'choose_category', kind: 'ringtone' });
                  const rows: string[][] = [];
                  for (let i = 0; i < RINGTONE_CATEGORIES.length; i += 2) {
                    rows.push(RINGTONE_CATEGORIES.slice(i, i + 2));
                  }
                  rows.push(['Cancel']);
                  await sendMessage(chatId, 'Choose a ringtone category.', keyboard(rows));
                  continue;
                }

                const st = getState(chatId);
                if (st.step === 'choose_category') {
                  const chosen = text;
                  const allowed = st.kind === 'wallpaper' ? WALLPAPER_CATEGORIES : RINGTONE_CATEGORIES;
                  if (allowed.includes(chosen)) {
                    setState(chatId, { step: 'await_upload', kind: st.kind, category: chosen });
                    await sendMessage(
                      chatId,
                      st.kind === 'wallpaper'
                        ? `Send me the wallpaper photo now.\n(Optional caption = title)`
                        : `Send me the ringtone audio/mp3 now.\n(Optional caption = title)`,
                      { remove_keyboard: true }
                    );
                    continue;
                  }
                }

                const pending = getState(chatId);
                const bestPhoto = pickBestPhoto(msg.photo);
                if (bestPhoto?.file_id) {
                  const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'wallpaper';
                  if (kind !== 'wallpaper') continue;
                  const category =
                    pending.step === 'await_upload' && pending.kind === 'wallpaper' ? pending.category : meta.category;
                  const title = meta.title;
                  if (Number(upd.update_id) > lastAckedUpdateId) {
                    acksToSend.push({
                      chatId,
                      text: `✅ Wallpaper saved: ${title} (${category})`,
                    });
                  }
                  wallpapers.unshift({
                    id: `tg_${bestPhoto.file_id}`,
                    title,
                    category,
                    url: `/api/telegram/file/${encodeURIComponent(bestPhoto.file_id)}`,
                  });
                  if (pending.step === 'await_upload') setState(chatId, { step: 'idle' });
                  continue;
                }

                if (msg.audio?.file_id) {
                  const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'ringtone';
                  if (kind !== 'ringtone') continue;
                  const category =
                    pending.step === 'await_upload' && pending.kind === 'ringtone'
                      ? pending.category
                      : meta.category || 'Worship';
                  const title = meta.title || msg.audio.title || 'Ringtone';
                  if (Number(upd.update_id) > lastAckedUpdateId) {
                    acksToSend.push({
                      chatId,
                      text: `✅ Ringtone saved: ${title} (${category})`,
                    });
                  }
                  ringtones.unshift({
                    id: `tg_${msg.audio.file_id}`,
                    title,
                    artist: msg.audio.performer || 'Telegram',
                    duration: msg.audio.duration
                      ? `${Math.floor(msg.audio.duration / 60)}:${String(msg.audio.duration % 60).padStart(2, '0')}`
                      : '—',
                    url: `/api/telegram/file/${encodeURIComponent(msg.audio.file_id)}`,
                    category,
                    coverUrl: 'https://picsum.photos/seed/tg-audio/300/300',
                  });
                  if (pending.step === 'await_upload') setState(chatId, { step: 'idle' });
                  continue;
                }

                if (isAudioDocument(msg.document) && msg.document?.file_id) {
                  const kind = pending.step === 'await_upload' ? pending.kind : meta.command || 'ringtone';
                  if (kind !== 'ringtone') continue;
                  const category =
                    pending.step === 'await_upload' && pending.kind === 'ringtone'
                      ? pending.category
                      : meta.category || 'Worship';
                  const title = meta.title || msg.document.file_name || 'Ringtone';
                  if (Number(upd.update_id) > lastAckedUpdateId) {
                    acksToSend.push({
                      chatId,
                      text: `✅ Ringtone saved: ${title} (${category})`,
                    });
                  }
                  ringtones.unshift({
                    id: `tg_${msg.document.file_id}`,
                    title,
                    artist: 'Telegram',
                    duration: '—',
                    url: `/api/telegram/file/${encodeURIComponent(msg.document.file_id)}`,
                    category,
                    coverUrl: 'https://picsum.photos/seed/tg-doc-audio/300/300',
                  });
                  if (pending.step === 'await_upload') setState(chatId, { step: 'idle' });
                  continue;
                }
              }

              const nextOffset = updates.length > 0 ? Number(updates[updates.length - 1].update_id) + 1 : offset;

              // Merge into persistent store and write it
              store.wallpapers = uniqById([...(wallpapers || []), ...(store.wallpapers || [])]);
              store.ringtones = uniqById([...(ringtones || []), ...(store.ringtones || [])]);
              store.offset = nextOffset;
              await fs.writeFile(contentFile, JSON.stringify(store, null, 2));

              // Send acknowledgements once per update_id, then persist last acked update_id.
              if (acksToSend.length > 0) {
                for (const ack of acksToSend) {
                  // If admin chat id filter is set, only respond there.
                  if (TELEGRAM_ADMIN_CHAT_ID && ack.chatId !== TELEGRAM_ADMIN_CHAT_ID) continue;
                  await sendMessage(ack.chatId, ack.text);
                }
                if (maxUpdateId !== undefined && maxUpdateId > lastAckedUpdateId) {
                  await fs.writeFile(ackFile, JSON.stringify({ lastAckedUpdateId: maxUpdateId }, null, 2));
                }
              }
              // Persist chat wizard state
              await fs.writeFile(stateFile, JSON.stringify(state, null, 2));

              res.setHeader('content-type', 'application/json');
              res.end(
                JSON.stringify(
                  debug
                    ? {
                        wallpapers: store.wallpapers,
                        ringtones: store.ringtones,
                        nextOffset: store.offset,
                        debug: {
                          updatesReceived: updates.length,
                          filteredOutByChatId,
                          seenChats: [...seenChats.entries()].map(([id, meta]) => ({ chat_id: id, ...meta })),
                          hasAdminChatIdFilter: Boolean(TELEGRAM_ADMIN_CHAT_ID),
                          lastAckedUpdateId,
                          acksQueued: acksToSend.length,
                        },
                      }
                    : { wallpapers: store.wallpapers, ringtones: store.ringtones, nextOffset: store.offset }
                )
              );
            } catch (e: any) {
              res.statusCode = 500;
              res.setHeader('content-type', 'application/json');
              res.end(JSON.stringify({ error: String(e?.message || e) }));
            }
          });

          server.middlewares.use('/api/telegram/file', async (req, res) => {
            try {
              if (!TELEGRAM_BOT_TOKEN) {
                res.statusCode = 400;
                res.end('Missing TELEGRAM_BOT_TOKEN');
                return;
              }
              // When mounted at "/api/telegram/file", `req.url` is like "/<file_id>".
              const reqUrl = req.url || '';
              const parsed = new URL(reqUrl, 'http://localhost');
              const fileId = decodeURIComponent(parsed.pathname.startsWith('/') ? parsed.pathname.slice(1) : parsed.pathname);
              if (!fileId) {
                res.statusCode = 400;
                res.end('Missing file id');
                return;
              }

              const apiBase = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;
              const fileRes = await fetch(`${apiBase}/getFile`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ file_id: fileId }),
              });
              const fileJson = await fileRes.json();
              if (!fileJson.ok) throw new Error(fileJson.description || 'Telegram getFile failed');

              const filePath = fileJson.result.file_path as string;
              const dlUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${filePath}`;
              const range = req.headers.range;
              const dlRes = await fetch(dlUrl, {
                headers: range ? { range } : undefined,
              });

              res.statusCode = dlRes.status;
              const ct = dlRes.headers.get('content-type');
              // Telegram sometimes returns octet-stream for audio; set a better type from extension.
              const ext = filePath.split('.').pop()?.toLowerCase();
              const guessed =
                ext === 'mp3'
                  ? 'audio/mpeg'
                  : ext === 'm4a'
                    ? 'audio/mp4'
                    : ext === 'ogg'
                      ? 'audio/ogg'
                      : ext === 'wav'
                        ? 'audio/wav'
                        : ext === 'jpg' || ext === 'jpeg'
                          ? 'image/jpeg'
                          : ext === 'png'
                            ? 'image/png'
                            : undefined;
              if (guessed) res.setHeader('content-type', guessed);
              else if (ct) res.setHeader('content-type', ct);

              // Force download when requested (works with <a download>).
              const wantDownload = parsed.searchParams.get('download') === '1';
              const nameParam = parsed.searchParams.get('name');
              const safeName = nameParam ? String(nameParam).replace(/[^\w.\- ]+/g, '').slice(0, 80) : undefined;
              if (wantDownload) {
                const fallbackName = safeName || `faithvibe-${fileId.slice(0, 8)}.${ext || 'bin'}`;
                res.setHeader('content-disposition', `attachment; filename="${fallbackName}"`);
              }

              const cl = dlRes.headers.get('content-length');
              if (cl) res.setHeader('content-length', cl);
              const cr = dlRes.headers.get('content-range');
              if (cr) res.setHeader('content-range', cr);
              const ar = dlRes.headers.get('accept-ranges');
              if (ar) res.setHeader('accept-ranges', ar);
              // If Telegram didn't send it but client requested range, be explicit.
              if (range && !ar) res.setHeader('accept-ranges', 'bytes');
              const cc = dlRes.headers.get('cache-control');
              if (cc) res.setHeader('cache-control', cc);
              // Stream body
              if (!dlRes.body) {
                res.end();
                return;
              }
              const reader = dlRes.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                res.write(Buffer.from(value));
              }
              res.end();
            } catch (e: any) {
              res.statusCode = 500;
              res.end(String(e?.message || e));
            }
          });
        },
      },
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
