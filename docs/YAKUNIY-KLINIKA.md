# Mavjud klinika: katalog saqlanadi, test bemorlar tozalanadi

Eng yangi fayl: `downloads/DiHome-Clinic-Setup.exe`. Server/owner kompyuterida ishlatiladi. Printer kassir kompyuterida qoladi.

## Oldingi ishning aniqlangan holati

Oldingi suhbatdagi server chiqishida `clinic-counter-live.sqlite` va import hisobotida **411 ta yangi xizmat, 399 faol, 12 qoralama** ko‘rsatilgan. Bu katalog klinikadagi bazada; uni GitHub’dagi bo‘sh namuna bilan almashtirish mumkin emas. Hozir klinikaning haqiqiy bazasi bu ishlab chiqish muhitiga ulanmagan, shuning uchun installer joyida sonlarni ko‘rsatadi.

## Birinchi safar

1. Serverdagi mavjud DiHome/Caddy va kassirning eski HTTPS manzilini tekshiring. EXE’ni administrator ruxsati bilan oching. Eski loyiha papkasi, haqiqiy baza va owner hisobini kiriting. **Yangi bo‘sh baza yaratish bu versiyaning oynasida yashirilgan.**
2. URL — avvalgi ishlagan HTTPS manzil, masalan aynan shu bo‘lsa `https://192.168.1.70`. Caddyfile — o‘sha avvalgi fayl, odatda `C:\Caddy\Caddyfile`. Caddy sertifikati va sozlamasi saqlanadi. Custom CA/storage avtomatik aniqlanmasa installer to‘xtaydi.
3. Barcha mavjud bemor yozuvlari sinov ekaniga ishonch hosil qilib **Test bemorlar va ularning yozuvlarini tozalash**ni belgilang. Belgilanmasa hech bir bemor tozalanmaydi.
4. Installer yaxlit zaxira va alohida tozalangan ishchi nusxa tayyorlaydi. Oynada saqlanadigan katalog/xodimlar soni va tozalanadigan yozuvlar soni ko‘rinadi. Tasdiqlasangiz yangi nusxaga o‘tiladi. **Asl bazani o‘chirmaydi.** Bekor qilsangiz asl baza tanlangan holatda qoladi.
5. Tozalash: barcha bemorlar, ularning qabul/tashriflari, to‘lovlari, hisoblari, natijalari va FK orqali bog‘liq yozuvlar. Bemor ma’lumoti JSON’da bo‘lishi mumkinligi uchun oldingi audit, CRM bildirishnomalari va approval so‘rovlari ham yangi nusxadan chiqariladi. Zaxirada ularning asl tarixi saqlanadi. Bemor bilan bog‘liq bo‘lmagan ombor harakatlari saqlanadi; ombor miqdori avtomatik qayta hisoblanmaydi.
6. Shifokorlar, login/parol hashlari, xizmat nomlari/narxlari, doktor tariflari, bo‘limlar, palata/yotoqlar va asosiy konfiguratsiya saqlanadi. Himoyalangan konfiguratsiya yozuvi bemorga bog‘langan bo‘lib uni tozalash kerak bo‘lib qolsa, jarayon rad etiladi.
7. Tozalash bir marta bajarilganidan so‘ng `.env`da `CLINIC_PATIENT_CLEANUP_DONE=1` yoziladi. Keyingi sozlashlarda cleanup yoqilgan bo‘lsa rad etiladi. EXE’ni oddiy qayta ochish esa faqat tizimni ishga tushiradi, tozalamaydi.

Zaxira: `backups\patient-cleanup\before-patient-cleanup-....sqlite`. Asl fayl joyida qoladi. Ishchi nusxa: `data\clinic-clean-....sqlite` (asl bazaning yonida). Tekshiruv hisoboti: `private\patient-cleanup-report.json`. `.env` avtomatik yangi ishchi nusxaga moslanadi. Restore kerak bo‘lsa avval yangi ishchi bazaning nusxasini oling, serverni to‘xtating va `.env`dagi `CLINIC_DB_FILE`ni tanlangan yaxlit backup/asl bazaga qaytaring; fayllarni taxmin bilan o‘chirmang.

## Xprinter Q80A kassirda

USB kassir kompyuteriga ulanadi. Drayver ham kassirda. Windows test sahifasini chiqaring. DiHome’da chek tepasida DiHome logotipi, klinika, bemor, xizmatlar, shifokor/vaqt, kvitansiya raqami va to‘langan summa bor. **80 mm**, Scale 100%, Margins None, Headers/footers Off. Q80A’ning 72 mm nominal bosma maydoniga mos 4 mm chet ishlatiladi. Fizik bosma sifati va qirqish drayver/qurilmada tekshiriladi. Bu ichki kvitansiya; ERA/PAX fiskal integratsiyasi bu ishga qo‘shilmagan.

## Keyingi ishlatish

Desktop’dagi **DiHome** yoki o‘sha EXE → Node/Caddy’ni tekshirib ishga tushiradi va avvalgi HTTPS manzilni ochadi. **DiHome-Sozlash** → kamera yoki yangilash. Yangi yuklangan EXE’ni sozlash uchun `/setup` argumenti bilan ochish mumkin; oldingi launcher holati bo‘lsa oddiy ochish faqat run rejimiga o‘tadi.

Server IP’sini routerda MAC bilan DHCP reservation orqali band qilish kerak. Installer routerga kirmaydi va IP’ni o‘zboshimcha o‘zgartirmaydi. `C:\ProgramData\DiHomeLauncher\Network-info.txt`dagi MAC/IP’ni router mas’uliga bering. Bir xil Wi-Fi, barqaror MAC, uyquga ketmaydigan server kerak. Restartdan keyin kassirdan sinang.

## Kamera: oldindan kerakli ma’lumotlar

- Qora DVR/NVR registrator markasi/modeli va lokal IP.
- Registrator login/paroli.
- Reception kanal raqami va shu kanalning RTSP video manzili.
- Server va registrator bir lokal tarmoqda; o‘rnatgan ustaning kontakti.

Shular tayyor bo‘lsa **DiHome-Sozlash**da kamera belgisini yoqib kiriting. Tozalash belgisini **o‘chiq** qoldiring. Agent DVR o‘rnatiladi va DiHome polling ulanadi. Agent’da biznes litsenziya, Internal AI modeli, `person` alerti, reception hududi va video saqlash limitini yakunlang. Haqiqiy odam bilan: Agent person alert → DiHome event → vaqtli video. Oddiy lokal aniqlashga OpenAI/Gemini API shart emas. Tizim avtomatik o‘g‘rilik isbotini bermaydi.

## To‘lov va vaqt

[Agent DVR rasmiy to‘lov sahifasi](https://www.ispyconnect.com/buy): bir server, Monthly, Basic **$7.95/oy** (2026-12-26 tekshiruv). Basic’da biznes foydalanish va ichki AI bor. Odam sanash/heatmap kerak bo‘lsa Standard **$14.95/oy**. To‘lov usulini saytdagi Card yoki PayPal’dan tanlang; installer obuna sotib olmaydi. Mahalliy chek formatining alohida obunasi yo‘q.

20 daqiqada ulgurish faqat internet, parollar, mos drayver, RTSP va litsenziya tayyor bo‘lsa mumkin; aniq muddat kafolatlanmaydi. Klinika qurilmalarisiz “ideal/100% ishlaydi” deb tasdiqlash mumkin emas. Kod/testlar tekshirilgan, haqiqiy printer/kamera/restart joyida sinaladi.
