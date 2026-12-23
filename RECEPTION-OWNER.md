# DiHome — Reception / Owner edition

Alohida Git branch: `reception-owner`. Asosiy `main` barcha modullar bilan o'z holida qoladi.

## Windows serverda yangi o'rnatish
```powershell
git clone -b reception-owner --single-branch https://github.com/ShohjahonToshpolatov/dihome-clinic.git D:\DiHomeReception
cd D:\DiHomeReception
npm.cmd ci --omit=dev
Copy-Item .env.example .env
notepad .env
```
Birinchi ishchi start: .env da CLINIC_MODE=production va klinika egasining kuchli
CLINIC_OWNER_PASSWORD (12–128 belgi) parolini belgilang. HOST=127.0.0.1, PORT=5081.
Dastlab localhostda COOKIE_SECURE=0, CLINIC_TRUST_PROXY=0 bilan sinang; real LAN uchun
Caddy/HTTPS sozlang va ikkalasini 1 qiling. Egasining logini admin. npm.cmd start.
Birinchi muvaffaqiyatli startdan so'ng CLINIC_OWNER_PASSWORD ni .env dan olib tashlang.

- Ishchi baza: data/clinic-counter-live.sqlite. Alohida zaxira: backups/counter-live.
- Demo: CLINIC_MODE=demo, data/clinic-counter-demo.sqlite. Haqiqiy bazaga demo operatsiya yozmang.
- Asosiy versiyaning data/clinic-live.sqlite bazasi avtomatik ko'chirilmaydi va o'chirilmaydi.
- Ikkala versiyani bir mashinada bir vaqtda ishlatsangiz alohida papka va port belgilang;
  real klinikada bittasini tanlang. Mavjud bazani ko'chirish alohida migratsiya talab qiladi.

## Operatorlar
Faqat admin (owner) va cashier (reception/kassir) web login qila oladi.
Owner Sozlamalar → Xodimlar orqali kassir yaratadi (parol majburiy).
Shifokorni "Shifokor (faqat ro'yxat)" sifatida qo'shadi; login nomi identifikator uchun,
parol saqlanmaydi. Shifokor faol bo'lsa kassir uni qabulga tanlaydi,
tarif va tushum shifokorga bog'lanadi; shifokor tizimga kira olmaydi.

Kassir bemor, qabul, tashrif, tahlil/UZI buyurtmasi, bron, yotqizish, to'lov, avans,
smena va tasdiqlash so'rovini kiritadi. Owner tasdiqlagan qaytarim/xarajatni
bajarish yangi moliyaviy yozuv yaratadi. Kassir faqat o'z parolini almashtira oladi.
Qabul/tashrifni yakunlash, bekor qilish, kontaktni tahrirlash, qayta kelish sanasini
o'zgartirish, bronni bekor qilish, palata almashtirish va chiqarish ownerga tegishli.
Owner Qabul va navbat sahifasidan "Qabulni yakunlash" tugmasini bosishi mumkin.
Tibbiy tashxis yoki natijani faqat vakolatli mutaxassis tasdiqlashi kerak.

Kassirga tahrirlash/void/sozlamalar API so'rovlari ham 403 qaytaradi.
Owner xatoni amaldagi bekor qilish va tuzatish funksiyalari orqali tuzatadi.
To'lovlar, kvitansiyalar va audit jurnali fizik o'chirilmaydi, hatto ownerda ham;
moliyaviy tuzatishlar alohida operatsiya va sabab bilan yuritiladi.
A4 / PDF formatidagi kvitansiya mavjud; fiskal chek integratsiyasi emas.

Haqiqiy printer, LAN, avtomatik Windows startup va tashqi backup joyida sozlanadi.
