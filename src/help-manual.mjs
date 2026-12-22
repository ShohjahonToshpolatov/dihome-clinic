import { cyrillic, newAlphabet } from "../public/i18n.mjs";
export const helpRoles = [
  "admin",
  "manager",
  "reception",
  "doctor",
  "nurse",
  "cashier",
  "kitchen",
  "laboratory",
  "diagnostics",
];
export const helpRoutes = {
  dashboard: helpRoles,
  patients: [
    "admin",
    "manager",
    "reception",
    "doctor",
    "nurse",
    "cashier",
    "laboratory",
    "diagnostics",
  ],
  reception: ["admin", "manager", "reception", "cashier"],
  visits: ["admin", "manager", "reception", "cashier", "doctor"],
  followups: ["admin", "manager", "reception", "cashier", "doctor"],
  doctor: ["admin", "doctor"],
  laboratory: [
    "admin",
    "manager",
    "reception", "cashier",
    "doctor",
    "nurse",
    "laboratory",
  ],
  diagnostics: [
    "admin",
    "manager",
    "reception", "cashier",
    "doctor",
    "nurse",
    "diagnostics",
  ],
  wards: ["admin", "manager", "reception", "cashier", "nurse"],
  billing: ["admin", "manager", "cashier"],
  kitchen: ["admin", "manager", "kitchen"],
  stock: ["admin", "manager", "nurse", "kitchen"],
  expenses: ["admin", "manager", "cashier"],
  reports: ["admin", "manager", "cashier", "doctor"],
  tariffs: ["admin", "doctor"],
  notifications: ["admin"],
  audit: ["admin", "manager"],
  settings: ["admin"],
  integrations: ["admin"],
  account: helpRoles,
};
export function helpText(values, lang = "uz-Latn") {
  const s = values[lang === "ru" ? 1 : lang === "en" ? 2 : 0];
  return lang === "uz-Cyrl"
    ? cyrillic(s)
    : lang === "uz-New"
      ? newAlphabet(s)
      : s;
}
const all = helpRoles,
  front = ["admin", "manager", "reception", "cashier"],
  clinical = ["admin", "doctor", "nurse"],
  finance = ["admin", "manager", "cashier"];
const articles = [];
const add = (id, roles, route, keywords, title, steps) =>
  articles.push({ id, roles, route: "#" + route, keywords, title, steps });
