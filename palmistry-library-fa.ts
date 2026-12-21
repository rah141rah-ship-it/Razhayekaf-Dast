export type PalmistrySource = {
  id: string;
  title: string;
  author: string;
  year: string;
  note: string;
  url: string;
  license?: string;
};

export type PalmistryTopic = {
  id: string;
  title: string;
  tradition: string;
  summary: string;
  detail: string;
  historicalNote: string;
  sourceIds: string[];
};

export const palmistryTopics: PalmistryTopic[] = [
  {
    id: "samudrika",
    title: "سامودریکا شاسترا؛ شناخت نشانه‌های بدن",
    tradition: "سنت متنی هند",
    summary: "سامودریکا شاسترا نام یک سنت گسترده برای مطالعه نشانه‌های بدن است؛ کف دست تنها یکی از موضوعات آن است.",
    detail: "در منابع سانسکریت، نشانه‌های دست گاهی در کنار ویژگی‌های دیگر بدن بررسی می‌شوند. بنابراین نباید همه مطالبی را که امروز با عنوان کف‌بینی هندی منتشر می‌شود، یک نظام یکپارچه و ثابت فرض کرد. در این برنامه، هر برداشت با نام متن یا سنتی که به آن نسبت داده می‌شود ثبت خواهد شد.",
    historicalNote: "این عنوان به یک سنت تاریخی و متنوع اشاره دارد، نه یک کتاب واحد با نسخه و قواعد یکسان.",
    sourceIds: ["zysk-book", "hasta-project"]
  },
  {
    id: "rekha",
    title: "رِخا شاسترا؛ مطالعه خطوط",
    tradition: "اصطلاح‌شناسی سانسکریت",
    summary: "Rekhā به معنای خط یا اثر خطی است و Rekhāśāstra برای دانش یا سنت مطالعه خطوط به کار می‌رود.",
    detail: "در پژوهش‌های جدید درباره تاریخ کف‌بینی هند، Rekhāśāstra در چارچوب گسترده‌تر Sāmudrikaśāstra بررسی می‌شود. در نسخه‌های مختلف و دوره‌های تاریخی، نام‌گذاری و دسته‌بندی خطوط یکسان نیست؛ ازاین‌رو برنامه میان نام‌های کهنِ مستند و اصطلاحات رایج امروزی تفاوت می‌گذارد.",
    historicalNote: "چهارگانه امروزیِ خط قلب، سر، زندگی و سرنوشت را نباید بدون سند به همه متون کهن هند نسبت داد.",
    sourceIds: ["chstm-paper", "zysk-book"]
  },
  {
    id: "panilekha",
    title: "Pāṇilekhā؛ خطوط دست در یک متن بودایی سانسکریت",
    tradition: "متن روایی بودایی هند",
    summary: "فصل Pāṇilekhā به معنای «خطوط روی دست»، بخشی از Śārdūlakarṇāvadāna است.",
    detail: "پژوهش کنت زیس این فصل را به‌صورت انتقادی تصحیح و ترجمه کرده است. مقاله، ۳۴ بیت را بررسی می‌کند و آن را نمونه‌ای از صورت‌بندی نسبتاً کهن کف‌بینی در ادبیات هند می‌داند. این متن برای شناخت باورها و فرهنگ پیشگویی در محیط تاریخی خود اهمیت دارد؛ اما وجود آن در یک روایت بودایی به معنای تأیید کف‌بینی به‌عنوان آموزه اصلی یا دستور دینی بودا نیست.",
    historicalNote: "بر اساس پژوهش یادشده، این صورت از متن در نیمه دوم سده نهم میلادی وارد مجموعه متون شده است. تاریخ‌گذاری و انتساب باید با احتیاط و بر پایه مقاله علمی بیان شود.",
    sourceIds: ["zysk-2025", "zhou-2023"]
  },
  {
    id: "buddhist-context",
    title: "کف‌بینی و نگرش‌های بودایی",
    tradition: "زمینه تاریخی و دینی",
    summary: "متون بودایی را باید در بستر روایت، اخلاق رهبانی و فرهنگ عمومی زمان خود خواند.",
    detail: "در ادبیات بودایی، اشاره به اخترگویی، فال و نشانه‌خوانی الزاماً به معنای توصیه یا پذیرش آن نیست. برخی متون، پیشگویی و شیوه‌های کسب معاش از راه فال را برای راهبان نامناسب می‌شمارند. بنابراین برنامه، «متن بوداییِ حامل یک روایت درباره کف‌بینی» را از «آموزه یا توصیه بودایی» جدا نمایش می‌دهد.",
    historicalNote: "این بخش خلاصه‌ای تاریخی است؛ برای نسبت‌دادن حکم مشخص به یک متن باید نام متن، ترجمه و بند دقیق آن ثبت شود.",
    sourceIds: ["zhou-2023", "zysk-2025"]
  },
  {
    id: "mudra",
    title: "مودراها؛ زبان نمادین حالت دست",
    tradition: "هنر و آیین بودایی و هندی",
    summary: "مودراها حالت‌ها و ژست‌های نمادین دست در هنر و آیین هستند و با خطوط کف دست تفاوت دارند.",
    detail: "برای نمونه، در شمایل‌نگاری بودایی، حالت دست می‌تواند به مفاهیمی مانند آموزش، آرام‌کردن یا بخشش اشاره کند. این نشانه‌ها از شکل و وضعیت انگشتان و کف دست خوانده می‌شوند، نه از خطوط طبیعی پوست. به همین دلیل، مودراها در برنامه بخش تصویری جداگانه خواهند داشت و با تحلیل خطوط کف دست مخلوط نمی‌شوند.",
    historicalNote: "معانی مودرا بسته به دوره، منطقه، سنت هنری و بافت تصویر می‌تواند تفاوت داشته باشد.",
    sourceIds: ["mudra-study"]
  },
  {
    id: "four-lines",
    title: "چهار خط رایج در کف‌بینی معاصر",
    tradition: "اصطلاحات رایج امروزی",
    summary: "خط قلب، خط سر، خط زندگی و خط سرنوشت در بسیاری از راهنماهای معاصر دیده می‌شوند؛ اما این دسته‌بندی جهان‌شمول نیست.",
    detail: "در منابع تاریخی هندی، نام‌ها و دسته‌بندی‌ها با نظام امروزی یکسان نیستند. یک منبع پژوهشی آنلاین درباره متون سانسکریت یادآور می‌شود که در بخش‌های بررسی‌شده از Garuḍa Purāṇa نام‌هایی معادل خط دانش و خط زندگی دیده می‌شود، درحالی‌که برخی نام‌های رایج جدید در آن متون نیامده‌اند. بنابراین برنامه این چهار خط را برای ابزار ترسیم و آموزش عمومی حفظ می‌کند، ولی در بخش تاریخی فقط آنچه واقعاً در منبع آمده به همان منبع نسبت می‌دهد.",
    historicalNote: "تفسیرهای مربوط به شخصیت، عشق، عمر یا آینده، باورهای سنتی و سرگرمی‌اند و پشتوانه علمی برای پیش‌بینی قطعی ندارند.",
    sourceIds: ["hasta-project", "zysk-book"]
  }
];

