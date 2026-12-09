import type { Lang } from "./prompts.ts";

type T = {
  chooseLang: string;
  howStart: string;
  btnNew: string;
  btnWeb: string;
  webSteps: string;
  askChildName: string;
  childCreated: string;
  linked: string;
  linkInvalid: string;
  noChild: string;
  savedIn: string;
  savedPlain: string;
  reminder: string;
  btnUndo: string;
  btnWasQuestion: string;
  undone: string;
  notFound: string;
  limit: string;
  budget: string;
  voiceUnsupported: string;
  transcript: string;
  docReading: string;
  docSaved: string;
  docFailed: string;
  docFamilyOnly: string;
  docTooBig: string;
  docBadType: string;
  chooseChild: string;
  childSwitched: string;
  todayTitle: string;
  todayEmpty: string;
  weekNone: string;
  weekTitle: string;
  webLogin: string;
  langSet: string;
  familyOnlyQ: string;
  noAdd: string;
  meetingSoon: string;
  remind: string;
  digest: string;
  error: string;
  help: string;
  sosSteps: string;
  categories: Record<string, string>;
};

const ru: T = {
  chooseLang: "Сәлеметсіз бе! Здравствуйте! Hello!\n\nЯ <b>Oyla</b> — помощник для семьи с нейроотличным ребёнком.\nТілді таңдаңыз · Выберите язык · Choose a language:",
  howStart: "Как начнём?",
  btnNew: "Создать профиль здесь",
  btnWeb: "У меня есть аккаунт на сайте",
  webSteps: "Откройте сайт → <b>Настройки</b> → «Подключить Telegram» и нажмите Start в боте. Аккаунт свяжется сам.\n{site}",
  askChildName: "Как зовут ребёнка? Достаточно имени.",
  childCreated:
    "Готово, профиль <b>{name}</b> создан.\n\nПросто пишите мне, как прошёл день, — я разложу всё по разделам и поставлю напоминания. Если это вопрос — отвечу с учётом того, что знаю о {name}. Фото или PDF документа — сохраню и выпишу главное.\n\n/help — все команды · /web — вход на сайт",
  linked: "Telegram подключён к Oyla. Пишу про: <b>{name}</b>.\n/child — сменить ребёнка · /help — команды",
  linkInvalid: "Ссылка устарела. Создайте новую на сайте: Настройки → Telegram.",
  noChild: "Сначала добавьте ребёнка: /new",
  savedIn: "Записала в «{category}».",
  savedPlain: "Запись сохранена. Разобрать её автоматически сейчас не получилось.",
  reminder: "Напоминание: {title}, {when}",
  btnUndo: "Отменить",
  btnWasQuestion: "Это был вопрос",
  undone: "Запись удалена.",
  notFound: "Не нашла эту запись.",
  limit: "На сегодня лимит запросов к ассистенту исчерпан. Записи сохраняются как обычно.",
  budget: "Ассистент временно на паузе. Записи и документы сохраняются как обычно.",
  voiceUnsupported: "Голосовые я пока не расшифровываю. Нажмите микрофон на клавиатуре телефона — текст наберётся сам.",
  transcript: "Расшифровала: «{text}»",
  docReading: "Сохраняю документ и читаю его…",
  docSaved: "Документ сохранён: <b>{title}</b>",
  docFailed: "Файл сохранён, но прочитать его автоматически не получилось. Он есть на сайте в разделе «Документы».",
  docFamilyOnly: "Документы может добавлять только семья ребёнка.",
  docTooBig: "Файл больше 10 МБ.",
  docBadType: "Пришлите PDF или фото документа.",
  chooseChild: "Про кого записываем?",
  childSwitched: "Теперь пишу про <b>{name}</b>.",
  todayTitle: "<b>Сегодня и завтра</b>",
  todayEmpty: "На сегодня и завтра ничего не запланировано.",
  weekNone: "За эту неделю записей пока нет.",
  weekTitle: "<b>Неделя: {name}</b>",
  webLogin: "Вход на сайт — ссылка одноразовая, действует около часа:\n{link}",
  langSet: "Язык: Русский.",
  familyOnlyQ: "Ответы ассистента доступны семье ребёнка. Сохранила это как запись.",
  noAdd: "У вас нет прав добавлять записи для этого ребёнка.",
  meetingSoon: "Скоро встреча: <b>{title}</b> — {when}. Бриф можно подготовить на сайте в разделе «Встречи».",
  remind: "Напоминание: <b>{title}</b> — {when}",
  digest: "<b>Доброе утро.</b> Сегодня:",
  error: "Что-то пошло не так. Попробуйте ещё раз чуть позже.",
  help:
    "Пишите как другу:\n• наблюдение — сохраню в ленту\n• вопрос — отвечу (можно начать с «?»)\n• фото или PDF документа — сохраню и выпишу главное\n\n/today — ближайшие дела\n/week — сводка недели\n/child — выбрать ребёнка\n/new — добавить ребёнка\n/sos — трудный момент\n/web — войти на сайт\n/lang — язык",
  sosSteps:
    "<b>Прямо сейчас</b>\n1. Безопасность: уберите то, обо что можно удариться, дайте пространство.\n2. Меньше слов: короткие спокойные фразы, без споров.\n3. Тише и темнее: приглушите свет и звуки.\n4. Будьте рядом: спокойное присутствие помогает.\n5. Потом запишите, что было до и что помогло.",
  categories: {
    school: "Школа и садик",
    home: "Дом",
    regulation: "Эмоции и саморегуляция",
    communication: "Общение и речь",
    social: "Друзья и общество",
    sensory: "Сенсорика",
    sleep: "Сон",
    food: "Еда",
    win: "Победа",
    other: "Другое",
  },
};

