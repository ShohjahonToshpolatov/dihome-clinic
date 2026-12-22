**DiHome — yangi kompyuterda kodni olish va namoyish qilish**

Private repository: https://github.com/ShohjahonToshpolatov/dihome-clinic

1. Git va Node.js 24 yoki undan yangi versiyani o‘rnating. Repository private bo‘lgani uchun GitHub hisobiga ruxsat bilan kirish talab qilinadi.
2. PowerShell orqali kodni oling. Quyidagi papka oldin mavjud bo‘lmagan bo‘lsin; mavjud loyiha yoki bazaning ustiga yozmang:

```powershell
git clone https://github.com/ShohjahonToshpolatov/dihome-clinic.git D:\ShifoClinic
Set-Location -LiteralPath 'D:\ShifoClinic'
npm.cmd ci --omit=dev
if (-not (Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
}
npm.cmd start
```

3. Serverning o‘z brauzerida http://localhost:5081 ni oching. Boshlang‘ich demo hisoblar README da ko‘rsatilgan. Bu joriy D diskdagi shaxsiy login-parollarni ko‘chirib kelmaydi.
4. API kalitlari bo‘lmasa mahalliy AI qo‘llanma ishlaydi. Haqiqiy kalitlar faqat serverning `.env` fayliga alohida qo‘yiladi; Gitga kiritilmaydi.
5. Yangi bo‘sh baza namuna ma’lumot bilan yaratilishi mumkin. Haqiqiy ishga o‘tishda klinikaga tegishli hisoblar, narxlar va ish tartibi tayyorlanadi. Joriy bazani ko‘chirish kerak bo‘lsa, ilovadan olingan yaxlit backup alohida nazorat bilan tiklanadi.

Gitga kiritilmaydiganlar: `.env`, `private/`, `data/`, `backups/`, `node_modules/`, loglar va mahalliy hisoblar inventarizatsiyasi. `git clone` — kodni olish, bemorlar bazasini tiklash emas.

Boshqa xodim kompyuterlariga repository clone qilish shart emas. Ular tayyor serverga brauzer orqali ulanadi. Bir xil ishonchli LAN/Wi-Fi, barqaror server IP va HTTPS kerak. Batafsil: [LAN va HTTPS qo‘llanmasi](LAN-HTTPS-ornatish.txt).

Chrome yorlig‘i: tayyor klinika manzilini oching → uch nuqta → Cast, save, and share → Create shortcut → DiHome → Create. Yorliq serverni ishga tushirmaydi; faqat tayyor manzilni ochadi.

O‘zgartirishlarni keyin olishdan oldin mavjud baza va sozlamalarning zaxirasini oling. `git pull` kodni yangilashi mumkin, lekin klinikada versiyani avval alohida nusxada tekshirish kerak. Ishlab turgan serverni hisob-kitob paytida to‘satdan yangilamang.
