# Kamera moduli: tekshiruv holati

Versiya: 0.7.0. Sana: 2026-12-26.

- `npm.cmd test`: **154 ta test, 154 muvaffaqiyatli, 0 xato, 0 skip**.
- `npm.cmd run check`: JavaScript sintaksis tekshiruvi muvaffaqiyatli.
- Beshta `.ps1` Windows PowerShell parserida tekshirildi.
- Windows PowerShell’da sender haqiqiy lokal HTTP server bilan sinandi: birinchi so‘rov 503, navbatga saqlash, keyingi urinishda 201, aynan bir event ID va dastlabki vaqt, dublikat yuborishda bazada bir yozuv.
- Yangilash skripti vaqtinchalik o‘rnatmada bajarildi: mavjud `.env` va baza fayli saqlandi, backup nusxasi va yangi modul yaratildi.
- Bazani qayta ochish: kalit, event va owner izohi saqlandi; kechikkan bildirishnoma takrorlanmadi.
- API: owner huquqi, token tekshiruvi/rotation, noma’lum kamera, kelajak vaqti, event ID ziddiyati, yaqin moliya nomzodlari, CSV tekshirildi.
- Telegram xabari haqiqiy event vaqtini Toshkent vaqti bilan beradi; testda Telegram API o‘rniga test fetcher ishlatilgan, real foydalanuvchiga xabar yuborilmagan.
- Brauzerda namunaviy bazada: owner login, kamera menyusi, sozlash formasi, kamerasiz test hodisasi, owner izohini forma orqali saqlash va yakuniy ko‘rinish tekshirildi.

## Klinikada hali tekshirilishi kerak

Haqiqiy Agent DVR o‘rnatmasi, biznes litsenziyasi, kamera/NVR ulanishi, AI modeli/rakurs/yorug‘lik aniqligi, real Timeline videolari, Agent xizmat hisobining papka ruxsatlari, scheduled task startup’i va elektr/tarmoq uzilishi joyida sinovdan o‘tishi kerak. Bu kompyuterda Agent DVR, yangi scheduled task yoki kamera drayverlari o‘rnatilmadi.

Tizim avtomatik o‘g‘rilik xulosasi bermaydi; bitta reception kamerasi uchun hodisalarni tekshirish moduli. To‘liq o‘rnatish: [AGENT-DVR-WINDOWS.md](AGENT-DVR-WINDOWS.md).
