**DiHome 0.6.0 — Kassir / registrator**

Registrator va kassir bitta vazifaga birlashtirildi. reception va cashier hisoblari bir xil panelni ochadi, login/parollar o‘zgarmagan. Xodimlar uchun yangi hisob yaratilganda “Kassir / registrator” tanlanadi.

1. Kassa va to‘lovlar → Smenani ochish.
2. Bemorlar → Bemor va tashrif yozish → yangi/mavjud bemor → shifokor, vaqt va xizmatlar.
3. To‘liq summa avtomatik hisoblanadi, oldingi avans qo‘llanadi. Naqd/karta/o‘tkazma tanlanadi.
4. Pulni tekshirib “Saqlash va chekni ochish” bosiladi. Qisman to‘lov rad etiladi; yarim saqlangan bemor yoki pul yozuvi qolmaydi.
5. Bemor shifokorning kutayotgan navbatiga tushadi. Ko‘rikni shifokor yakunlaydi.
6. Chekda DiHome, +998 50 012 23 39, manzil, shifokor, bemor/karta, qabul va to‘lov sanasi-soati, xizmat, miqdor, birlik narx, jami, kassir va chek raqami chiqadi. 58 mm, 80 mm, A4 / PDF.

Kassir pul yozuvini tahrirlay yoki o‘chira olmaydi; SQL bazasida ham bloklangan. Xatolar uchun sababli bekor qilish va rahbar tasdiqlaydigan qaytarim tartibi saqlandi. Bemor kontaktini tahrirlash alohida, auditga yoziladi.

Yangi to‘liq to‘lov tartibi kassir / registrator uchun. Klinikalar haqidagi umumiy “qarz bo‘lmaydi” xulosasi qilinmadi. Tarixdagi to‘lanmagan summalar saqlanadi. Kelajak bronlari va keyin qo‘shilgan xizmatlar “To‘lov kutilmoqda” bo‘lishi mumkin; ularni kassada to‘liq yopish kerak. Eski administrator/manager ish jarayoni va nazorat vositalari saqlangan.

Yangi chek nusxalari shifokor, xizmat va vaqt bilan birga o‘zgarmas saqlanadi. Avvalgi chek nusxalari qayta yozilmadi. Hisobda oldingi xizmatlar bo‘lsa, chek “bemor hisobi tarixi” ekanini va aynan ushbu to‘lov summasini ajratib ko‘rsatadi. Barcha eski xizmatni yangi shifokor daromadiga avtomatik yozmaydi.

Tekshiruv: 143 avtomatik test; sintaksis; SQLite integrity va foreign keys; brauzerda 310 000 so‘mlik demo registratsiya, chek, kardiolog navbati va ko‘rik yakuni. 5 til tanlovi ishladi. 80 mm va A4 ko‘rinishlari saqlandi. Jismoniy printer va fiskal integratsiya sinovdan o‘tkazilmagan.

Asosiy bazada 9 bemor, 8 to‘lov, avvalgi 3 chek va barcha login-parollar saqlangani solishtirib tekshirildi. Yangilashdan oldingi zaxira D:\ShifoClinic\backups papkasida. Sinov bemori faqat alohida xotiradagi bazaga yozildi.