add(
  "start",
  all,
  "dashboard",
  "boshlash ishlat foydalan yordam yo‘riqnoma login kirish parol start help guide login password инструкция войти пароль",
  ["Tizimdan foydalanishni boshlash", "Начало работы", "Getting started"],
  [
    [
      "Shaxsiy login va parolingiz bilan kiring. Birinchi kirishda vaqtinchalik parolni almashtiring.",
      "Войдите с личным логином и паролем. При первом входе замените временный пароль.",
      "Sign in with your personal account. Replace the temporary password on first login.",
    ],
    [
      "Chap menyuda faqat vazifangizga ruxsat etilgan bo‘limlar chiqadi. Bemorni yuqoridagi qidiruvdan toping.",
      "В левом меню доступны разделы вашей роли. Ищите пациента через верхнюю строку поиска.",
      "The sidebar shows sections allowed for your role. Use the top search to find a patient.",
    ],
    [
      "Pastki o‘ngdagi yordamchidan amalni so‘rang yoki Qo‘llanma bo‘limini oching. Ish tugagach Chiqish tugmasini bosing.",
      "Спросите помощника справа внизу или откройте руководство. По окончании работы нажмите «Выйти».",
      "Ask the bottom-right assistant or open the manual. Sign out when finished.",
    ],
  ],
);
add(
  "account",
  all,
  "account",
  "hisob akkaunt parol telegram ulash profil password account telegram пароль аккаунт",
  [
    "Shaxsiy hisob va Telegram",
    "Личный аккаунт и Telegram",
    "Account and Telegram",
  ],
  [
    [
      "Mening hisobim sahifasida o‘z parolingizni almashtirishingiz mumkin. Parolingizni boshqa xodimga bermang.",
      "В разделе «Мой аккаунт» можно изменить пароль. Не передавайте его коллегам.",
      "Change your password under My account. Do not share it with colleagues.",
    ],
    [
      "Telegram bot sozlangan bo‘lsa Telegram hisobini ulash tugmasidan bir martalik kod oling va botga yuboring.",
      "Если бот настроен, получите одноразовый код подключения Telegram и отправьте его боту.",
      "If the bot is configured, obtain a one-time Telegram linking code and send it to the bot.",
    ],
    [
      "Bot ulanmagan bo‘lsa administrator sozlaydi. Telefon yo‘qolsa Telegramni uzing; undan ochilgan sessiyalar yopiladi.",
      "Если бот не подключён, обратитесь к администратору. При потере телефона отключите Telegram для завершения его сессий.",
      "Ask the administrator to configure an unavailable bot. Unlink Telegram if the phone is lost to revoke its sessions.",
    ],
  ],
);
add(
  "assistant",
  all,
  "account",
  "ai suniy intellekt yordamchi bot savol chat gemini deepseek assistant чат помощник",
  [
    "Yordamchi qanday ishlaydi?",
    "Как работает помощник",
    "How the assistant works",
  ],
  [
    [
      "Yordamchi faqat dasturdagi amallarni va sizning vazifangizga tegishli qo‘llanmani tushuntiradi.",
      "Помощник объясняет работу программы только в пределах вашей роли.",
      "The assistant explains software procedures within your role.",
    ],
    [
      "Bemor ismi, telefon, tashxis, parol yoki API kalitini chatga yozmang. Yordamchi bemor bazasidan ma’lumot olmaydi va amallarni bajarmaydi.",
      "Не вводите имена пациентов, телефоны, диагнозы, пароли и API-ключи. Помощник не читает базу пациентов и не выполняет операции.",
      "Do not enter patient names, phones, diagnoses, passwords or API keys. The assistant does not read patient records or execute operations.",
    ],
    [
      "AI ulanmasa yoki kvota tugasa mahalliy qo‘llanma javob beradi. Javobdagi bo‘lim havolasi orqali o‘zingiz amalni bajarasiz.",
      "При отсутствии AI или исчерпании квоты отвечает локальное руководство. Переходите по ссылке раздела и выполняйте действие самостоятельно.",
      "The local manual remains available without AI or after quota failure. Follow section links and perform actions yourself.",
    ],
  ],
);
add(
  "front-patient",
  [...front, "doctor"],
  "patients",
  "yangi bemor ro‘yxat royxat registratsiya new patient register пациент регистрация",
  [
    "Bemor va bajarilgan tashrifni yozish",
    "Регистрация пациента и визита",
    "Register a patient and completed visit",
  ],
  [
    [
      "Bemorlar → Bemor va tashrif yozish tugmasini bosing. Avval qidirib, takroriy karta ochilmasligini tekshiring.",
      "Откройте «Пациенты» → регистрацию пациента и визита. Сначала проверьте поиском, нет ли существующей карты.",
      "Open Patients → Register patient and visit. Search first to avoid duplicate records.",
    ],
    [
      "Yangi bemor yoki Mavjud bemorni tanlang. Kontaktlar, shifokor, bajarilgan sana, xizmatlar va miqdorni belgilang.",
      "Выберите нового или существующего пациента, врача, дату выполненного визита, услуги и количество.",
      "Select a new or existing patient, doctor, performed date, services and quantities.",
    ],
    [
      "Jami va to‘lovni tekshiring. Kassir / registrator to‘liq summani qabul qiladi, Saqlash va chekni ochishni bosadi. Shifokor o‘z qabulini yakunlaydi. Kelajak qabulini Qabul va navbatda belgilang.",
      "Кассир / регистратор принимает полную оплату и открывает квитанцию. Врач завершает приём. Будущую запись создавайте в разделе приёма.",
      "Cashier / reception collects full payment and opens the receipt. The doctor completes the examination. Schedule future appointments through Reception.",
    ],
  ],
);
add(
  "front-edit",
  front,
  "patients",
  "bemor tahrir telefon ism karta edit patient phone исправить пациент телефон",
  [
    "Bemor kontaktlarini tahrirlash",
    "Изменение контактов пациента",
    "Edit patient contact details",
  ],
  [
    [
      "Bemorlar ro‘yxatidan kerakli kartani oching va Tahrirlashni bosing.",
      "Откройте карту пациента и нажмите «Изменить».",
      "Open the patient card and choose Edit.",
    ],
    [
      "Ism, telefon va boshqa kontaktlarni tekshirib saqlang. O‘zgarish oldingi/yangi qiymat bilan jurnalda qoladi.",
      "Проверьте имя, телефон и контакты, затем сохраните. Старые и новые значения сохраняются в журнале.",
      "Review contact details and save. Previous and new values remain in the audit log.",
    ],
    [
      "Moliyaviy tarixni kontakt tahriri orqali o‘zgartirib bo‘lmaydi. Bir bemorga ikki karta ochilgan bo‘lsa rahbarga bildiring.",
      "Редактирование контактов не меняет финансовую историю. О дублирующихся картах сообщите руководителю.",
      "Contact edits do not change financial history. Report duplicate cards to the owner.",
    ],
  ],
);
add(
  "front-booking",
  front,
  "reception",
  "qabul navbat yozil bron appointment booking reception очередь запись перенос отмена",
  [
    "Kelajak qabuliga yozish va navbat",
    "Запись на приём и очередь",
    "Schedule an appointment",
  ],
  [
    [
      "Qabul va navbat → Yangi qabul. Bemor, shifokor, xizmat, sana va vaqtni tanlang.",
      "Приём и очередь → новая запись. Выберите пациента, врача, услугу, дату и время.",
      "Reception → New appointment. Choose patient, doctor, service, date and time.",
    ],
    [
      "Shifokor jadvali va vaqt to‘qnashuvi tekshiriladi. Xizmat tanlansa tegishli xizmat haqi hisoblanadi.",
      "Проверяются график врача и пересечения времени. Выбранная услуга добавляется в счёт.",
      "The schedule and time conflicts are checked. A selected service is charged to the patient.",
    ],
    [
      "Kutayotgan qabulni ko‘chirish yoki sabab bilan bekor qilish mumkin. Zarur bo‘lsa qabul talonini chiqaring; xizmatni qayta hisoblamang.",
      "Ожидающую запись можно перенести или отменить с причиной. При необходимости распечатайте талон; не начисляйте услугу повторно.",
      "Reschedule a waiting appointment or cancel with a reason. Print the ticket if needed; avoid duplicate charges.",
    ],
  ],
);
add(
  "front-payment",
  ["doctor"],
  "patients",
  "tolov to‘lov pul tolangan to‘langan summa qarz payment paid cash оплата оплачено касса",
  [
    "To‘lov maydoni nega yo‘q?",
    "Почему нет поля оплаты?",
    "Where is the payment field?",
  ],
  [
    [
      "Shifokor hisobida to‘lov kiritish huquqi yo‘q. Bemor va tashrifni xizmatlar bilan saqlang.",
      "Врач не может проводить оплату. Сохраните пациента и визит с услугами.",
      "Doctor accounts cannot collect money. Save the patient and services first.",
    ],
    [
      "To‘lovni kassir Kassa va to‘lovlar bo‘limida bemorni topib qabul qiladi va kvitansiya chiqaradi.",
      "Кассир найдёт пациента в разделе кассы, примет платёж и выдаст квитанцию.",
      "The cashier finds the patient in Billing, records payment and issues a receipt.",
    ],
    [
      "Shu oynadagi to‘lov 0 bo‘lishi hali pul qayd etilmaganini bildiradi. Rahbar/manager oynasida to‘langan summa maydoni bor; sizga qo‘shimcha huquq kerak bo‘lsa rahbar belgilaydi.",
      "Нулевая оплата в форме означает, что платёж здесь не записан. У руководителя/менеджера поле оплаты есть; дополнительные права определяет руководитель.",
      "Zero payment here means this form has not recorded a payment. Owner/manager accounts have the payment input; ask the owner about role changes.",
    ],
  ],
);
add(
  "followups",
  [...front, "doctor"],
  "followups",
  "qayta keyingi tashrif kelmay eslatma followup return missed reminder повторный визит напоминание",
  ["Qayta kelishlar nazorati", "Повторные визиты", "Follow-up visits"],
  [
    [
      "Tashrif yozishda Keyingi tashrif sanasini yoki 7/14/15/30 kun tugmasini tanlang.",
      "При записи визита укажите следующий визит или выберите 7/14/15/30 дней.",
      "Set the next visit date or choose 7/14/15/30 days when recording a visit.",
    ],
    [
      "Qayta kelishlar sahifasida muddati o‘tganlar ko‘rinadi. Tashrif yozish bemor va mas’ul shifokorni tanlaydi.",
      "Просроченные возвраты отображаются в повторных визитах. Запись визита подставляет пациента и ответственного врача.",
      "The Follow-ups page shows overdue returns. Record visit selects the patient and responsible doctor.",
    ],
    [
      "Qayta tashrifda muddati kelgan eski eslatma yopiladi. Sana almashtirish yoki sabab bilan yopish mumkin. Hozir bemorga avtomatik SMS yuborilmaydi.",
      "При повторном визите старое наступившее напоминание закрывается. Можно перенести дату или закрыть с причиной. Автоматические SMS пациенту не отправляются.",
      "A return visit completes older due reminders. Reschedule or dismiss with a reason. Automatic patient SMS is not connected.",
    ],
  ],
);
add(
  "cash-shift",
  finance,
  "billing",
  "smena ochish yopish naqd sanoq farq shift open close cash смена открыть закрыть остаток",
  [
    "Kassa smenasini ochish va yopish",
    "Открытие и закрытие кассовой смены",
    "Open and close a cash shift",
  ],
  [
    [
      "Kassa va to‘lovlar → Smenani ochish. Kassadagi boshlang‘ich naqd pulni kiriting; kassir to‘lovdan oldin smena ochadi.",
      "Касса → открытие смены. Укажите начальную наличность; кассир открывает смену до приёма платежей.",
      "Billing → Open shift. Enter opening cash; cashiers must open a shift before accepting payments.",
    ],
    [
      "Naqd tushum, qaytarim va xarajatlar smenaning hisoblangan qoldig‘iga ta’sir qiladi. Karta va o‘tkazmani naqd deb yozmang.",
      "Наличные платежи, возвраты и расходы меняют расчётный остаток. Не записывайте карту или перевод как наличные.",
      "Cash receipts, refunds and expenses affect expected cash. Record card and transfer separately.",
    ],
    [
      "Smenani yopishda haqiqiy naqdni sanab kiriting. Farq bo‘lsa sabab yozing; tarixda hisoblangan va sanalgan qoldiq saqlanadi.",
      "При закрытии пересчитайте фактическую наличность. При расхождении укажите причину; оба остатка сохраняются.",
      "Count actual cash when closing. Give a reason for any discrepancy; expected and counted amounts remain in history.",
    ],
  ],
);
add(
  "cash-payment",
  finance,
  "billing",
  "tolov to‘lov pul qabul tolangan to‘langan summa depozit avans qarz payment paid collect deposit debt оплата платёж долг аванс",
  [
    "Bemor to‘lovini qabul qilish",
    "Приём оплаты пациента",
    "Collect a patient payment",
  ],
  [
    [
      "Kassir / registrator avval smena ochadi. Yangi bemor uchun Bemor va tashrif yozish oynasini oching; mavjud hisobni yopish uchun Kassa va to‘lovlardan bemorni tanlang.",
      "Кассир сначала открывает смену. Касса → приём оплаты; проверьте карту и задолженность пациента.",
      "Cashier / reception opens a shift, then registers the patient and services through Quick entry. Use Billing for an existing unpaid account.",
    ],
    [
      "To‘lov/depozit turini, summa va haqiqiy usulni — naqd, karta yoki bank o‘tkazmasini — kiriting. Bir nechta shifokor bo‘lsa mas’ulini tanlang.",
      "Укажите платёж/депозит, сумму и фактический способ: наличные, карта, перевод. При нескольких врачах выберите ответственного.",
      "Choose payment/deposit, amount and actual method: cash, card or transfer. Select the responsible doctor for a multi-doctor patient.",
    ],
    [
      "Kassirda to‘liq summa avtomatik hisoblanadi; avans hisobga olinadi. Qisman to‘lov rad etiladi. Saqlash va chekni ochishni bir marta bosing. To‘lovni tahrirlab yoki o‘chirib bo‘lmaydi.",
      "Сумма рассчитывается полностью с учётом аванса. Частичный платёж отклоняется. Сохраните один раз и откройте квитанцию. Платёж нельзя изменить или удалить.",
      "The full amount is calculated with existing credit applied. Partial payment is rejected. Save once and open the receipt. Posted payments cannot be edited or deleted.",
    ],
  ],
);
add(
  "cash-receipt",
  finance,
  "billing",
  "chek kvitansiya chop printer print receipt pdf чек печать квитанция распечат",
  ["Kvitansiya va chek chiqarish", "Печать квитанции", "Print a receipt"],
  [
    [
      "Kassa va to‘lovlar tarixidagi to‘lov yonidan Chop etish tugmasini bosing.",
      "В истории платежей нажмите печать рядом с нужным платежом.",
      "Choose Print beside a payment in Billing history.",
    ],
    [
      "58 mm, 80 mm yoki A4 formatini tanlang. Brauzerning Print oynasida printer yoki PDF saqlashni tanlang.",
      "Выберите 58 мм, 80 мм или A4. В диалоге печати браузера выберите принтер либо PDF.",
      "Select 58 mm, 80 mm or A4, then choose a printer or Save as PDF in the browser.",
    ],
    [
      "Bu ichki kvitansiya; fiskal kassa integratsiyasi ulanmagan. Printer bo‘lmasa PDF orqali ko‘rinishini tekshiring.",
      "Это внутренняя квитанция; фискальная интеграция не подключена. Без принтера проверьте PDF.",
      "This is an internal receipt; fiscal integration is not connected. Use PDF to preview without a printer.",
    ],
  ],
);
add(
  "cash-refund",
  ["manager", "cashier"],
  "billing",
  "qaytar qaytarim refund return money возврат вернуть",
  ["Pul qaytarishga so‘rov berish", "Запрос возврата", "Request a refund"],
  [
    [
      "Bemorning sarflanmagan avansi borligini tekshiring. Kassa → Pul qaytarish so‘rovi orqali summa, usul va sababni kiriting.",
      "Проверьте неиспользованный аванс. В кассе создайте запрос возврата с суммой, способом и причиной.",
      "Check unused patient credit. Create a refund request in Billing with amount, method and reason.",
    ],
    [
      "Xo‘jayin tasdiqlashini kuting. O‘zingiz bergan so‘rovni o‘zingiz tasdiqlay olmaysiz.",
      "Дождитесь одобрения владельца. Нельзя одобрить собственный запрос.",
      "Wait for owner approval. You cannot approve your own request.",
    ],
    [
      "Tasdiqlangan so‘rovda Bajarish tugmasini bosing. U bir marta bajariladi; naqd qaytarim smenadagi puldan oshmaydi.",
      "В одобренном запросе нажмите выполнение. Операция выполняется один раз; наличный возврат ограничен кассовым остатком.",
      "Execute an approved request once. Cash refunds cannot exceed available shift cash.",
    ],
  ],
);
add(
  "cash-expense",
  ["manager", "cashier"],
  "expenses",
  "xarajat chiqim rasxod expense rent salary расход аренда зарплата",
  ["Xarajatga tasdiqlash so‘rovi", "Запрос расхода", "Request an expense"],
  [
    [
      "Xarajatlar → Xarajat so‘rovi. Nomi, tur, summa, sana, to‘lov usuli va sababni yozing.",
      "Расходы → запрос расхода. Укажите название, категорию, сумму, дату, способ и причину.",
      "Expenses → Request expense. Enter title, category, amount, date, method and reason.",
    ],
    [
      "Xo‘jayin tasdiqlagach so‘rovni bajaring. Rad etilgan so‘rovni ijro qilib bo‘lmaydi.",
      "Выполните запрос после одобрения владельцем. Отклонённый запрос исполнить нельзя.",
      "Execute after owner approval. Rejected requests cannot be executed.",
    ],
    [
      "Naqd xarajat uchun ochiq smena va yetarli qoldiq kerak. Ombor xaridi avtomatik xarajatga kirgan bo‘lsa uni yana yozmang.",
      "Для наличного расхода нужны открытая смена и достаточный остаток. Не дублируйте автоматически учтённую закупку склада.",
      "Cash expenses require an open shift and sufficient funds. Do not duplicate inventory purchases already posted as expenses.",
    ],
  ],
);
add(
  "finance-report",
  finance,
  "reports",
  "hisobot tushum excel eksport moliya daromad report revenue excel export отчёт выручка экспорт",
  [
    "Tushum va qarzdorlik hisobotlari",
    "Отчёты по поступлениям",
    "Revenue reports",
  ],
  [
    [
      "Hisobotlar sahifasida boshlanish/tugash sanasi va kerak bo‘lsa shifokorni tanlang, Ko‘rsatishni bosing.",
      "В отчётах выберите период и при необходимости врача, затем примените фильтр.",
      "Choose a period and optional doctor in Reports, then apply the filter.",
    ],
    [
      "Xizmat haqi, tushum va qaytarim alohida. Bu shifokor maoshi yoki buxgalteriya foydasi emas; biriktirilmagan tushum alohida ko‘rsatiladi.",
      "Начисления, поступления и возвраты разделены. Это не зарплата врача и не бухгалтерская прибыль; нераспределённые платежи отмечены отдельно.",
      "Billed services, receipts and refunds are separate. These are not salary or accounting profit; unassigned receipts are shown separately.",
    ],
    [
      "Excel yuklash orqali tanlangan hisobotni oling. Bemor qarzi va avansini Bemorlar yoki Kassa sahifasidan tekshiring.",
      "Выгрузите выбранный отчёт в Excel. Долги и авансы проверяйте в пациентах или кассе.",
      "Download the selected report as Excel. Check patient debt and credit in Patients or Billing.",
    ],
  ],
);
add(
  "doctor-note",
  ["admin", "doctor"],
  "doctor",
  "tashxis shikoyat anamnez davolash korik ko‘rik note examination diagnosis clinical tashxisni диагноз осмотр лечение жалобы",
  [
    "Ko‘rik va tibbiy yozuv",
    "Осмотр и медицинская запись",
    "Examination and clinical note",
  ],
  [
    [
      "Shifokor kabinetida o‘z qabulingiz yonidagi Ko‘rik tugmasini bosing va bemor kartasini tekshiring.",
      "В кабинете врача откройте осмотр своей записи и проверьте карту пациента.",
      "Open Examination for your appointment in Doctor workspace and verify the patient.",
    ],
    [
      "Shikoyat, anamnez, tashxis, davolash rejasi va parhezni o‘zingizning klinik xulosangiz asosida kiriting.",
      "Внесите жалобы, анамнез, диагноз, план и диету на основании собственного клинического заключения.",
      "Enter complaints, history, diagnosis, plan and diet based on your own clinical assessment.",
    ],
    [
      "Saqlang. Tahrirda oldingi nusxalar qoladi. Yordamchi tashxis yoki davolash tavsiyasi bermaydi.",
      "Сохраните. При изменениях сохраняются предыдущие версии. Помощник не назначает диагноз и лечение.",
      "Save the note. Prior versions remain after edits. The assistant does not diagnose or recommend treatment.",
    ],
  ],
);
add(
  "doctor-services",
  ["doctor"],
  "tariffs",
  "tarif narx xizmat ozim o‘zim price services tariff цена услуги тариф",
  [
    "O‘z xizmatlari va tariflarini ko‘rish",
    "Свои услуги и тарифы",
    "View your services and tariffs",
  ],
  [
    [
      "Shifokor tariflari sahifasida o‘zingizga biriktirilgan xizmat va narxlarni ko‘ring.",
      "Посмотрите назначенные услуги и цены в тарифах врача.",
      "View assigned services and prices under Doctor tariffs.",
    ],
    [
      "Tarifni rahbar belgilaydi. Xato narx bo‘lsa rahbarga xabar bering; shifokor uni o‘zgartira olmaydi.",
      "Тарифы задаёт владелец. Сообщите ему об ошибке; врач не может менять цены.",
      "The owner manages tariffs. Report an incorrect price; doctors cannot edit it.",
    ],
    [
      "Bemor va tashrif yozishda bir nechta xizmat tanlash mumkin. Saqlangan tashrif narxi keyingi tarif o‘zgarishi bilan almashmaydi.",
      "При записи визита можно выбрать несколько услуг. Сохранённая цена не меняется при обновлении тарифов.",
      "A visit can contain several services. Saved visit prices are preserved after tariff changes.",
    ],
  ],
);
add(
  "doctor-report",
  ["doctor"],
  "reports",
  "tushum hisobot daromad excel natija report earnings revenue income отчёт доход выручка",
  ["Shifokorning o‘z hisoboti", "Личный отчёт врача", "Your doctor report"],
  [
    [
      "Hisobotlar sahifasida davrni tanlang va Ko‘rsatishni bosing.",
      "Выберите период в отчётах и примените фильтр.",
      "Select a period in Reports and apply it.",
    ],
    [
      "Faqat sizga biriktirilgan xizmat, to‘lov va ko‘riklar ko‘rsatiladi. Boshqa shifokor yoki klinika umumiy tushumi ochilmaydi.",
      "Отображаются только ваши услуги, платежи и осмотры. Общая выручка клиники и данные других врачей недоступны.",
      "Only your attributed services, payments and examinations are shown. Other doctors and clinic-wide revenue are unavailable.",
    ],
    [
      "Excel yuklash mumkin. Bu ko‘rsatkichlar ish haqi emas; maosh/ulush hisoblash hozir ulanmagan.",
      "Можно скачать Excel. Показатели не являются зарплатой; расчёт доли и зарплаты не подключён.",
      "Download as Excel if needed. These figures are not salary; commission and payroll are not connected.",
    ],
  ],
);
add(
  "clinical-orders",
  [...front, "doctor", "nurse"],
  "laboratory",
  "analiz tahlil yollanma yo‘llanma buyurtma laboratoriya uzi order test referral анализ направление узи",
  [
    "Laboratoriya va UZI yo‘llanmasi",
    "Направление на анализ или УЗИ",
    "Order a test or diagnostic exam",
  ],
  [
    [
      "Laboratoriya yoki UZI va diagnostika → Yangi buyurtma. Bemor, xizmat va mavjud bo‘lsa mas’ul mutaxassisni tanlang.",
      "Лаборатория или диагностика → новый заказ. Выберите пациента, услугу и при наличии специалиста.",
      "Open Laboratory or Diagnostics → New order. Choose patient, service and optional assigned specialist.",
    ],
    [
      "Saqlang. Xizmat haqi avtomatik hisobga kiradi; ayni xizmatni qo‘lda ikkinchi marta qo‘shmang.",
      "Сохраните. Стоимость добавляется автоматически; не начисляйте ту же услугу вручную повторно.",
      "Save. The service is charged automatically; do not add the same charge manually again.",
    ],
    [
      "Natijani tegishli laborant/UZI mutaxassisi kiritadi. Registrator klinik xulosa matnini ko‘rmaydi; shifokor tegishli bemor kartasidan ko‘radi.",
      "Результат вносит соответствующий специалист. Регистратор не видит клиническое заключение; врач видит доступную ему карту.",
      "The assigned specialist records the result. Reception cannot read clinical conclusions; the doctor reads results in an authorized patient card.",
    ],
  ],
);
add(
  "clinical-prescription",
  ["admin", "doctor"],
  "doctor",
  "retsept tayinlov dori prescribe prescription medicine рецепт назначение",
  ["Dori tayinlovini qayd etish", "Запись назначений", "Record a prescription"],
  [
    [
      "O‘z ko‘rigingiz yoki bemor kartasidan Dori tayinlash tugmasini oching.",
      "Откройте назначения из своего осмотра или карты пациента.",
      "Open Prescribe from your examination or patient card.",
    ],
    [
      "Shifokor belgilagan dori, doza, qabul tezligi, davomiylik va ko‘rsatmani kiriting.",
      "Введите назначенные врачом препарат, дозу, частоту, длительность и инструкции.",
      "Enter the clinician-chosen medication, dose, frequency, duration and instructions.",
    ],
    [
      "Saqlab A4/PDF blankni oching. Yordamchi dori yoki doza tanlamaydi; apteka sotuvi ulanmagan.",
      "Сохраните и откройте бланк A4/PDF. Помощник не выбирает препарат или дозу; аптечная продажа не подключена.",
      "Save and open the A4/PDF form. The assistant does not select medication or dose; pharmacy sales are not connected.",
    ],
  ],
);
add(
  "clinical-vitals",
  clinical,
  "patients",
  "bosim puls harorat spo2 vazn korsat ko‘rsat vitals pressure temperature показатели давление пульс",
  [
    "Bemor ko‘rsatkichlarini yozish",
    "Показатели пациента",
    "Record patient observations",
  ],
  [
    [
      "Tegishli bemor kartasidan Ko‘rsatkichlarni yozish tugmasini oching.",
      "Откройте запись показателей из доступной карты пациента.",
      "Open Record observations in an authorized patient card.",
    ],
    [
      "O‘lchangan bosim, puls, harorat, SpO2 va vaznni tegishli birlikda kiriting.",
      "Введите измеренные давление, пульс, температуру, SpO2 и вес в соответствующих единицах.",
      "Enter measured blood pressure, pulse, temperature, SpO2 and weight using the appropriate units.",
    ],
    [
      "Tekshirib saqlang. Dastur yozuvni saqlaydi; natijaning tibbiy talqinini mas’ul shifokor qiladi.",
      "Проверьте и сохраните. Медицинскую интерпретацию выполняет ответственный врач.",
      "Review and save. The responsible clinician interprets the measurements.",
    ],
  ],
);
add(
  "lab-work",
  ["admin", "laboratory"],
  "laboratory",
  "laboratoriya namuna olish analiz holat laboratory sample collect worklist проба образец лаборатория",
  [
    "Laboratoriya ish ro‘yxati va namuna",
    "Лабораторная очередь и образцы",
    "Laboratory worklist and samples",
  ],
  [
    [
      "Laboratoriyada sizga biriktirilgan yoki hali biriktirilmagan tahlil buyurtmalarini ko‘ring.",
      "В лаборатории доступны назначенные вам и пока не назначенные заказы.",
      "Laboratory shows orders assigned to you and unassigned lab orders.",
    ],
    [
      "Buyurtmani ochib bemor kartasi va xizmatni tekshiring; namuna olinganda Namuna olindi holatini belgilang.",
      "Откройте заказ, проверьте пациента и услугу, затем отметьте взятие образца.",
      "Verify the patient and service, then mark Sample collected when collected.",
    ],
    [
      "Natijani Saqlash orqali ko‘rsatkichlar va xulosani kiriting. Qurilma integratsiyasi yo‘q, natija qo‘lda yoziladi.",
      "Введите показатели и заключение через сохранение результата. Интеграция анализатора не подключена.",
      "Use Save result to enter measurements and conclusion. Analyzer integration is not connected.",
    ],
  ],
);
add(
  "lab-result",
  ["admin", "laboratory"],
  "laboratory",
  "natija xulosa tahrir chop result conclusion print edit результат заключение исправить",
  [
    "Laboratoriya natijasini saqlash va tuzatish",
    "Сохранение и исправление анализа",
    "Save or correct a lab result",
  ],
  [
    [
      "Buyurtmada Natijani saqlashni oching. Ko‘rsatkich nomi, qiymat, birlik, referens va xulosani tekshiring.",
      "Откройте сохранение результата и проверьте показатель, значение, единицу, референс и заключение.",
      "Open Save result and verify indicator, value, unit, reference and conclusion.",
    ],
    [
      "Natijani tuzatishda sabab yozing; avvalgi nusxa tarixda qoladi.",
      "При исправлении укажите причину; предыдущая версия сохраняется.",
      "Provide a reason when correcting a result; the previous version remains.",
    ],
    [
      "Natijani A4/PDF yoki printer orqali chiqaring. Boshqa mutaxassisga biriktirilgan buyurtmaga kirish cheklangan.",
      "Распечатайте A4/PDF. Доступ к заказам другого назначенного специалиста ограничен.",
      "Print or save A4/PDF. Orders assigned to another specialist are restricted.",
    ],
  ],
);
add(
  "diagnostic-result",
  ["admin", "diagnostics"],
  "diagnostics",
  "uzi diagnostika tekshiruv natija xulosa chop diagnostic ultrasound result conclusion узи диагностика заключение",
  [
    "UZI va diagnostika ish ro‘yxati",
    "Работа с диагностикой",
    "Diagnostics worklist",
  ],
  [
    [
      "UZI va diagnostikada o‘zingizga biriktirilgan yoki biriktirilmagan buyurtmani oching.",
      "Откройте свой либо неназначенный заказ в диагностике.",
      "Open your assigned or an unassigned diagnostic order.",
    ],
    [
      "Bemor va tekshiruvni tekshirib, natija ko‘rsatkichlari va xulosani kiriting, so‘ng saqlang.",
      "Проверьте пациента и исследование, внесите результат и заключение, затем сохраните.",
      "Verify patient and exam, enter findings and conclusion, then save.",
    ],
    [
      "Tuzatishda sabab va eski nusxa qoladi. A4/PDF chiqarish bor; UZI suratini biriktirish va PACS ulanmagan.",
      "Исправление сохраняет причину и старую версию. Доступен A4/PDF; прикрепление снимков и PACS не подключены.",
      "Corrections retain a reason and prior version. A4/PDF is supported; image attachments and PACS are not connected.",
    ],
  ],
);
add(
  "wards",
  [...front, "nurse"],
  "wards",
  "palata yotoq bron yotqiz kochir ko‘chir chiqar statsionar bed ward admit discharge reserve палата койка стационар выпис",
  [
    "Palata: bron, yotqizish va chiqarish",
    "Палаты и госпитализация",
    "Wards and admissions",
  ],
  [
    [
      "Palata va yotoqlar → Bron yoki Yotqizish. Bemor, bo‘sh yotoq, sana va parhezni tanlang; ustma-ust bron bloklanadi.",
      "Палаты → бронь или госпитализация. Выберите пациента, свободную койку, дату и диету; пересечения блокируются.",
      "Wards → Reserve or Admit. Choose patient, available bed, date and diet; overlapping reservations are blocked.",
    ],
    [
      "Palata almashtirilsa Ko‘chirishni ishlating. Kunlik narx yotqizish paytida saqlanadi; dastlabki hisob kartada ko‘rinadi.",
      "При смене палаты используйте перевод. Суточная ставка фиксируется при поступлении; предварительный счёт доступен в карте.",
      "Use Transfer when changing beds. Admission preserves the daily rate; a running estimate is shown.",
    ],
    [
      "Chiqarishda kamida bir kun hisoblanadi; qarz bo‘lsa oddiy xodim chiqara olmaydi. Rahbar/manager qarzga chiqarishni alohida belgilaydi.",
      "При выписке начисляется минимум один день; обычный сотрудник не выписывает при долге. Владелец/менеджер отдельно разрешает выписку с долгом.",
      "Discharge bills at least one day. Staff cannot discharge with debt; owner/manager must explicitly allow it.",
    ],
  ],
);
add(
  "stock",
  ["admin", "manager", "nurse", "kitchen"],
  "stock",
  "ombor mahsulot dori material kirim sarf qoldiq stock inventory receive issue warehouse склад остаток приход расход",
  [
    "Ombor kirimi va sarfi",
    "Приход и расход склада",
    "Inventory receipt and issue",
  ],
  [
    [
      "Omborda qoldiq va minimal miqdorni tekshiring. Oshxona faqat oziq-ovqatni ko‘radi; hamshira ruxsat etilgan material sarfini yozadi.",
      "Проверьте остатки и минимумы. Кухня видит только продукты; медсестра записывает разрешённый расход материалов.",
      "Check stock and minimums. Kitchen sees food only; nurses record permitted material issues.",
    ],
    [
      "Kirim huquqi bo‘lgan xodim mahsulot, miqdor va narxni kiritadi. Sarfda mahsulot va haqiqiy miqdorni tanlang; yetishmasa operatsiya rad etiladi.",
      "Сотрудник с правом прихода вводит товар, количество и цену. Расход ограничен имеющимся остатком.",
      "Authorized receiving staff enter item, quantity and cost. Issues cannot exceed stock.",
    ],
    [
      "Bemor uchun material sarflansa tegishli kartani tanlang. Dorilar partiyasi va yaroqlilik muddati hozir yuritilmaydi.",
      "При расходе на пациента выберите его карту. Учёт партий и сроков годности пока не подключён.",
      "Select the patient when issuing patient materials. Batch and expiry tracking are not connected.",
    ],
  ],
);
add(
  "kitchen",
  ["admin", "manager", "kitchen"],
  "kitchen",
  "oshxona ovqat retsept porsiya ingredient tannarx ishlab taom kitchen meal recipe portion food кухня питание порция себестоимость",
  [
    "Oshxona: parhez, taom va tannarx",
    "Питание, блюда и себестоимость",
    "Kitchen meals and costs",
  ],
  [
    [
      "Oshxonada faol statsionar bemorlar bo‘yicha shaxssiz parhez sonlarini ko‘ring; bemorlarning tibbiy kartalari ochilmaydi.",
      "На кухне доступны обезличенные количества диет стационара; медицинские карты не показываются.",
      "Kitchen shows anonymous inpatient diet counts; clinical records are unavailable.",
    ],
    [
      "Retseptga bir porsiya ingredient miqdorini belgilang. Tayyorlashda retsept va porsiya sonini tanlang.",
      "Задайте ингредиенты на порцию. Для приготовления выберите рецепт и число порций.",
      "Define ingredients per portion, then choose recipe and portion count for production.",
    ],
    [
      "Yetarli mahsulot bo‘lsa sarf va umumiy/bir porsiya tannarxi hisoblanadi. Yetishmasa hech bir ingredient sarflanmaydi; kirim xarajatini yana yozmang.",
      "При достатке продуктов списываются ингредиенты и считается себестоимость. При нехватке ничего не списывается; не дублируйте закупочный расход.",
      "Sufficient stock posts ingredient issues and meal costs. A shortage rolls back all ingredients; avoid duplicate purchase expenses.",
    ],
  ],
);
add(
  "owner-tariffs",
  ["admin"],
  "tariffs",
  "tarif narx xizmat belgilash ozgart price tariff service pricing цена тариф назначить",
  [
    "Shifokor tariflarini belgilash",
    "Настройка тарифов врачей",
    "Manage doctor tariffs",
  ],
  [
    [
      "Shifokor tariflari → shifokorni tanlang. Xizmatlarni yoqing va shu shifokor narxini kiriting.",
      "В тарифах выберите врача, включите услуги и задайте индивидуальные цены.",
      "Select a doctor in Doctor tariffs, enable services and set individual prices.",
    ],
    [
      "Tariflarni saqlang. Yangi qabul va tashriflarda yangi narx ishlaydi.",
      "Сохраните тарифы. Новые записи используют новые цены.",
      "Save tariffs. New appointments and visits use the updated prices.",
    ],
    [
      "Oldin hisoblangan qabul va saqlangan tashrif narxi o‘zgarmaydi. Klinikadagi haqiqiy narxnomani tasdiqlab kiriting.",
      "Уже начисленные записи и сохранённые визиты не меняются. Используйте подтверждённый прайс клиники.",
      "Existing charges and saved visit prices remain unchanged. Use the clinic-approved price list.",
    ],
  ],
);
add(
  "owner-staff",
  ["admin"],
  "settings",
  "xodim login huquq rol parol tiklash staff user role access password reset сотрудник доступ роль пароль",
  [
    "Xodimlar va shaxsiy hisoblar",
    "Сотрудники и доступ",
    "Staff accounts and access",
  ],
  [
    [
      "Sozlamalar → Xodimlar orqali har bir xodimga alohida login va vazifasiga mos rol bering.",
      "В настройках сотрудников создавайте каждому личный логин и подходящую роль.",
      "In Settings → Staff, create an individual account with the appropriate role.",
    ],
    [
      "Shifokorga bo‘lim, ish kunlari va vaqtni belgilang. Ketgan xodim hisobini faolsizlantiring; tarixini o‘chirmang.",
      "Задайте врачу отделение, рабочие дни и часы. Отключайте ушедших сотрудников, сохраняя историю.",
      "Set doctor department and schedule. Disable departed staff while preserving their history.",
    ],
    [
      "Parol tiklansa vaqtinchalik parolni xodimga shaxsan bering; birinchi kirishda almashtiradi. API yoki bot tokenini xodim profiliga yozmang.",
      "Передавайте временный пароль лично; сотрудник заменит его при входе. Не записывайте API-ключи и токены в профиль.",
      "Deliver temporary passwords privately for first-login replacement. Do not place API or bot keys in staff profiles.",
    ],
  ],
);
add(
  "owner-approvals",
  ["admin"],
  "billing",
  "tasdiq qaytarim xarajat rahbar approve approval refund expense одобрить возврат расход",
  [
    "Qaytarim va xarajatlarni tasdiqlash",
    "Одобрение возвратов и расходов",
    "Approve refunds and expenses",
  ],
  [
    [
      "Kassa yoki Harakatlar tarixida kutayotgan tasdiqlash so‘rovini oching; summa, sabab va so‘rovchini tekshiring.",
      "Откройте ожидающий запрос в кассе или журнале; проверьте сумму, причину и автора.",
      "Open pending approvals in Billing or Audit and verify amount, reason and requester.",
    ],
    [
      "Tasdiqlang yoki sabab bilan rad eting. Tasdiqdan keyin so‘rovchi xodim operatsiyani bir marta bajaradi.",
      "Одобрите или отклоните с причиной. После одобрения заявитель выполняет операцию один раз.",
      "Approve or reject with a reason. The requesting employee executes an approved operation once.",
    ],
    [
      "Pul yozuvlari tarixdan o‘chirilmaydi. Xizmat haqini bekor qilish va qaytarim alohida amallar; kvitansiya nusxasi saqlanadi.",
      "Финансовые записи не удаляются. Отмена начисления и возврат — разные операции; копия квитанции сохраняется.",
      "Financial history is not deleted. Voiding charges and refunding money are separate; receipt snapshots remain.",
    ],
  ],
);
add(
  "owner-backup",
  ["admin"],
  "settings",
  "zaxira tiklash backup restore база резерв восстановить",
  [
    "Zaxira nusxasi va tiklash",
    "Резервная копия и восстановление",
    "Backup and restore",
  ],
  [
    [
      "Sozlamalar → Zaxira olish tugmasi yaxlit SQLite nusxa yaratadi. Nusxani yuklab, boshqa xavfsiz joyga saqlang.",
      "Создайте целостную резервную копию SQLite в настройках и сохраните её в другом защищённом месте.",
      "Create a consistent SQLite backup in Settings and store it separately in a secure location.",
    ],
    [
      "Ishlab turgan bazaning faqat bitta asosiy faylini oddiy ko‘chirish zaxira o‘rnini bosmaydi. Nusxa ham maxfiy bemor ma’lumotini saqlaydi.",
      "Обычное копирование одного файла работающей базы не заменяет резервирование. Копия содержит конфиденциальные данные пациентов.",
      "Copying only the main live database file is not a backup. Backups contain confidential patient data.",
    ],
    [
      "Tiklashni mas’ul texnik serverni to‘xtatib, mavjud bazani saqlab va nusxani tekshirib bajaradi. Hozir bir tugmali avtomatik tiklash yo‘q.",
      "Восстановление выполняет техник после остановки сервера, сохранения текущей базы и проверки копии. Автовосстановления одной кнопкой нет.",
      "A technician stops the server, preserves the current database and verifies the backup before restoring. One-click restore is not available.",
    ],
  ],
);
add(
  "owner-audit",
  ["admin", "manager"],
  "audit",
  "tarix jurnal kim ozgart o‘zgart audit history changes журнал история изменения",
  [
    "Harakatlar tarixi va nazorat",
    "Журнал действий",
    "Audit and change history",
  ],
  [
    [
      "Harakatlar tarixida amal, xodim, vaqt va tegishli yozuvni tekshiring.",
      "В журнале проверяйте действие, сотрудника, время и связанную запись.",
      "Review action, employee, time and record in Audit.",
    ],
    [
      "Tafsilotlarda oldingi/yangi qiymatlar yoki sabab ko‘rsatiladi. Ko‘proq tarix uchun Eski yozuvlarni yuklashni bosing.",
      "Детали показывают старые/новые значения либо причину. Подгрузите старые записи при необходимости.",
      "Details show before/after values or reasons. Load older entries if needed.",
    ],
    [
      "Administrator audit eksporti va xabarnomalarni tekshiradi. Kassa, bank va terminalni ham alohida solishtirib boring.",
      "Администратор проверяет экспорт и уведомления. Также сверяйте кассу, банк и терминал.",
      "The owner can export audit and inspect notifications. Reconcile cash, bank and terminal independently.",
    ],
  ],
);
add(
  "owner-integrations",
  ["admin"],
  "integrations",
  "gemini deepseek api token suniy ai ulash integratsiya telegram integration ключ токен подключить",
  [
    "AI va Telegram ulanishlari",
    "Подключение AI и Telegram",
    "AI and Telegram setup",
  ],
  [
    [
      "API va bot kalitlari serverdagi .env fayliga qo‘yiladi. Kalitni chatga yoki brauzerga kiritmang.",
      "Ключи API и бота находятся в серверном .env. Не вводите их в чат или браузер.",
      "Place API and bot keys in the server .env file, not in chat or the browser.",
    ],
    [
      "AI avval Gemini, keyin ruxsat berilgan DeepSeek zaxirasini sinaydi. Kvota yoki tarmoq xatosida mahalliy qo‘llanma ishlashda davom etadi.",
      "AI использует Gemini, затем разрешённый резерв DeepSeek. При ошибке сети или квоты остаётся локальное руководство.",
      "AI tries Gemini, then an explicitly enabled DeepSeek fallback. The local guide remains available after network or quota failure.",
    ],
    [
      "Gemini bepul tarifi cheklangan; DeepSeek API pulli bo‘lishi mumkin. Pulli zaxira alohida yoqiladi. Telegram kirishi uchun haqiqiy bot va HTTPS sayt kerak.",
      "Бесплатный тариф Gemini ограничен; API DeepSeek может списывать средства. Платный резерв включается отдельно. Для входа через Telegram нужны бот и HTTPS.",
      "Gemini free tier has limits; DeepSeek API may incur charges. Paid fallback is enabled separately. Telegram login requires a real bot and HTTPS site.",
    ],
  ],
);
add("counter-workflow", ["admin","manager","cashier"], "patients",
  "registrator kassir birlashtir bemor yozish tolangan summa to‘langan to‘lov chek doctor reception cashier registration full payment квитанция регистратор кассир",
  ["Kassir / registrator: bemordan chekkacha","Кассир / регистратор: от записи до квитанции","Cashier / reception: registration to receipt"], [
    ["Kassa va to‘lovlarda smenani oching. Bemorlar → Bemor va tashrif yozish. Yangi yoki mavjud bemorni tanlang.","Откройте смену в кассе. Пациенты → быстрый визит. Выберите нового или существующего пациента.","Open a cash shift. Patients → Quick entry. Choose a new or existing patient."],
    ["Shifokor, vaqt, xizmat va miqdorlarni belgilang. Kassir uchun to‘liq to‘lov summasi avtomatik chiqadi; avans chegiriladi.","Выберите врача, время, услуги и количество. Полная сумма рассчитывается автоматически с учётом аванса.","Select doctor, time, services and quantities. The full payment is calculated automatically with existing credit applied."],
    ["Naqd, karta yoki o‘tkazmani tanlang. Pulni tekshirib Saqlash va chekni ochishni bosing. Bemor shifokorning kutayotgan navbatiga tushadi.","Выберите наличные, карту или перевод. Проверьте оплату и сохраните. Пациент попадёт в очередь врача.","Choose cash, card or transfer. Verify payment, save and open the receipt. The patient enters the doctor's waiting queue."],
    ["Chekda DiHome, telefon, chek raqami, bemor, shifokor, qabul va to‘lov vaqti, xizmatlar, miqdor va narxlar chiqadi. 58 mm, 80 mm yoki A4 / PDF ni tanlang.","В квитанции указаны DiHome, телефон, номер, пациент, врач, время приёма и оплаты, услуги, количество и цены. Выберите 58 мм, 80 мм или A4 / PDF.","The receipt shows DiHome, phone, receipt number, patient, doctor, appointment and payment times, services, quantities and prices. Choose 58 mm, 80 mm or A4 / PDF."],
    ["Login va parollar o‘zgarmaydi. Kassir pul yozuvini o‘zgartira olmaydi. Xatoda rahbarga sababli qaytarish yoki bekor qilish so‘rovi yuboring. Eski hisoblar o‘chirilmaydi.","Логины и пароли сохраняются. Кассир не изменяет платежи. При ошибке запросите возврат или отмену с причиной у владельца. Старые записи сохраняются.","Logins and passwords stay the same. Cashiers cannot edit posted payments. Request an owner-approved refund or void with a reason. Historical records are retained."]
  ]);
