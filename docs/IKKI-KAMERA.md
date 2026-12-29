# 0.11.0: Reception D15 va Kassa D24

Bu versiya person hodisalarini ikki kameradan qabul qiladi. Pul/karta uzatish, kimdir naqd pul olib chiqib ketishi, haqiqiy to‘lov yoki o‘g‘rilikni videodan aniqlaydigan model bu versiyada yo‘q. Agent litsenziyasi bunday modelni avtomatik qo‘shmaydi. Xatosiz aniqlash kafolati yo‘q.

## Serverda

1. Yangi `DiHome-2-Cameras-Setup.exe` turgan papkada terminaldan `./DiHome-2-Cameras-Setup.exe /setup` bajaring. Oldingi launcher holati mavjud bo‘lsa `/setup` kerak.
2. Eski loyiha va aynan amaldagi SQLite faylini tanlang. CRM admin login/parolini kiriting. URL `https://192.168.1.69`, Caddyfile `C:\Caddy\Caddyfile` — manzillar hali shu bo‘lsa.
3. Uch belgini yoqing: **Kamerani ham o‘rnatish / ulash**, **Mavjud Agent kamerasini ulash**, **Kassa D24 ni avtomatik qo‘shish**. Reception Agent ID **1** (joriy sozlamada `1: DiHome Reception D15`).
4. **Kamera login/paroli**ga `.155` REGISTRATOR hisobini kiriting. Bevosita `.101` kamera paroli kerak emas. Kalit/parollar EXE yoki GitHub’ga joylanmaydi. Agent yangi oqimga ulanish uchun parolni o‘z mahalliy konfiguratsiyasida saqlaydi.
5. **Test bemorlarni tozalash o‘chiq qolsin.** Rozilikni belgilang va O‘rnatish va ulashni bosing. Mavjud baza/katalog saqlanadi, backup olinadi. Eski nisbiy Node jarayonini to‘xtatishni so‘rasa, faqat eski CRM konsolida Ctrl+C; Agent va Caddy’ni yopmang.

## Avtomatik bajariladigan ish

- Mavjud reception kamerasi ID orqali qayta ishlatiladi, unga yangi nusxa yaratilmaydi.
- Kassa uchun `rtsp://192.168.1.155:554/Streaming/Channels/2402` bilan `DiHome Kassa D24` yaratiladi. Qayta o‘rnatishda managed belgi orqali oldingisi topiladi. Manzil D24 substream shabloni; videoning chiqishi hali joyida tasdiqlanishi kerak.
- Kamera yozuvi bu yangi qurilmada yoqilmaydi. Registrator/TV yozuv sozlamalari o‘zgartirilmaydi. Mavjud boshqa kameralar tahrirlanmaydi.
- D24 uchun Internal Object Recognition `person`, interval rejimi API orqali yoqishga uriniladi. Model/litsenziya yoki API bu buyruqlarni qabul qilmasa installer alohida xabar beradi; ishlayapti deb tasdiqlamaydi.
- DiHome ikkala Agent kamera ID’sini qabul qilib, ruscha `человек` va `person` alertlarini import qiladi. Reception kutish muddati **5 daqiqa**.
- Reception: hodisaga yaqin yangi bemor/qabul yozuvi topilmasa admin bosh sahifasida vaqtli tekshirish signali. Bu to‘lov tasdig‘i emas, oddiy savol bilan ketganlarni avtomatik ajratmaydi. Kassa: odam hodisasi alohida Kamera nazorati panelida; odam bo‘lishini xavf yoki o‘g‘rilik deb belgilamaydi.

## Joyida qoladigan tekshiruv

Agent har ikkala kamerada video ko‘rsatsin. Internal model yuklangan bo‘lsin. **Действия → AI: Object Found → Trigger Alert** lokal alerti tegishli person/человек tegi bilan chiqarilishi kerak (batafsil [reception qo‘llanmasi](RECEPTION-YOZUV-NAZORATI.md)). EXE bu Actions qoidasini avtomatik yaratmaydi. Agent alert jurnalida person hodisasi bo‘lmasa, CRM import qilishga hodisa yo‘q. Shundan so‘ng DiHome Kamera nazoratida ikkala ID va vaqtlarni tekshiring, receptionda test kutishini 1 daqiqaga qisqartirib sinang va keyin 5 ga qaytaring.

Bu to‘liq pul/karta tahlili tayyor bo‘lgan versiya emas. Buning uchun vakolatli to‘lov manbasi/terminal jurnali, naqd pul qaydi va vakillik qiladigan lokal sinov videosi asosida alohida baholangan model kerak. Mijozlar videosini tashqi AI xizmatiga yuborish qo‘shilmagan.