const kk: T = {
  chooseLang: ru.chooseLang,
  howStart: "Неден бастаймыз?",
  btnNew: "Осында профиль жасау",
  btnWeb: "Сайтта аккаунтым бар",
  webSteps: "Сайтты ашыңыз → <b>Баптаулар</b> → «Telegram-ды қосу» және боттағы Start-ты басыңыз. Аккаунт өзі байланысады.\n{site}",
  askChildName: "Балаңыздың аты кім? Аты жеткілікті.",
  childCreated:
    "Дайын, <b>{name}</b> профилі жасалды.\n\nКүн қалай өткенін жаза беріңіз — мен бөлімдерге бөліп, еске салғыш қоямын. Сұрақ болса — {name} туралы білетінімді ескеріп жауап беремін. Құжаттың суреті немесе PDF — сақтап, негізгісін жазып беремін.\n\n/help — командалар · /web — сайтқа кіру",
  linked: "Telegram Oyla-ға қосылды. Кім туралы жазамыз: <b>{name}</b>.\n/child — баланы ауыстыру · /help — командалар",
  linkInvalid: "Сілтеменің мерзімі өтті. Сайтта жаңасын жасаңыз: Баптаулар → Telegram.",
  noChild: "Алдымен бала қосыңыз: /new",
  savedIn: "«{category}» бөліміне жаздым.",
  savedPlain: "Жазба сақталды. Оны қазір автоматты түрде талдау мүмкін болмады.",
  reminder: "Еске салу: {title}, {when}",
  btnUndo: "Болдырмау",
  btnWasQuestion: "Бұл сұрақ еді",
  undone: "Жазба жойылды.",
  notFound: "Бұл жазба табылмады.",
  limit: "Бүгінгі көмекшіге сұраныс шегі таусылды. Жазбалар әдеттегідей сақталады.",
  budget: "Көмекші уақытша тоқтатылды. Жазбалар мен құжаттар әдеттегідей сақталады.",
  voiceUnsupported: "Дауыстық хабарларды әзірге мәтінге айналдырмаймын. Телефон пернетақтасындағы микрофонды басыңыз — мәтін өзі теріледі.",
  transcript: "Мәтінге айналдырдым: «{text}»",
  docReading: "Құжатты сақтап, оқып жатырмын…",
  docSaved: "Құжат сақталды: <b>{title}</b>",
  docFailed: "Файл сақталды, бірақ оны автоматты түрде оқу мүмкін болмады. Ол сайттағы «Құжаттар» бөлімінде бар.",
  docFamilyOnly: "Құжаттарды тек баланың отбасы қоса алады.",
  docTooBig: "Файл 10 МБ-тан үлкен.",
  docBadType: "Құжаттың PDF-ін немесе суретін жіберіңіз.",
  chooseChild: "Кім туралы жазамыз?",
  childSwitched: "Енді <b>{name}</b> туралы жазамын.",
  todayTitle: "<b>Бүгін және ертең</b>",
  todayEmpty: "Бүгін мен ертеңге ештеңе жоспарланбаған.",
  weekNone: "Осы аптада әзірге жазба жоқ.",
  weekTitle: "<b>Апта: {name}</b>",
  webLogin: "Сайтқа кіру — сілтеме бір рет қолданылады, шамамен бір сағат жарамды:\n{link}",
  langSet: "Тіл: Қазақша.",
  familyOnlyQ: "Көмекшінің жауаптары баланың отбасына қолжетімді. Мұны жазба ретінде сақтадым.",
  noAdd: "Бұл бала үшін жазба қосуға құқығыңыз жоқ.",
  meetingSoon: "Жақында кездесу: <b>{title}</b> — {when}. Брифті сайттағы «Кездесулер» бөлімінде дайындауға болады.",
  remind: "Еске салу: <b>{title}</b> — {when}",
  digest: "<b>Қайырлы таң.</b> Бүгін:",
  error: "Бір нәрсе дұрыс болмады. Сәлден кейін қайталап көріңіз.",
  help:
    "Досыңызға жазғандай жазыңыз:\n• бақылау — күнделікке сақтаймын\n• сұрақ — жауап беремін («?» белгісінен бастауға болады)\n• құжаттың суреті немесе PDF — сақтап, негізгісін жазамын\n\n/today — жақын істер\n/week — апта шолуы\n/child — баланы таңдау\n/new — бала қосу\n/sos — қиын сәт\n/web — сайтқа кіру\n/lang — тіл",
  sosSteps:
    "<b>Дәл қазір</b>\n1. Қауіпсіздік: соғылып қалуы мүмкін заттарды алыңыз, кеңістік беріңіз.\n2. Сөз аз: қысқа, сабырлы сөйлемдер, дауласпаңыз.\n3. Тынышырақ әрі күңгірттеу: жарық пен дыбысты бәсеңдетіңіз.\n4. Қасында болыңыз: сабырлы түрде жанында болу көмектеседі.\n5. Кейін алдында не болғанын және не көмектескенін жазып қойыңыз.",
  categories: {
    school: "Мектеп пен балабақша",
    home: "Үй",
    regulation: "Эмоциялар және өзін реттеу",
    communication: "Қарым-қатынас және сөйлеу",
    social: "Достар және қоғам",
    sensory: "Сенсорика",
    sleep: "Ұйқы",
    food: "Тамақ",
    win: "Жетістік",
    other: "Басқа",
  },
};