export const palmistrySources: PalmistrySource[] = [
  {
    id: "zysk-2025",
    title: "Early Indian Palmistry. Śārdūlakarṇāvadāna: Pāṇilekhā",
    author: "Kenneth G. Zysk",
    year: "2025",
    note: "مقاله داوری‌شده، تصحیح انتقادی، ترجمه و یادداشت‌های فصل Pāṇilekhā؛ History of Science in South Asia, 13, 240–275.",
    url: "https://doi.org/10.18732/hssa128",
    license: "CC BY-SA"
  },
  {
    id: "zysk-book",
    title: "The Indian System of Human Marks",
    author: "Kenneth G. Zysk",
    year: "2015",
    note: "پژوهش تاریخی درباره نشانه‌های بدن در سنت هند، همراه با متون و ترجمه‌های سانسکریت.",
    url: "https://www.degruyterbrill.com/document/isbn/9789004299825/html"
  },
  {
    id: "hasta-project",
    title: "Hasta Sāmudrika: verses from Sanskrit texts",
    author: "پروژه پژوهشی متون سانسکریت",
    year: "بدون تاریخ درج‌شده",
    note: "گردآوری و مقابله گزیده‌هایی از Bṛhat Saṃhitā، Bhaviṣya Purāṇa، Garuḍa Purāṇa و Agni Purāṇa؛ ترجمه‌های مستقل پژوهشگر وب‌سایت.",
    url: "https://cs.rkmvu.ac.in/~tamal/jyotisha/hasta/"
  },
  {
    id: "chstm-paper",
    title: "Palmistry or the system of the bodily lines (Rekhāśāstra) and its spread westward",
    author: "Kenneth G. Zysk",
    year: "2026",
    note: "معرفی پژوهشی درباره جایگاه Rekhāśāstra در سنت گسترده‌تر Sāmudrikaśāstra و تاریخ انتقال آن.",
    url: "https://www.chstm.org/group/history-science-early-south-asia"
  },
  {
    id: "zhou-2023",
    title: "How Did Bhikṣuṇī Meet Indian Astrology?",
    author: "Liqun Zhou",
    year: "2023",
    note: "پژوهش درباره روایت Śārdūlakarṇāvadāna و زمینه‌های اخترشناسی و روایت بودایی.",
    url: "https://doi.org/10.3390/rel14050657"
  },
  {
    id: "mudra-study",
    title: "Mudras in Buddhist art",
    author: "The MAP Academy / Smarthistory",
    year: "2022",
    note: "مرور تصویری و تاریخی ژست‌های نمادین دست در هنر بودایی؛ برای معرفی مقدماتی مودراها، نه کف‌بینی.",
    url: "https://smarthistory.org/mudras-in-buddhist-art/"
  }
];
