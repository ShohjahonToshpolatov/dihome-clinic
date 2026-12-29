# Avtomatik lokal hodisalar: 0.12.0

Yangi fayl: `DiHome-Auto-Cameras-Setup.exe`. Yuklangan papkada `./DiHome-Auto-Cameras-Setup.exe /setup` bajaring. Asl loyiha, amaldagi baza va DiHome admin parolini kiriting. URL `https://192.168.1.69`, original Caddyfile.

Uch belgini yoqing: kamera ulash, mavjud Agent kamerasini ulash (reception ID 1), Kassa D24 avtomatik qo‘shish. Registrator login/parolini faqat installerga yozing. Bemorlarni tozalash o‘chiq qolsin. Baza/katalog saqlanadi, backup olinadi.

Installer Internal AI model/person sozlangan kameralar uchun qoidani avval Agent API preview orqali tekshiradi. So‘ng har ikkala kameradan objectfound/person hodisasi lokal CRM webhook’iga POST qilinadigan qoida yaratadi. Hech qanday video/rasm, email/push yoki tashqi AI taski qo‘shilmaydi. Faqat o‘zining oldingi DiHome qoidalarini almashtiradi; oldingi integratsiya kaliti yangilanadi. Boshqa bearer bridge eski kalitda qolsa qayta sozlanishi kerak. API/model/litsenziya mos bo‘lmasa installer muvaffaqiyat deb ko‘rsatmasdan to‘xtaydi.

Kamida 60 soniya davomida takroriy odam hodisalari ko‘rinishi kerak; 90 soniyadan katta uzilish davomli deb olinmaydi. Bu suhbatni eshitish, shaxsni kuzatish yoki bir odam ekanini tasdiqlash emas: turli odamlar navbati ham davomli faollik bo‘lishi mumkin. Hodisalar 30 soniya oralig‘ida cheklanadi. Kutish muddati 5 daqiqa. Yaqin yangi bemor/qabul yozuvi yo‘q bo‘lsagina ikkala kamera uchun vaqtli tekshirish signali chiqariladi. Oddiy qisqa hodisa saqlanadi, ammo ogohlantirish berilmaydi. Kamera ishni o‘tkazib yuborsa, signal ham chiqmasligi mumkin. Pul/karta qabul qilingani, haqiqiy to‘lov yoki o‘g‘rilik aniqlanmaydi.

CRM kamera paneli va admin bosh sahifasida vaqti bilan ko‘rinadi. Yakunida ikki kamerada sinovchi odam bilan 1 daqiqa davomli faollik va 5 daqiqalik yozuvsiz test o‘tkazing; jonli video ochilgani yoki model ramkasi webhook kelganini tasdiqlamaydi. Serverda yangi webhook endpoint o‘rnatilgani talab qilinadi; eski CRM’ga qoida yuborish yetmaydi.