add("owner-service-setup", ["admin"], "settings",
 "yangi yonalish yo‘nalish endokrinolog travmatolog proktolog urolog nevrolog ginekolog pediatr narx kutilmoqda xizmat faollashtirish pending price activate service specialty цена услуга направление",
 ["Yangi yo‘nalish va xizmatni ishga tayyorlash","Подготовка нового направления и услуги","Prepare a new specialty and service"], [
 ["Sozlamalar → Narx kutilayotgan xizmatlar. Xizmat yonidagi Xizmat narxini tasdiqlashni bosing, haqiqiy narxni kiriting va saqlang.","Настройки → услуги без подтверждённой цены. Подтвердите и сохраните фактическую цену услуги.","Settings → Services awaiting confirmed prices. Confirm and save the actual service price."],
 ["Narxi tasdiqlanmaguncha xizmat kassada tanlanmaydi. Bo‘sh yoki 0 narx bilan bu tayyorlov xizmatini faollashtirib bo‘lmaydi.","До подтверждения услуга недоступна в кассе. Пустая или нулевая цена не активирует подготовленную услугу.","Draft services are unavailable at the cashier. A blank or zero price cannot activate a draft service."],
 ["Haqiqiy shifokor uchun shaxsiy hisob oching va tegishli bo‘limga biriktiring. Shifokor tariflarida xizmatni tekshiring. Bo‘limlar sahifasi biriktirilmagan shifokor va kutilayotgan narxni ko‘rsatadi.","Создайте личную учётную запись реального врача, назначьте отделение и проверьте тарифы. В отделениях видны неназначенные врачи и ожидаемые цены.","Create a personal account for the actual doctor, assign the department and check doctor tariffs. Departments show missing doctors and pending prices."]
 ]);
export const helpArticles = articles;
export function localizeArticle(a, lang) {
  return {
    id: a.id,
    title: helpText(a.title, lang),
    steps: a.steps.map((s) => helpText(s, lang)),
    route: a.route,
  };
}
