import {helpTranslations} from './help-i18n.mjs';
import {crmTranslations} from './crm-i18n.mjs';
import { clinicalTranslations } from './clinical-i18n.mjs';
export const languages = [
  ['uz-Latn', 'O‘zbek · Lotin'], ['uz-Cyrl', 'Ўзбек · Кирилл'], ['uz-New', 'Ōzbek · Yangi alifbo'], ['ru', 'Русский'], ['en', 'English']
];
const dictionary = {
  'nav.dashboard': ['Bosh sahifa','Обзор','Overview'],
  'nav.patients': ['Bemorlar','Пациенты','Patients'],
  'nav.reception': ['Qabul va navbat','Приём и очередь','Reception & queue'],
  'nav.doctor': ['Shifokor kabineti','Кабинет врача','Doctor workspace'],
  'nav.wards': ['Palata va yotoqlar','Палаты и койки','Wards & beds'],
  'nav.billing': ['Kassa va to‘lovlar','Касса и платежи','Billing & payments'],
  'nav.kitchen': ['Oshxona','Пищеблок','Kitchen'],
  'nav.stock': ['Ombor','Склад','Inventory'],
  'nav.expenses': ['Xarajatlar','Расходы','Expenses'],
  'nav.reports': ['Hisobotlar','Отчёты','Reports'],
  'nav.settings': ['Sozlamalar','Настройки','Settings'],
  'nav.audit': ['Harakatlar tarixi','Журнал действий','Activity log'],
  main: ['KLINIKA','КЛИНИКА','CLINIC'], management: ['BOSHQARUV','УПРАВЛЕНИЕ','MANAGEMENT'],
  workspace: ['Klinika boshqaruvi','Управление клиникой','Clinic management'],
  doctor_directory: ['Shifokor (faqat ro‘yxat)','Врач (только справочник)','Doctor (directory only)'],
  counter_staff_hint: ['Kassir uchun parol majburiy; shifokor ro‘yxati uchun login paroli kerak emas.','Кассиру нужен пароль; врачу в справочнике пароль не нужен.','Cashiers need a password; doctors are directory records without login.'],
  counter_complete: ['Qabulni yakunlash','Завершить приём','Complete appointment'],
  counter_readonly_hint: ['Saqlangan operatsiyalarni faqat klinika egasi tuzatadi yoki bekor qiladi.','Только владелец исправляет или отменяет сохранённые операции.','Only the owner can correct or cancel saved records.'],
  live_mode: ['Ishchi tizim','Рабочая система','Live system'],
  live_note: ['Klinika ma’lumotlari maxfiy.','Данные клиники конфиденциальны.','Clinic data is confidential.'],
  demo: ['Mahalliy demo','Локальная демоверсия','Local demo'],
  demo_note: ['Namunaviy ma’lumotlar. Haqiqiy bemor ma’lumoti kiritilmagan.','Демонстрационные данные. Реальные данные пациентов не используются.','Sample data. No real patient records.'],
  greeting: ['Xush kelibsiz, {name}','Добро пожаловать, {name}','Welcome, {name}'],
  welcome_title: ['Klinikangiz bir qarashda','Ваша клиника с первого взгляда','Your clinic, at a glance'],
  welcome_desc: ['Qabuldan davolashgacha — barcha jarayonlar bir joyda.','От записи до лечения — все процессы в одном месте.','From the first appointment to recovery, all in one place.'],
  today: ['Bugun','Сегодня','Today'], patients_today: ['Bugungi qabullar','Приёмы сегодня','Appointments today'],
  total_patients: ['Jami bemorlar','Всего пациентов','Total patients'],
  occupied_beds: ['Band yotoqlar','Занятые койки','Occupied beds'],
  available_beds: ['Bo‘sh yotoqlar','Свободные койки','Available beds'],
  today_received: ['Bugungi tushum','Поступления сегодня','Received today'],
  today_expenses: ['Bugungi xarajat','Расходы сегодня','Expenses today'],
  daily_schedule: ['Bugungi qabul jadvali','Расписание на сегодня','Today’s schedule'],
  view_all: ['Barchasini ko‘rish','Посмотреть все','View all'],
  add_patient: ['Bemor qo‘shish','Добавить пациента','Add patient'],
  new_appointment: ['Qabulga yozish','Записать на приём','Book appointment'],
  search: ['Bemor ismi, telefon yoki karta raqami…','Имя, телефон или номер карты…','Patient name, phone or chart number…'],
  search_local: ['Qidirish…','Поиск…','Search…'],
  notifications: ['Eslatmalar','Напоминания','Reminders'],
  low_stock: ['Kam qolgan mahsulotlar','Низкие остатки','Low stock'],
  stock_alert: ['{count} ta mahsulotni to‘ldirish kerak','Требуется пополнить {count} позиций','{count} items need restocking'],
  ward_overview: ['Yotoqlar holati','Состояние коек','Bed occupancy'],
  financial_overview: ['Bugungi pul harakati','Движение денег за сегодня','Today’s cash movement'],
  quick_actions: ['Tezkor amallar','Быстрые действия','Quick actions'],
  patient: ['Bemor','Пациент','Patient'], doctor: ['Shifokor','Врач','Doctor'],
  time: ['Vaqt','Время','Time'], service: ['Xizmat','Услуга','Service'], status: ['Holat','Статус','Status'],
  action: ['Amal','Действие','Action'], actions: ['Amallar','Действия','Actions'],
  name: ['Ism va familiya','Имя и фамилия','Full name'], phone: ['Telefon','Телефон','Phone'],
  birth_date: ['Tug‘ilgan sana','Дата рождения','Date of birth'], sex: ['Jinsi','Пол','Sex'],
  male: ['Erkak','Мужской','Male'], female: ['Ayol','Женский','Female'], other: ['Boshqa','Другое','Other'],
  address: ['Manzil','Адрес','Address'], allergy: ['Allergiya haqida','Аллергии','Allergies'],
  chart_number: ['Karta raqami','Номер карты','Chart number'], created: ['Ro‘yxatga olingan','Зарегистрирован','Registered'],
  save: ['Saqlash','Сохранить','Save'], cancel: ['Bekor qilish','Отмена','Cancel'], close: ['Yopish','Закрыть','Close'],
  open: ['Ochish','Открыть','Open'], details: ['Batafsil','Подробнее','Details'],
  saved: ['Muvaffaqiyatli saqlandi','Успешно сохранено','Saved successfully'],
  loading: ['Yuklanmoqda…','Загрузка…','Loading…'], empty: ['Hozircha ma’lumot yo‘q','Данных пока нет','No records yet'],
  empty_desc: ['Yangi yozuv qo‘shganingizda shu yerda ko‘rinadi.','Новые записи появятся здесь.','New records will appear here.'],
  date: ['Sana','Дата','Date'], duration: ['Davomiyligi, daqiqa','Длительность, минут','Duration, minutes'],
  all: ['Barchasi','Все','All'], waiting: ['Kutmoqda','Ожидает','Waiting'],
  in_progress: ['Qabulda','На приёме','In consultation'], completed: ['Yakunlangan','Завершён','Completed'],
  cancelled: ['Bekor qilingan','Отменён','Cancelled'], start_visit: ['Qabulni boshlash','Начать приём','Start visit'],
  examination: ['Ko‘rik yozuvi','Запись осмотра','Consultation note'],
  complaint: ['Shikoyatlar va anamnez','Жалобы и анамнез','Complaints & history'],
  diagnosis: ['Tashxis','Диагноз','Diagnosis'], treatment: ['Davolash rejasi va tavsiyalar','План лечения и рекомендации','Treatment plan & recommendations'],
  diet: ['Ovqatlanish parhezi','Диета','Diet'],
  standard: ['Umumiy parhez','Общая диета','Standard diet'], diabetic: ['Diabetik parhez','Диабетическая диета','Diabetic diet'],
  low_salt: ['Kam tuzli parhez','Диета с ограничением соли','Low-salt diet'], soft: ['Yumshoq ovqat','Мягкая пища','Soft food'],
  notes: ['Tibbiy yozuvlar','Медицинские записи','Clinical notes'], visits: ['Qabullar tarixi','История приёмов','Visit history'],
  patient_card: ['Bemor kartasi','Карта пациента','Patient record'], print: ['Chop etish','Печать','Print'],
  no_allergy: ['Ko‘rsatilmagan','Не указано','Not specified'],
  ward: ['Palata bo‘limi','Отделение','Ward'], bed: ['Yotoq','Койка','Bed'],
  bed_name: ['Yotoq raqami','Номер койки','Bed number'], daily_rate: ['Kunlik narx, so‘m','Стоимость в день, сум','Daily rate, UZS'],
  per_day: ['kuniga','в день','per day'], occupied: ['Band','Занята','Occupied'], available: ['Bo‘sh','Свободна','Available'],
  reserved: ['Bron qilingan','Забронирована','Reserved'],
  new_reservation: ['Yotoq bron qilish','Забронировать койку','Reserve bed'],
  admit: ['Yotqizish','Госпитализировать','Admit patient'],
  transfer: ['Palatani almashtirish','Перевести','Transfer bed'], discharge: ['Chiqarish','Выписать','Discharge'],
  start_date: ['Kirish sanasi','Дата поступления','Admission date'], end_date: ['Chiqish sanasi','Дата выписки','Discharge date'],
  reservation_start: ['Bron boshlanishi','Начало брони','Reservation start'], reservation_end: ['Bron tugashi','Окончание брони','Reservation end'],
  reservations: ['Kelgusi bronlar','Предстоящие брони','Upcoming reservations'],
  active_stays: ['Yotgan bemorlar','Пациенты стационара','Inpatients'],
  add_bed: ['Yotoq qo‘shish','Добавить койку','Add bed'], new_bed: ['Yangi yotoq','Новая койка','New bed'],
  minimum_day: ['Kunlar kirish sanasidan hisoblanadi. Bir kunda chiqish — kamida 1 kun.','Расчёт по календарным дням. Выписка в день поступления — минимум 1 день.','Calendar-day billing. Same-day discharge has a one-day minimum.'],
  ward_estimate: ['Palata uchun joriy hisob','Предварительный счёт за койку','Current ward estimate'],
  pending_ward: ['Palata haqi chiqishda hisobga yoziladi','Стоимость койки начисляется при выписке','Ward charges are posted at discharge'],
  allow_debt: ['Qarzdorlik bilan chiqarishga ruxsat','Разрешить выписку с долгом','Allow discharge with outstanding debt'],
  discharge_preview: ['Chiqarishdan oldin bemorning to‘lovini tekshiring.','Проверьте оплату пациента перед выпиской.','Review the patient balance before discharge.'],
  amount: ['Summa, so‘m','Сумма, сум','Amount, UZS'], total: ['Jami','Итого','Total'],
  billed: ['Hisoblangan xizmatlar','Начислено за услуги','Billed services'], received: ['Qabul qilingan to‘lov','Принято платежей','Payments received'],
  refunded: ['Qaytarilgan pul','Возвращено','Refunded'], debt: ['To‘lov kutilmoqda','Ожидает оплаты','Payment pending'],
  credit: ['Qolgan avans','Остаток аванса','Unused credit'], balance: ['Hisob holati','Баланс','Balance'],
  payment: ['To‘lov','Оплата','Payment'], deposit: ['Avans / depozit','Аванс / депозит','Advance / deposit'], refund: ['Qaytarim','Возврат','Refund'],
  take_payment: ['To‘lov qabul qilish','Принять оплату','Receive payment'], add_charge: ['Xizmat qo‘shish','Начислить услугу','Add charge'],
  method: ['To‘lov usuli','Способ оплаты','Payment method'], cash: ['Naqd','Наличные','Cash'], card: ['Karta','Карта','Card'],
  transfer_method: ['Bank o‘tkazmasi','Банковский перевод','Bank transfer'], kind: ['Operatsiya turi','Тип операции','Transaction type'],
  transactions: ['To‘lovlar tarixi','История платежей','Payment history'], charges: ['Xizmatlar hisobi','Начисления','Charges'],
  title: ['Nomi / izoh','Название / описание','Title / description'],
  cash_flow: ['Sof pul oqimi','Чистый денежный поток','Net cash flow'],
  cash_flow_note: ['Pul oqimi = to‘lovlar − qaytarimlar − xarajatlar. Bu buxgalteriya foydasi emas.','Денежный поток = платежи − возвраты − расходы. Это не бухгалтерская прибыль.','Cash flow = payments − refunds − expenses. This is not accounting profit.'],
  kitchen_desc: ['Parhezlar, retseptlar va mahsulot sarfi bir joyda.','Диеты, рецепты и расход продуктов в одном месте.','Diets, recipes and ingredient usage in one place.'],
  diet_plan: ['Bugungi parhezlar','Диеты на сегодня','Today’s diets'], portions: ['Porsiyalar soni','Количество порций','Number of portions'],
  portion: ['porsiya','порция','portion'], recipes: ['Retseptlar','Рецепты','Recipes'], new_recipe: ['Retsept qo‘shish','Добавить рецепт','Add recipe'],
  recipe_name: ['Taom nomi','Название блюда','Dish name'], ingredient: ['Mahsulot','Продукт','Ingredient'],
  ingredients: ['Bir porsiya uchun mahsulotlar','Продукты на одну порцию','Ingredients per portion'],
  quantity: ['Miqdor','Количество','Quantity'], cook: ['Tayyorlash va sarflash','Приготовить и списать','Produce & consume'],
  production_history: ['Tayyorlangan taomlar','Приготовленные блюда','Production history'],
  cost: ['Tannarx','Себестоимость','Cost'], unit_cost: ['Bir birlik narxi, so‘m','Цена за единицу, сум','Unit cost, UZS'],
  portion_cost: ['Bir porsiya tannarxi','Себестоимость порции','Cost per portion'],
  add_ingredient: ['Mahsulot qo‘shish','Добавить продукт','Add ingredient'], remove: ['Olib tashlash','Убрать','Remove'],
  stock_desc: ['Kirim, sarf va qoldiqlarni nazorat qiling.','Контролируйте поступления, расход и остатки.','Track receipts, consumption and stock levels.'],
  add_item: ['Mahsulot yaratish','Создать позицию','Create item'], receive_stock: ['Kirim qilish','Оприходовать','Receive stock'],
  issue_stock: ['Sarf qilish','Списать','Issue stock'], item_name: ['Mahsulot nomi','Наименование','Item name'],
  unit: ['O‘lchov birligi','Единица измерения','Unit'], kg: ['kg','кг','kg'], litre: ['litr','литр','litre'], piece: ['dona','шт.','piece'],
  food: ['Oziq-ovqat','Продукты питания','Food'], medicine: ['Dori vositalari','Медикаменты','Medicine'], supplies: ['Xo‘jalik va sarf materiallari','Расходные материалы','Supplies'],
  category: ['Toifa','Категория','Category'], stock_remaining: ['Qoldiq','Остаток','Remaining stock'], minimum: ['Minimal qoldiq','Минимальный остаток','Minimum stock'],
  supplier: ['Ta’minotchi','Поставщик','Supplier'], reason: ['Sarf sababi','Причина списания','Reason for issue'],
  optional_patient: ['Bemor, ixtiyoriy','Пациент, необязательно','Patient, optional'], sale_price: ['Bemorga birlik narxi, so‘m','Цена пациенту за единицу, сум','Patient price per unit, UZS'],
  stock_movements: ['Ombor harakatlari','Движение склада','Stock movements'],
  new_expense: ['Xarajat qo‘shish','Добавить расход','Add expense'], utilities: ['Kommunal to‘lovlar','Коммунальные услуги','Utilities'],
  salary: ['Ish haqi','Зарплата','Payroll'], rent: ['Ijara','Аренда','Rent'], maintenance: ['Ta’mirlash va xizmat','Обслуживание','Maintenance'],
  stock_purchase: ['Ombor xaridi','Закупка на склад','Stock purchases'], other_expense: ['Boshqa xarajatlar','Прочие расходы','Other expenses'],
  expense_note: ['Ombor kirimi xarajatga avtomatik qo‘shiladi. Oshxona sarfi ikkinchi marta xarajatga yozilmaydi.','Закупка на склад автоматически учитывается в расходах. Расход кухни повторно не начисляется.','Stock purchases are recorded as expenses. Kitchen consumption is not counted twice.'],
  from: ['Boshlanish sanasi','Дата начала','From date'], to: ['Tugash sanasi','Дата окончания','To date'], apply: ['Ko‘rsatish','Показать','Apply'],
  export: ['Jadvalni yuklash','Выгрузить таблицу','Export table'], export_csv: ['CSV yuklash','Скачать CSV','Download CSV'],
  patient_debt: ['To‘lov kutilayotgan summa','Ожидается оплата','Payments pending'],
  patient_credit: ['Bemorlarning jami avansi','Общие авансы пациентов','Total patient advances'],
  reports_desc: ['Tanlangan davrdagi tushum, qaytarim va xarajatlar.','Поступления, возвраты и расходы за выбранный период.','Payments, refunds and expenses for the selected period.'],
  clinic_name: ['Klinika nomi','Название клиники','Clinic name'], clinic_info: ['Klinika ma’lumotlari','Данные клиники','Clinic details'],
  staff: ['Xodimlar va huquqlar','Сотрудники и права','Staff & permissions'], add_staff: ['Xodim qo‘shish','Добавить сотрудника','Add staff member'],
  username: ['Kirish nomi','Логин','Username'], password: ['Parol','Пароль','Password'],
  role: ['Vazifasi','Роль','Role'], specialty: ['Mutaxassisligi','Специальность','Specialty'],
  admin: ['Administrator','Администратор','Administrator'], manager: ['Rahbar','Руководитель','Manager'],
  reception: ['Registrator','Регистратор','Receptionist'], nurse: ['Hamshira','Медсестра','Nurse'], cashier: ['Kassir / registrator','Кассир / регистратор','Cashier / reception'],
  kitchen: ['Oshxona xodimi','Сотрудник пищеблока','Kitchen staff'],
  price_list: ['Xizmatlar va narxlar','Услуги и цены','Services & prices'], add_service: ['Xizmat yaratish','Создать услугу','Create service'], edit: ['Tahrirlash','Изменить','Edit'],
  backups: ['Zaxira nusxalari','Резервные копии','Backups'], create_backup: ['Zaxira olish','Создать копию','Create backup'], download: ['Yuklab olish','Скачать','Download'],
  backup_note: ['Zaxirada bemorlar va hisoblar saqlanadi. Nusxani boshqa qurilmada ham saqlang.','Копия содержит карты пациентов и расчёты. Храните копию также на другом устройстве.','Backups contain patient and financial records. Keep a copy on another device.'],
  password_change: ['Parolni almashtirish','Изменить пароль','Change password'], current_password: ['Joriy parol','Текущий пароль','Current password'], new_password: ['Yangi parol','Новый пароль','New password'],
  logout: ['Chiqish','Выйти','Sign out'], sign_in: ['Tizimga kirish','Войти','Sign in'],
  login_title: ['Klinikangiz uchun yagona ish joyi','Единое рабочее пространство клиники','One workspace for your clinic'],
  login_desc: ['Bemorlar, shifokorlar, palatalar va hisoblar — bir tizimda.','Пациенты, врачи, палаты и расчёты — в одной системе.','Patients, doctors, wards and finances — connected.'],
  login_hint: ['Demo hisobni tanlang','Выберите демоаккаунт','Choose a demo account'],
  login_form_title: ['Xush kelibsiz','Добро пожаловать','Welcome back'],
  login_form_desc: ['Davom etish uchun hisobingizga kiring.','Войдите в аккаунт, чтобы продолжить.','Sign in to your account to continue.'],
  language: ['Til','Язык','Language'], employee: ['Xodim','Сотрудник','Staff member'],
  audit_desc: ['Kim, qachon va qanday amal bajargani qayd etiladi.','Кто, когда и какое действие выполнил.','Who did what, and when.'],
  entity: ['Yozuv raqami','Номер записи','Record ID'], updated: ['Yangilangan','Обновлено','Updated'],
  refresh: ['Yangilash','Обновить','Refresh'], days: ['kun','дней','days'],
  select: ['Tanlang','Выберите','Select'], back: ['Orqaga','Назад','Back'],
  connected: ['Serverga ulangan','Соединение установлено','Connected'],
  in_stock: ['Mavjud','В наличии','In stock'],
  prescribed_diet: ['Shifokor belgilagan parhez','Диета, назначенная врачом','Diet prescribed by doctor'],
  login_features: ['Qabul · Shifokor · Palata · To‘lov · Oshxona','Регистратура · Врач · Палата · Касса · Пищеблок','Reception · Doctor · Wards · Billing · Kitchen'],
  preview: ['Dastlabki hisob','Предварительный расчёт','Estimate'],
  records: ['ta yozuv','записей','records'],
  'err.network': ['Serverga ulanish imkoni bo‘lmadi. Qayta urinib ko‘ring.','Не удалось соединиться с сервером. Повторите попытку.','Could not connect to the server. Please retry.'],
  'err.server_error': ['Serverda xatolik yuz berdi.','Ошибка сервера.','A server error occurred.'],
  'err.invalid_credentials': ['Kirish nomi yoki parol noto‘g‘ri.','Неверный логин или пароль.','Incorrect username or password.'],
  'err.authentication_required': ['Hisobingizga qayta kiring.','Войдите в аккаунт повторно.','Please sign in again.'],
  'err.forbidden': ['Bu amal uchun huquqingiz yo‘q.','Недостаточно прав для этого действия.','You do not have permission for this action.'],
  'err.bed_busy': ['Yotoq tanlangan davrda band yoki bron qilingan.','Койка занята или забронирована на этот период.','The bed is occupied or reserved for those dates.'],
  'err.doctor_busy': ['Shifokorda shu vaqtda boshqa qabul bor.','На это время уже назначен приём.','The doctor already has an appointment at this time.'],
  'err.invalid_range': ['Sanalar oralig‘ini tekshiring.','Проверьте диапазон дат.','Please check the date range.'],
  'err.invalid_date': ['Sana noto‘g‘ri kiritilgan.','Некорректная дата.','Invalid date.'],
  'err.invalid_amount': ['Musbat butun summa kiriting.','Введите положительную целую сумму.','Enter a positive whole amount.'],
  'err.invalid_quantity': ['Miqdor musbat bo‘lishi va uchta kasrdan oshmasligi kerak.','Количество должно быть положительным, не более трёх знаков после запятой.','Enter a positive quantity with up to three decimal places.'],
  'err.payment_required': ['Palata va xizmatlar uchun to‘lov yetarli emas. Avval kassadan to‘lang.','Недостаточно оплаты за койку и услуги. Сначала внесите оплату.','Ward and service charges are not fully covered. Please make a payment first.'],
  'err.refund_exceeds_credit': ['Qaytarim qolgan avansdan oshib ketdi.','Возврат превышает остаток аванса.','The refund exceeds unused credit.'],
  'err.insufficient_stock': ['Omborda mahsulot yetarli emas.','Недостаточно товара на складе.','Insufficient stock.'],
  'err.record_exists': ['Bunday nom yoki yozuv allaqachon mavjud.','Такая запись уже существует.','A record with this name already exists.'],
  'err.username_exists': ['Bu kirish nomi band.','Этот логин занят.','This username is already taken.'],
  'err.password_length': ['Parol 8–128 belgidan iborat bo‘lsin.','Пароль должен содержать 8–128 символов.','Use a password with 8–128 characters.'],
  'err.patient_already_admitted': ['Bemor allaqachon statsionarda yotibdi.','Пациент уже госпитализирован.','The patient is already admitted.'],
  'err.future_admission': ['Kelgusi sana uchun avval yotoq bron qiling.','Для будущей даты сначала забронируйте койку.','Reserve a bed for future admission dates.'],
  'err.already_discharged': ['Bemor allaqachon chiqarilgan.','Пациент уже выписан.','The patient has already been discharged.'],
  'err.charged_visit_cancel': ['Qabulga xizmat hisoblangan. Avval administrator bilan hisobni tekshiring.','За приём начислена услуга. Обратитесь к администратору.','This appointment has a charge. Please contact the administrator.'],
  'err.too_many_attempts': ['Kirishga urinish ko‘paydi. 10 daqiqadan keyin takrorlang.','Слишком много попыток. Повторите через 10 минут.','Too many attempts. Please retry in 10 minutes.'],
  'err.ingredients_required': ['Retseptga kamida bitta mahsulot qo‘shing.','Добавьте хотя бы один продукт в рецепт.','Add at least one ingredient.'],
  'err.invalid_ingredients': ['Retsept mahsulotlari takrorlanmasin va oziq-ovqat bo‘lsin.','Используйте неповторяющиеся продукты питания.','Use distinct food ingredients.'],
  'err.request_conflict': ['Bu operatsiya boshqa qiymatlar bilan avval saqlangan.','Операция уже сохранена с другими значениями.','This request was already saved with different values.'],
  'err.default': ['Ma’lumotlarni tekshirib, qayta urinib ko‘ring.','Проверьте данные и повторите попытку.','Check the entered data and try again.']
};

