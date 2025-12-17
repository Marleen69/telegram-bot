const TelegramBot = require('node-telegram-bot-api');

// Токен бота берется из переменных окружения Vercel
const token = process.env.BOT_TOKEN; 

// Ваша ссылка на сайт
const SITE_URL = 'https://alymplast.vercel.app/';

// Создаём объект бота БЕЗ polling, так как используем вебхук Vercel
const bot = new TelegramBot(token);

// --- СОСТОЯНИЕ (для калькулятора) ---
// Храним состояние калькулятора для каждого пользователя, где ключ — это chatId.
// В реальном приложении это лучше хранить в базе данных, но для Vercel/Node.js будем хранить в памяти.
const userStates = {}; 

// --- ТЕКСТЫ И КОНСТАНТЫ ---
const BUTTON_SITE = '🌐 Посмотреть наш сайт';
const BUTTON_CONTACTS = '📞 Контакты';
const BUTTON_CALC = '📐 Калькулятор AKFA';
const BUTTON_BACK = '⬅️ Назад в Главное меню';

const STEPS = {
    A: 'Высота',
    B: 'Ширина',
    C: 'Доллар',
    D: 'Курс $'
};

// --- ФУНКЦИИ МЕНЮ ---

function createMainMenu() {
  return {
    keyboard: [
      [{ text: BUTTON_SITE }, { text: BUTTON_CONTACTS }],
      [{ text: BUTTON_CALC }] // Добавляем кнопку Калькулятора
    ],
    resize_keyboard: true
  };
}

function createSiteLinkInline() {
  return {
    inline_keyboard: [
      [
        { text: 'Открыть AlymPlast ➡️', url: SITE_URL }
      ]
    ]
  };
}

// --- ФУНКЦИЯ КАЛЬКУЛЯТОРА ---

function calculateAkfa(data) {
    const a = data.A;
    const b = data.B;
    const c = data.C;
    const d = data.D;

    // Шаг 1: Площадь
    let step1 = a * b; // Площадь (A * B)
    // Шаг 2: Цена в $
    let step2 = step1 * c; // Цена в $ (Площадь * C)
    // Шаг 3: Итог в сомах
    let step3 = step2 * d; // Итог (Цена в $ * Курс $)

    let output = `
*✅ Результат расчета AKFA*

*Параметры:*
Высота (A): ${a}
Ширина (B): ${b}
Доллар (C): $${c}
Курс $ (D): ${d}

--- *Шаги вычислений* ---
1. Площадь: ${a} × ${b} = ${step1.toFixed(2)} м²
2. Цена в $: ${step1.toFixed(2)} м² × $${c} = $${step2.toFixed(2)}
3. Итог в сомах: $${step2.toFixed(2)} × ${d} = *${step3.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} сом*
`;
    return output;
}

// --- ТОЧКА ВХОДА VERCEL (ОБРАБОТЧИК ВЕБХУКА) ---

module.exports = async (req, res) => {
  
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).send('OK');
  }
    
  if (req.method !== 'POST') {
    return res.status(200).send('Bot is running and waiting for POST requests.');
  }

  const update = req.body;

  if (!update || !update.message) {
    return res.status(200).send('No message update');
  }

  const msg = update.message;
  const chatId = msg.chat.id;
  const text = msg.text;
  const currentStep = userStates[chatId]; // Текущее состояние пользователя

  // --- ЛОГИКА КАЛЬКУЛЯТОРА (ПРИОРИТЕТ) ---
  if (currentStep && currentStep.waitingFor) {
      
      const stepKey = currentStep.waitingFor; // A, B, C или D
      const value = parseFloat(text.replace(',', '.'));

      if (isNaN(value) || value <= 0) {
          await bot.sendMessage(chatId, `❌ Неверный ввод. Пожалуйста, введите положительное число для ${STEPS[stepKey]}.`);
          return res.status(200).send('Invalid input');
      }

      // Сохраняем значение
      currentStep.data[stepKey] = value;
      
      // Переход к следующему шагу
      const nextSteps = ['A', 'B', 'C', 'D'];
      const currentIndex = nextSteps.indexOf(stepKey);
      
      if (currentIndex < nextSteps.length - 1) {
          // Идем к следующему параметру (B, C, D)
          const nextStepKey = nextSteps[currentIndex + 1];
          currentStep.waitingFor = nextStepKey;
          await bot.sendMessage(chatId, `Введите значение для параметра: *${STEPS[nextStepKey]}*`, { parse_mode: 'Markdown' });
      } else {
          // Расчет завершен!
          const resultText = calculateAkfa(currentStep.data);
          
          await bot.sendMessage(chatId, resultText, { 
              parse_mode: 'Markdown',
              reply_markup: createMainMenu()
          });

          // Очищаем состояние
          delete userStates[chatId]; 
      }
      
      return res.status(200).send('Calculator step handled');
  }

  // --- ЛОГИКА ОСНОВНОГО МЕНЮ ---
  
  if (text === '/start' || text === BUTTON_BACK) {
    // Очищаем состояние при возврате в главное меню
    if (userStates[chatId]) delete userStates[chatId]; 

    await bot.sendMessage(chatId, 'Вы в главном меню. Выберите действие:', {
      reply_markup: createMainMenu()
    });
  }
  else if (text === BUTTON_SITE) {
    await bot.sendMessage(chatId, 'Нажмите кнопку ниже:', {
      reply_markup: createSiteLinkInline()
    });
  }
  else if (text === BUTTON_CALC) {
      // Инициализируем состояние калькулятора
      userStates[chatId] = {
          waitingFor: 'A', // Начинаем с Высоты
          data: {}
      };
      await bot.sendMessage(chatId, '📐 *Запуск Калькулятора AKFA*\n\nВведите значение для параметра: *Высота (A)*', { parse_mode: 'Markdown' });
  }
  else if (text === BUTTON_CONTACTS) {
    await bot.sendMessage(
      chatId,
      '📞 +996 505 200 091\n📍 Старый толчок, Орозбекова 291в',
      { reply_markup: createMainMenu() } // Используем главное меню, чтобы не усложнять
    );
  }
  else {
    await bot.sendMessage(chatId, 'Извините, я вас не понимаю. Выберите действие из меню.', {
      reply_markup: createMainMenu()
    });
  }

  res.status(200).send('OK');
};