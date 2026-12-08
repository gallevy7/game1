# סורה דאש – ריצת השמיים ⭐

ראנר אינסופי בדפדפן עם שלוש דמויות אנימה מקוריות. רצים על גשר אור בין העננים, קופצים, מחליקים, מחליפים מסלול ואוספים מטבעות. יש לוח מובילים משותף ב-Firebase.

- **ניקוד:** מטר = נקודה אחת, מטבע = 10 נקודות.
- **קושי:** המהירות עולה עם הזמן.
- **שליטה:**
  - מחשב: חצים, WASD או רווח.
  - נייד: החלקות אצבע.
- **ממשק:** עברית, RTL.

המפרט המלא נמצא ב-[PRD.md](PRD.md), והנחיות הפיתוח ב-[CLAUDE.md](CLAUDE.md).

## מבנה
```
public/                  האתר הסטטי (בלי build)
  index.html
  css/style.css
  js/main.js             מסכים וזרימה
  js/game.js             מנוע המשחק (CONFIG לכוונון)
  js/render.js           ציור העולם
  js/characters.js       הדמויות (מצוירות בקוד)
  js/input.js            מקלדת והחלקות
  js/firebase.js         Auth אנונימי, Firestore
firestore.rules          כללי אבטחה
firebase.json, .firebaserc
.github/workflows/firebase-deploy.yml
```

## הגדרה חד-פעמית
1. **Firebase Console** (פרויקט `game1-7f17e`):
   - **Authentication** → Sign-in method → להפעיל את **Anonymous**.
   - **Firestore Database** → Create database (Production mode, באזור הקרוב אליכם).
2. **מפתח פריסה:**
   - בקונסולה: Project settings → Service accounts → **Generate new private key**. יורד קובץ JSON.
   - ב-[Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam?project=game1-7f17e), צריך לוודא שלחשבון השירות הזה (`firebase-adminsdk-…`) יש את התפקידים **Firebase Admin**, **API Keys Viewer** ו-**Service Usage Consumer**. הדרך הפשוטה: לתת לו **Editor**.
3. **GitHub:**
   - במאגר: Settings → Secrets and variables → Actions → **New repository secret**.
   - שם: `FIREBASE_SERVICE_ACCOUNT`. ערך: כל התוכן של קובץ ה-JSON.
   - אחר כך מוחקים את הקובץ מהמחשב.

## פריסה
כל push ל-`main` מפעיל את ה-workflow, שפורס את האתר ואת `firestore.rules`. אפשר גם להריץ אותו ידנית: Actions → Deploy to Firebase → Run workflow.

**כתובת:** https://game1-7f17e.web.app

הערה: אין צורך להדביק `apiKey` בקוד. ב-Firebase Hosting ההגדרות נטענות אוטומטית מ-`/__/firebase/init.json`.

## הרצה מקומית (לא חובה)
```bash
cd public && python3 -m http.server 8080
```
אחר כך פותחים את http://localhost:8080.

מקומית המשחק רץ **במצב לא מקוון**, בלי לוח מובילים. כדי לחבר אותו ל-Firebase גם מקומית, ממלאים את `apiKey` ב-`FALLBACK_CONFIG` שבקובץ `public/js/firebase.js`.

## אבטחה ופרטיות
- נשמר רק כינוי. אין אימייל ואין פרטים אישיים.
- כל שחקן יכול לכתוב רק למסמך שלו (`scores/{uid}`), ורק כשהוא משפר שיא.
- הכללים בודקים טיפוסים, טווחים והתאמה בין הניקוד למרחק ולמטבעות. מחיקה אסורה.
- המשחק רץ בדפדפן, ולכן אי אפשר למנוע זיוף ניקוד לגמרי. הכללים רק מגבילים אותו.