Object.assign(dictionary, clinicalTranslations,crmTranslations,helpTranslations);
const keepCase = (source, replacement) => source[0] === source[0].toUpperCase() ? replacement.toUpperCase() : replacement;
export function newAlphabet(value) {
  return value.replace(/o[‘ʻ’ʼ']/gi, s => keepCase(s, 'ō')).replace(/g[‘ʻ’ʼ']/gi, s => keepCase(s, 'ğ')).replace(/sh/gi, s => keepCase(s, 'ş')).replace(/ch/gi, s => keepCase(s, 'ç'));
}
export function cyrillic(value) {
  const singles = { a:'а',b:'б',d:'д',e:'е',f:'ф',g:'г',h:'ҳ',i:'и',j:'ж',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',q:'қ',r:'р',s:'с',t:'т',u:'у',v:'в',x:'х',y:'й',z:'з',c:'с',w:'в' };
  let result = value;
  for (const [pattern, char] of [[/o[‘ʻ’ʼ']/gi,'ў'],[/g[‘ʻ’ʼ']/gi,'ғ'],[/sh/gi,'ш'],[/ch/gi,'ч'],[/yo/gi,'ё'],[/yu/gi,'ю'],[/ya/gi,'я'],[/ye/gi,'е']]) result = result.replace(pattern, s => keepCase(s, char));
  result = result.replace(/(^|[\s(—/])e/gi, s => s.slice(0, -1) + keepCase(s.at(-1), 'э'));
  return result.replace(/[a-z]/gi, s => keepCase(s, singles[s.toLowerCase()] || s)).replace(/[‘ʻ’ʼ']/g, 'ъ');
}
export const catalogues = { 'uz-Latn': {}, 'uz-Cyrl': {}, 'uz-New': {}, ru: {}, en: {} };
for (const [key, [uz, ru, en]] of Object.entries(dictionary)) {
  const transformTemplate = transform => uz.split(/(\{\w+\}|\b(?:CSV|PDF|UZS|SMS|API|LOR)\b)/).map(part => /^(?:\{\w+\}|CSV|PDF|UZS|SMS|API|LOR)$/.test(part) ? part : transform(part)).join('');
  catalogues['uz-Latn'][key] = uz; catalogues['uz-Cyrl'][key] = transformTemplate(cyrillic); catalogues['uz-New'][key] = transformTemplate(newAlphabet); catalogues.ru[key] = ru; catalogues.en[key] = en;
}
export function translate(key, locale = 'uz-Latn', replacements = {}) {
  const value = catalogues[locale]?.[key] || catalogues.en[key] || key;
  return value.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(replacements, name) ? String(replacements[name]) : match);
}
export function readLocale(storage = globalThis.localStorage) {
  try { const locale = storage.getItem('shifo.locale'); return Object.hasOwn(catalogues, locale) ? locale : 'uz-Latn'; } catch { return 'uz-Latn'; }
}
export function saveLocale(locale, storage = globalThis.localStorage) {
  const selected = Object.hasOwn(catalogues, locale) ? locale : 'uz-Latn';
  try { storage.setItem('shifo.locale', selected); } catch { /* Language selection still works without persistent storage. */ }
  return selected;
}
export function formatDate(value, locale = 'uz-Latn') {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? value + 'T00:00:00+05:00' : value);
  if (!Number.isFinite(+d)) return '—';
  if (!locale.startsWith('uz')) return new Intl.DateTimeFormat(locale, { timeZone:'Asia/Tashkent', day:'numeric', month:'short', year:'numeric' }).format(d);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Tashkent', day:'numeric', month:'numeric', year:'numeric' }).formatToParts(d).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  const months = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
  const result = `${Number(parts.day)}-${months[Number(parts.month)-1]}, ${parts.year}`;
  return locale === 'uz-Cyrl' ? cyrillic(result) : locale === 'uz-New' ? newAlphabet(result) : result;
}
