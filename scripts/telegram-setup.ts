import 'dotenv/config';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('Missing TELEGRAM_BOT_TOKEN in your .env');
  process.exit(1);
}

const apiBase = `https://api.telegram.org/bot${BOT_TOKEN}`;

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

async function main() {
  // Commands menu (BotFather-style menu in the chat UI)
  await tgCall('setMyCommands', {
    commands: [
      { command: 'wallpaper', description: 'Upload a wallpaper photo' },
      { command: 'ringtone', description: 'Upload a ringtone audio/mp3' },
      { command: 'manage', description: 'Manage saved items (edit/delete)' },
      { command: 'help', description: 'How to upload content' },
    ],
  });

  await tgCall('setMyDescription', {
    description:
      'Send a photo to add a wallpaper, or send audio/mp3 to add a ringtone.\n\nCaption format: Title | Category\nOr use: /wallpaper Title | Category then send a photo.',
  });

  console.log('Telegram bot menu/commands configured.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

