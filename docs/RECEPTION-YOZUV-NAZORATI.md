# Receptionda odam bor, CRM yozuvi topilmadi

## Nima ishlaydi

Agent DVR lokal Internal AI reception D15 tasvirida odamni aniqlaydi. AI person alertlari DiHome serverida har 5 soniyada o‘qiladi. Har hodisa uchun 10 daqiqa kutiladi (Kamera nazoratida 1–120 daqiqa qilib sozlanadi). Hodisadan 2 daqiqa oldin boshlab kutish muddati tugaguncha **yangi bemor yoki bekor qilinmagan qabul yaratilganmi** tekshiriladi. To‘lovning o‘zi ro‘yxatga olish hisoblanmaydi.

- Hali vaqt bor: “Yangi bemor yoki qabul yozuvi kutilmoqda.”
- Yozuv yo‘q: “Belgilangan vaqt ichida yangi bemor yoki qabul yozuvi topilmadi. Tekshirish kerak.” Xo‘jayin bosh sahifasida hodisaning Toshkent vaqti bilan ko‘rinadi, Kamera nazoratida to‘liq hisobot va CSV mavjud.
- Yaqin vaqtda yozuv bor: nomzod sifatida ko‘rsatiladi. Bu aynan shu odamning yozuvi ekanini avtomatik tasdiqlamaydi. Xo‘jayin tekshiradi va sabab yozib yopadi.

Bir nechta odamga bir yozuvni aniq taqsimlamaydi. Xodim, hamroh, navbatda turish, qayta kirish yoki bir vaqtda boshqa bemorning ro‘yxatga olinishi natijaga ta’sir qiladi. Bu bemor shaxsini aniqlash yoki o‘g‘rilik isboti emas; yozuvsiz vaqt oraliqlarini ko‘rib chiqishga yordam beradigan avtomatik signal. Kamera hodisalari soni odamlar soni emas.

## DiHome serverida yangilash

1. Eng yangi `DiHome-Clinic-Setup.exe`ni yuklang. Yuklangan fayl papkasida terminaldan `./DiHome-Clinic-Setup.exe /setup` bajaring. Eski EXE yoki eski Desktop sozlash yorlig‘idan foydalanmang.
2. Eski DiHome papkasi va **aynan amaldagi** SQLite bazani tanlang. Misol: `C:\Users\user\Desktop\dihome-clinic\data\clinic-counter-live.sqlite`. Agar oldin tozalangan nusxaga o‘tilgan bo‘lsa, `.env`dagi `CLINIC_DB_FILE` ko‘rsatgan hozirgi faylni tanlang; taxmin bilan eski bazaga qaytmang.
3. Klinikada tasdiqlangan CRM login **admin**, shu hisob paroli. URL `https://192.168.1.69` (hali shu IP bo‘lsa), original `C:\Caddy\Caddyfile`.
4. **Kamerani ham o‘rnatish / ulash** va **Mavjud Agent kamerasini ulash** belgilarini yoqing. **Mavjud Agent kamera ID: 1** (hozirgi oynada `1: DiHome Reception D15`). RTSP va registrator paroli bu rejimda talab qilinmaydi.
5. **Test bemorlarni tozalashni O‘CHIQ qoldiring.** Mavjud bemorlar, doktorlar, xizmatlar va narxlar saqlanadi. API orqali yaxlit baza zaxirasi olinadi, eski kod/data/.env nusxalanadi. Installer muvaffaqiyatli tugashini kuting.
6. Eski server `node src/server.mjs` kabi nisbiy yo‘l bilan ishga tushgan bo‘lsa, installer uni xavfsiz aniqlay olmagani uchun to‘xtaydi. Faqat DiHome ishlayotgan konsolda Ctrl+C bosing; **Caddy yoki Agent’ni yopmang**. Owner parolini qayta kiritib o‘rnatishni takrorlang.

Bu rejim yangi kamera yaratmaydi, registratorga kirmaydi, mavjud Agent RTSP/AI/yozuv/litsenziya sozlamalarini qayta yozmaydi. Faqat tanlangan Agent kamera ID’sini CRM bilan bog‘laydi va lokal polling’ni yoqadi. Agent lokal API login talab qilsa, sozlash rad etilishi mumkin: API hisobini alohida sozlash kerak, xavfsizlikni o‘chirmang.

## Agent’da odam hodisasini chiqarish

