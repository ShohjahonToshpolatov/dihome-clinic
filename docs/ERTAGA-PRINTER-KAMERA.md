# Ertaga DiHome: chek printeri va kamera

Yuklab olish: `downloads/DiHome-Printer-Camera-Setup.exe`. Bu Windows x64 o‘rnatuvchi. Internet, administrator huquqi va mavjud DiHome owner hisobi kerak. EXE raqamli imzosiz; rasmiy Agent/Node yuklamalarining imzosi esa tekshiriladi.

## Oldindan mas’ul odamga yuboriladigan matn

> Reception kamerasini klinika dasturiga ulaymiz. Kameralarni televizorga chiqaradigan qora registratorning markasi/modeli va tarmoq IP manzili kerak. Uni o‘rnatgan ustaning kontakti, registrator login/paroli va reception qaysi kanal ekanini tayyorlab qo‘ying. Ustadan reception kanalining RTSP video manzilini so‘rang. Chek printerining modelini va rulon kengligini ham bilishimiz kerak.

Parollar/QR-kodlarni ommaviy chatga yoki GitHub’ga qo‘ymang. Qora registratorning oldi va model stikerini suratga olish yetadi; kabellarni uzmang.

## 1. EXE orqali yangilash

1. Hozirgi DiHome ishlayotgan bo‘lsin. Eski papka va haqiqiy baza yo‘lini serverdagi `Database:` yozuvidan tekshiring. Owner loginini biling. Mavjud zaxirani alohida joyga ham saqlash tavsiya etiladi.
2. Setup EXE’ni oching, eski DiHome papkasi, asl baza, owner login/parolini kiriting.
3. **DiHome manzili**ga klinikada odatda ochiladigan manzilni kiriting. Masalan `http://127.0.0.1:5081` yoki shu serverga tegishli `https://192.168.1.70`. HTTPS bo‘lsa sertifikati kompyuterda ishonchli bo‘lishi kerak. Sertifikat tekshiruvini o‘chirmang.
4. Faqat chekni yangilash uchun **Kamerani ham o‘rnatish / ulash** belgisini olib tashlang. Kamera ma’lumotlari kerak bo‘lmaydi, Agent o‘rnatilmaydi. Mavjud kamera sozlamasi o‘chirilmaydi.
5. Kamera ham tayyor bo‘lsa, belgini qoldirib RTSP, kamera login/parolini kiriting.
6. **O‘rnatish va ulash** tugmasini bosing. Dastur zaxira oladi, kodni yangilaydi va startup task yaratadi. Jarayon aniqlanmasa eski DiHome konsolini Ctrl+C bilan yopishni so‘raydi; keyin yana bosing. Boshqa Node jarayonlarini majburan to‘xtatmang.
7. Yangilangach eski bemorlar va to‘lovlar joyidaligini tekshiring. Brauzerda Ctrl+F5 bosing.

## 2. Chekni bir marta printerga moslash

Rasmdagi qurilmaning aniq modeli bilinmaydi. 58 mm yoki 80 mm kenglikni rulon yoki qurilma stikeridan aniqlang.

1. Windows’da printer allaqachon ishlasa, drayverni qayta o‘rnatmang. **Printers & scanners → printer → Print test page** bilan tekshiring. Ishlamasa aynan modelning rasmiy drayveri kerak; Setup universal drayverni taxmin bilan o‘rnatmaydi.
2. DiHome kassada mavjud chekni oching. Qog‘oz tanlovidan **58 mm** yoki **80 mm**ni tanlang. Tanlov shu brauzerda keyingi cheklar uchun saqlanadi.
3. **Chop etish**ni bosing. Windows oynasidan haqiqiy termoprinterni tanlang, PDF’ni emas.
4. Printer Preferences’da shu rulon kengligini tanlang; brauzerda Scale **100%**, Margins **None**, Headers and footers **Off** bo‘lsin. Drayverda mavjud eng kichik qo‘llanadigan chetlar ishlatiladi.
5. Mavjud chekning bitta nusxasini chiqaring — yangi soxta to‘lov yaratmang. Summa, bemor, xizmat, shifokor, vaqt va kvitansiya raqami sig‘ishini tekshiring. Juda uzun ism/xizmat bilan ham sinang.

Yangi profil oq-qora, yirikroq summa va ixcham bo‘limlarga ega. Rasmiy fiskal apparat/OFD funksiyasi qo‘shilmagan; bu ichki to‘lov kvitansiyasi. Termoprinter rasmiga qarab fiskal imkoniyatni aniqlab bo‘lmaydi. Brauzer Print oynasini odatda bir marta tasdiqlash talab etiladi; yashirin kiosk printing sozlanmagan.

## 3. Kamera yakuniy sinovi

Agent’da reception tasviri, biznes litsenziyasi, Internal AI modeli va `person` aniqlashi ishlayotganini ko‘ring. Reception hududi va disk saqlash limitini belgilang. Yangi kamerada dastlab harakatga yozish yoqiladi; 24/7 yozish uchun disk hajmi/muddatini alohida sozlang. DiHome Agent’dagi person tegi bilan yaratilgan alertlarni har 5 soniyada oladi; uchta Action qo‘shish talab qilinmaydi.

Reception oldida turing → Agent’da person alert yaralsin → DiHome Kamera nazoratida hodisa chiqsin → video vaqtini oching. Kutish muddati 10 daqiqa. Kompyuter Sleep bo‘lmasin. Restartdan keyin yana tekshiring. Haqiqiy printer/kamera bu ishlab chiqish muhitida ulanmagan; fizik sinov joyida bajariladi.

## To‘lov

2026-12-26 kuni tekshirilgan rasmiy narx: Basic **$7.95/oy**, Standard **$14.95/oy**. Basic’da biznes foydalanish va ichki real-time AI bor. Hozirgi person hodisalarini olish uchun Basic’dan boshlash mumkin; odam sanash/heatmap kerak bo‘lsa Standard. Sotib olishdan oldin [rasmiy narx](https://www.ispyconnect.com/buy)ni qayta tekshiring. Installer obuna xarid qilmaydi. Oddiy mahalliy person aniqlash uchun OpenAI/Gemini API majburiy emas.

Bu tayyor kod va o‘rnatuvchi: universal “har qanday kamera va printer ikki bosishda tayyor” kafolati emas. Qurilma modeli, drayver, parol, litsenziya va joyidagi sinov talab qilinadi.
