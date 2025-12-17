const TelegramBot = require('node-telegram-bot-api');

/*
  Мы НЕ пишем токен прямо здесь!
  Он будет храниться в Vercel (безопасно)
*/
const token = process.env.BOT_TOKEN;

// ссылка на твой сайт
const SITE_URL = 'https://alymplast.vercel.app/';

// создаём объект бота (БЕЗ polling!)
const bot = new TelegramBot(token);

// текст кнопок
const BUTTON_SITE = '🌐 Посмотреть наш сайт';
const BUTTON_CONTACTS = '📞 Контакты';
const BUTTON_BACK = '⬅️ Назад в Главное меню';

// главное меню
function createMainMenu() {
  return {
    keyboard: [
      [
        { text: BUTTON_SITE },
        { text: BUTTON_CONTACTS }
      ]
    ],
    resize_keyboard: true
  };
}

// меню контактов
function createContactsMenu() {
  return {
    keyboard: [
      [{ text: BUTTON_BACK }]
    ],
    resize_keyboard: true
  };
}

// кнопка-ссылка на сайт
function createSiteLinkInline() {
  return {
    inline_keyboard: [
      [
        { text: 'Открыть AlymPlast ➡️', url: SITE_URL }
      ]
    ]
  };
}

// 👉 ЭТО ТОЧКА ВХОДА ДЛЯ VERCEL
module.exports = async (req, res) => {

  // если просто открыть ссылку в браузере
  if (req.method !== 'POST') {
    return res.status(200).send('Bot is running');
  }

  const msg = req.body.message;
  if (!msg) {
    return res.status(200).send('No message');
  }

  const chatId = msg.chat.id;
  const text = msg.text;

  // /start
  if (text === '/start') {
    await bot.sendMessage(chatId, 'Привет! Выберите действие:', {
      reply_markup: createMainMenu()
    });
  }

  // сайт
  if (text === BUTTON_SITE) {
    await bot.sendMessage(chatId, 'Нажмите кнопку ниже:', {
      reply_markup: createSiteLinkInline()
    });
  }

  // контакты
  if (text === BUTTON_CONTACTS) {
    await bot.sendMessage(
      chatId,
      '📞 +996 505 200 091\n📍 Старый толчок, Орозбекова 291в',
      { reply_markup: createContactsMenu() }
    );
  }

  // назад
  if (text === BUTTON_BACK) {
    await bot.sendMessage(chatId, 'Вы в главном меню:', {
      reply_markup: createMainMenu()
    });
  }

  res.status(200).send('OK');
};
