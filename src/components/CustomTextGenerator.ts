/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Elegant dictionaries to build typing sequences
export const DICTIONARIES: Record<string, string[]> = {
  english: [
    "achievement", "algorithm", "ambition", "analyzer", "applet", "architecture", "attribute", "authentic",
    "battle", "behavior", "benchmark", "blueprint", "boundary", "calibration", "capacity", "character",
    "cognitive", "collection", "competence", "credential", "database", "deployment", "destination", "device",
    "dynamic", "efficiency", "emulation", "engineering", "enterprise", "execution", "expression", "feedback",
    "firestore", "framework", "functional", "global", "gradient", "guideline", "heritage", "identity",
    "interactive", "integrity", "intermediate", "invariant", "keyboard", "language", "leaderboard", "legend",
    "localStorage", "mechanical", "metadata", "milestone", "moderation", "multiplayer", "notification", "offline",
    "onboarding", "performance", "persistence", "platform", "precision", "production", "professional", "profile",
    "replicate", "responsive", "rhythm", "schema", "security", "session", "standalone", "statistics",
    "streak", "synonymous", "tactile", "telemetry", "tournament", "transition", "typography", "validation", "variance"
  ],
  uzbek: [
    "abadiy", "ajoyib", "alimlar", "andijon", "amaliyot", "buxoro", "bilim", "birlashgan", "bunyodkor", "buyuk",
    "darhaqiqat", "davlat", "dasturiy", "daho", "engil", "fargona", "falsafa", "fikrlash", "guzal", "gajda",
    "gumbaz", "hudud", "haqiqiy", "ijodiy", "ilm", "imkoniyat", "issiq", "jahon", "jasur", "kelajak",
    "kutubxona", "klaviatura", "loyiha", "madaniyat", "malaka", "meros", "maqbara", "mintaqa", "mustaqillik", "namangan",
    "orzu", "obidalar", "oliy", "poytaxt", "qarshi", "qadriyat", "registon", "samarqand", "sayyoh", "shaxs",
    "sharq", "shur", "tarix", "tashkilot", "tinchlik", "toshkent", "turizm", "ulkan", "uzb", "uzbekistan",
    "vatan", "vodiy", "xalq", "xiva", "yangilik", "yillar", "yoshlar", "zamonaviy", "ziyorat", "zamon"
  ],
  turkish: [
    "adalet", "bagimsiz", "basari", "biliyim", "birlikte", "cozum", "degisken", "deneyim", "destek", "dogru",
    "dunya", "durum", "egitim", "erisim", "farkli", "gelecek", "gelisim", "gercek", "guvenli", "harika",
    "hizli", "iletisim", "insan", "istatistik", "kalite", "klavye", "kutuphane", "lider", "mimari", "modern",
    "ogrenci", "ornek", "ozgurluk", "paylas", "platform", "program", "rehber", "saglik", "sistem", "surec",
    "tarih", "teknoloji", "toplum", "ulusal", "uretim", "uygulama", "veri", "yaratil", "yeni", "yonetim"
  ],
  russian: [
    "активность", "алгоритм", "анализ", "база", "безопасность", "библиотека", "будущее", "великий", "влияние", "время",
    "выбор", "выполнение", "данные", "действие", "достижение", "запись", "знание", "игра", "имя", "интеграция",
    "интерфейс", "история", "качество", "клавиатура", "кнопка", "код", "команда", "контроль", "культура", "мастер",
    "мир", "модель", "навык", "настройка", "общение", "опыт", "ошибка", "память", "платформа", "поддержка",
    "пользователь", "правило", "практика", "прогресс", "проект", "развитие", "результат", "рейтинг", "решение", "робот",
    "свобода", "семья", "сервер", "система", "скорость", "сообщение", "статистика", "таблица", "текст", "точность",
    "управление", "уровень", "успех", "цель", "цифра", "число", "шаг", "электронный", "эффект", "язык"
  ]
};

export const QUOTES_UZBEK_HERITAGE: string[] = [
  "Samarqand - yer yuzining saykali. Registon maydonidagi uchtalik madrasa buyuk Ulugbek, Sherdor va Tillakori dunyo me'morchiligining tengsiz durdonasidir.",
  "Amir Temur buyuk davlat arbobi, adolatli hukmdor va harbiy sarkarda bo'lib, kuch adolatdadir tamoyiliga qat'iy amal qilgan va ulkan saltanat barpo etgan.",
  "Al-Xorazmiy matematika algebrasiga asos solgan va algoritm atamasi uning nomidan kelib chiqqan buyuk olim va mutafakkir hisoblanadi.",
  "Buxoro minorayi kalon minorasi asrlar davomida sahrodagi karvonlarga mayoq bo'lib xizmat qilgan va o'zining qadimiy ulug'vorligini saqlab qolgan.",
  "Xiva shahri ichidagi Ichan Qala ochiq osmon ostidagi muzey bo'lib, uning tor ko'chalari va moviy gumbazlari insonni o'rta asrlarga sayohat qildiradi."
];

export const CODING_SNIPPETS: string[] = [
  "const calculateWpm = (chars, time) => Math.round((chars / 5) / (time / 60));",
  "interface UserProfile { uid: string; username: string; role: 'ROLE_USER' | 'ROLE_OWNER'; xp: number; }",
  "useEffect(() => { const timer = setInterval(() => setTicks(t => t + 1), 1000); return () => clearInterval(timer); }, []);",
  "export const db = getFirestore(app); const queryRef = query(collection(db, 'leaderboards'), orderBy('wpm', 'desc'));",
  "import { motion } from 'framer-motion'; <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>Typeverse</motion.div>"
];

export function generateWords(lang: string, count: number): string {
  const dictionary = DICTIONARIES[lang] || DICTIONARIES.english;
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const randomIndex = Math.floor(Math.random() * dictionary.length);
    result.push(dictionary[randomIndex]);
  }
  return result.join(" ");
}

export function generateParagraph(lang: string, type: 'general' | 'heritage' | 'coding'): string {
  if (type === 'coding') {
    return CODING_SNIPPETS[Math.floor(Math.random() * CODING_SNIPPETS.length)];
  }
  if (type === 'heritage' && lang === 'uzbek') {
    return QUOTES_UZBEK_HERITAGE[Math.floor(Math.random() * QUOTES_UZBEK_HERITAGE.length)];
  }

  // Generate general prose of words
  return generateWords(lang, 45);
}