const en: T = {
  chooseLang: ru.chooseLang,
  howStart: "How shall we start?",
  btnNew: "Create a profile here",
  btnWeb: "I have an account on the website",
  webSteps: "Open the website → <b>Settings</b> → “Connect Telegram” and press Start in the bot. Your account links automatically.\n{site}",
  askChildName: "What's your child's name? The first name is enough.",
  childCreated:
    "Done — <b>{name}</b>'s profile is ready.\n\nJust tell me how the day went and I'll file it and set reminders. If it's a question, I'll answer with what I know about {name}. Send a photo or PDF of a document and I'll save it and list the key points.\n\n/help — commands · /web — sign in on the website",
  linked: "Telegram is connected to Oyla. Writing about: <b>{name}</b>.\n/child — switch child · /help — commands",
  linkInvalid: "This link has expired. Create a new one on the website: Settings → Telegram.",
  noChild: "Add a child first: /new",
  savedIn: "Saved to “{category}”.",
  savedPlain: "Note saved. I couldn't sort it automatically right now.",
  reminder: "Reminder: {title}, {when}",
  btnUndo: "Undo",
  btnWasQuestion: "That was a question",
  undone: "Note deleted.",
  notFound: "I couldn't find that note.",
  limit: "You've reached today's assistant limit. Notes are still saved as usual.",
  budget: "The assistant is paused for now. Notes and documents are saved as usual.",
  voiceUnsupported: "I can't transcribe voice messages yet. Tap the microphone on your phone keyboard and the text will type itself.",
  transcript: "Transcribed: “{text}”",
  docReading: "Saving the document and reading it…",
  docSaved: "Document saved: <b>{title}</b>",
  docFailed: "The file is saved, but I couldn't read it automatically. It's on the website under Documents.",
  docFamilyOnly: "Only the child's family can add documents.",
  docTooBig: "The file is larger than 10 MB.",
  docBadType: "Send a PDF or a photo of the document.",
  chooseChild: "Who are we writing about?",
  childSwitched: "Now writing about <b>{name}</b>.",
  todayTitle: "<b>Today and tomorrow</b>",
  todayEmpty: "Nothing planned for today or tomorrow.",
  weekNone: "No notes this week yet.",
  weekTitle: "<b>Week: {name}</b>",
  webLogin: "Sign in on the website — single-use link, valid for about an hour:\n{link}",
  langSet: "Language: English.",
  familyOnlyQ: "Assistant answers are available to the child's family. I saved this as a note.",
  noAdd: "You don't have permission to add notes for this child.",
  meetingSoon: "Meeting soon: <b>{title}</b> — {when}. You can prepare a brief on the website under Meetings.",
  remind: "Reminder: <b>{title}</b> — {when}",
  digest: "<b>Good morning.</b> Today:",
  error: "Something went wrong. Please try again a bit later.",
  help:
    "Write to me like to a friend:\n• an observation — I'll save it to the story\n• a question — I'll answer (you can start with “?”)\n• a photo or PDF of a document — I'll save it and list the key points\n\n/today — what's coming up\n/week — weekly summary\n/child — choose a child\n/new — add a child\n/sos — hard moment\n/web — sign in on the website\n/lang — language",
  sosSteps:
    "<b>Right now</b>\n1. Safety: move away anything they could get hurt on, give space.\n2. Fewer words: short calm phrases, no arguing.\n3. Quieter and dimmer: lower lights and sounds.\n4. Stay close: calm presence helps.\n5. Later, note what came before and what helped.",
  categories: {
    school: "School",
    home: "Home",
    regulation: "Feelings and regulation",
    communication: "Communication",
    social: "Friends and social",
    sensory: "Sensory",
    sleep: "Sleep",
    food: "Food",
    win: "Win",
    other: "Other",
  },
};

export const BOT: Record<Lang, T> = { ru, kk, en };

export function f(t: string, vars: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
