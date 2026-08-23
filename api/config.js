// Vercel Serverless Function: Puzzles & Stages Configuration API
let configStore = {
  time_puzzle: {
    title: 'ЧАС',
    targetDate: '2026-08-23',
    targetTime: '21:17',
    grid: [
      'А Б В Г Ґ Д Е Є Ж З И І Ї Й К',
      'Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ',
      'Ь Ю Я А Б В Г Ґ Д Е Є Ж З И І',
      'К У Х Н Я С Л І Д Т І Н Ь Ч А',
      'С Т Р І Л К А Г О Д И Н Н И К'
    ],
    coordinates: [
      { label: '04:01', row: 4, col: 1, char: 'К' },
      { label: '04:02', row: 4, col: 2, char: 'У' },
      { label: '04:03', row: 4, col: 3, char: 'Х' },
      { label: '04:04', row: 4, col: 4, char: 'Н' },
      { label: '04:05', row: 4, col: 5, char: 'Я' }
    ],
    expectedResult: 'КУХНЯ',
    physicalLocation: 'Кухня (годинник / стіна)',
    successRoute: '/echo/83',
    h1Delay: 25,
    h2Delay: 50,
    h3Delay: 80
  },
  social_puzzle: {
    question: 'Що тобі сказали?',
    acceptedAnswers: ['ТАМ, ДЕ ПОЧАЛОСЯ', 'ТАМ ДЕ ПОЧАЛОСЯ', 'ТАМ ДЕ ВСЕ ПОЧАЛОСЯ', 'ПОЧАТОК'],
    successMessage: 'Тепер усе стає трохи зрозумілішим. Подивись туди, куди тобі щойно сказали.',
    failureMessage: 'Схоже, це була не та відповідь. Спробуй ще раз.',
    successRoute: '/trace/29'
  }
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const key = new URL(req.url, `http://${req.headers.host}`).searchParams.get('key');
    if (key && configStore[key]) {
      return res.status(200).json({ success: true, data: configStore[key] });
    }
    return res.status(200).json({ success: true, config: configStore });
  }

  if (req.method === 'POST') {
    const { key, data } = req.body || {};
    if (key && data) {
      configStore[key] = { ...configStore[key], ...data };
      return res.status(200).json({ success: true, data: configStore[key] });
    }
    return res.status(400).json({ error: 'Missing key or data' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