Hozir tasdiqlangan video manzili: `rtsp://192.168.1.155:554/Streaming/Channels/1502` (registrator orqali D15 substream). Bevosita `.101` kamerani qayta sozlash shart emas.

1. Reception kamerasi: **Распознавание объектов** → Вкл., AI-server **Внутренний**, model **Standard (Agent DVR)**. Litsenziya faollashgan va model yuklangan bo‘lsin.
2. **Найти**: faqat **человек** (`person`); **Режим: Интервал**, **Частота обработки: 1**, ishonch 60 boshlang‘ich qiymat. Bu qiymatlar joyida sinov bilan moslanadi.
3. Kamera sozlamalari → **Действия → Добавить**. Event: **AI: Object Found / ИИ: Объект найден** (tarjima versiyaga qarab farqlanadi). Tag: Agent aynan taklif qilgan **человек** (ruscha) yoki `person`. Takrorlash oralig‘ini 60 soniya kabi boshlang‘ich qiymatga sozlang. Bu turli odamlarni sanash emas, takroriy signalni kamaytirish uchundir.
4. Task: **Trigger Alert / Вызвать оповещение**. Bu lokal Agent alerti; email, push, bulut, tashqi AI yoki rasm yuklash tasklarini tanlamang. Saqlang. Global va kamera alertlari yoqilgan bo‘lsin. Oddiy harakat alertlari DiHome’da person sifatida hisoblanmaydi.
5. Reception mijozlari turadigan hududga zone/mask sozlang, kassir doimiy o‘tiradigan joy va boshqa yo‘laklarni alohida tekshiring. Butun tasvirdagi barcha odamlar bemor deb olinmaydi. Lokal AI sozlanadi, video tashqi AI’ga yuborilmaydi.

## Joyida qabul sinovi

1. Ixtiyoriy sinovchi reception hududiga kirsin. Agent alertlarida **person/человек** belgili yangi hodisa chiqsin. Oddiy jonli tasvir yoki ko‘k ramka yetarli emas.
2. DiHome **Kamera nazorati**da o‘sha vaqtdagi haqiqiy hodisa paydo bo‘lsin (polling 5 s, ekran 15 s gacha yangilanadi).
3. Tinch davrda kutish muddatini sinov uchun **1 daqiqa** qilib saqlang va yangi hodisa yarating. Shu oraliqda haqiqiy bemorlarni ataylab ro‘yxatsiz qoldirmang; sinovchi bilan kelishing. Yangi bemor/qabul bo‘lmasa, 1 daqiqa va server tekshirishiga 30 s qo‘shimcha vaqtdan so‘ng admin dashboardida signal chiqishi kerak.
4. Ikkinchi sinov hodisasidan keyin aynan sinovchi uchun yangi test bemor/qabul yozuvi yarating: “yaqin vaqtda yozuv bor” ko‘rinsin. Bu yozuvlarni alohida test deb belgilang; haqiqiy ma’lumotlarni tozalamang.
5. Sinovdan so‘ng kutishni 10 daqiqaga qaytaring, noto‘g‘ri hodisalarni “Sabab bilan izohlash” orqali yoping. Qo‘lda tasdiqlash tarixi saqlanadi.

Agent faqat oxirgi alertlarni saqlaydi (odatda 100 ta). Server uzilishi davrida bu oynadan chiqib ketgan hodisalar import qilinmasligi mumkin. Windows/Agent soati to‘g‘ri bo‘lsin; hisobot Agent hodisasining UTC vaqtiga asoslanadi, tasvirdagi eski kamera soatiga emas.

Agent’da yozuv o‘chirilgan bo‘lsa, DiHome video havolasi eski klipni yaratib bermaydi; hozirgi o‘rnatmada asosan vaqtli hodisa hisoboti bor. Klip kerak bo‘lsa, lokal event recording va disk saqlash muddati alohida sozlanadi; registratorning mavjud televizor/yozuv rejimi o‘zgartirilmaydi.

## Hali joyida yakunlanadigan ishlar

Yangilashni haqiqiy serverda bajarish, Agent person alertini va CRM dashboardini birgalikda sinash, original Caddy CA bilan HTTPS, startup/restart, hamda routerda server IP’sini band qilish. Kod testlari o‘rnatish joyidagi sinov o‘rnini bosmaydi.

Rasmiy manbalar: [AI sozlash](https://www.ispyconnect.com/docs/agent/ai-config), [Actions](https://www.ispyconnect.com/docs/agent/actions), [Agent API](https://www.ispyconnect.com/docs/agent/api).
