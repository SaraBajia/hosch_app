# HOSCH App — دليل التثبيت

## هيكل المشروع
```
hosch_app/
 ├── backend/        ← Node.js + Express API
 ├── frontend/       ← React (Vite)
 └── database/
      └── schema.sql ← سكريبت بناء قاعدة البيانات
```

## 1. قاعدة البيانات
1. افتحي MySQL Workbench
2. شغلي محتوى ملف `database/schema.sql` كاملاً (ينشئ القاعدة `hosch_db` وكل الجداول + بيانات JORF LASFAR وDaoui الأولية)

## 2. Backend
```bash
cd backend
npm install
```
افتحي ملف `.env` وعدّلي `DB_PASSWORD` بكلمة مرور MySQL الصحيحة عندك.

```bash
npm start
```
لازم يطلع: `Server running on port 5000`
جربي في المتصفح: `http://localhost:5000` → لازم يطلع "HOSCH API is running"

## 3. Frontend
في نافذة Terminal ثانية:
```bash
cd frontend
npm install
npm run dev
```
افتحي الرابط اللي يعطيكِ إياه (عادة `http://localhost:5173`)

## ملاحظات
- الشعار موجود مسبقاً في `frontend/src/assets/logo.png`
- الصفحة الحالية: Bienvenue (شعار HOSCH + زر دخول) — باقي الصفحات (Login, Sociétés, Rapports...) بتضاف بالتدريج
- عمود `pdf_url` في جدول `rapports` يُستخدم فقط لأنواع `controle` و`anomalie` (محمي في الـ backend تلقائياً)
