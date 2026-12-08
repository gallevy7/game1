# CLAUDE.md

הנחיות לעבודה על המאגר. המפרט המלא נמצא ב-`PRD.md`.

## הפרויקט
"סורה דאש – ריצת השמיים": ראנר אינסופי בדפדפן עם דמויות אנימה מקוריות, Firebase (Auth אנונימי + Firestore) ולוח מובילים משותף.

## כללי ברזל
- **בלי build:** HTML, CSS ו-JS סטטיים בתוך `public/`, עם ES Modules מקוריים. אין npm, bundler או TypeScript בצד הלקוח.
- **Firebase SDK מ-CDN בלבד:** `https://www.gstatic.com/firebasejs/<גרסה>/firebase-*.js`. משתמשים באותה גרסה בכל הקבצים.
- **ממשק בעברית ו-RTL:** `<html lang="he" dir="rtl">`. כל הטקסטים למשתמש בעברית. כיווני המשחק (שמאל/ימין) הם תמיד כיווני המסך.
- **תוכן מקורי בלבד:**
  - אין דמויות, שמות או עיצובים מאנימות או ממשחקים קיימים.
  - לא מחקים את Temple Run: אין מקדש, אין מרדף ואין פניות של 90°.
  - הדמויות (`hikari`, `ren`, `momo`) מצוירות בקוד על Canvas, בלי קובצי תמונה.
- **פרטיות:** שומרים רק כינוי. לא אוספים אימייל, שם אמיתי, מיקום או כל מידע אישי אחר.
- **מחשב ונייד:** כל פיצ'ר עובד גם במקלדת וגם בהחלקת אצבע.

## מבנה
- `public/index.html`: כל המסכים, כ-`<section>` שמוצגים ומוסתרים.
- `public/js/main.js`: מעבר בין מסכים וזרימה.
- `public/js/firebase.js`: הקוד היחיד שנוגע ב-Firebase.
- `public/js/game.js`, `render.js`, `characters.js`, `input.js`: המנוע.
- `firestore.rules`, `firebase.json`, `.firebaserc`, `.github/workflows/firebase-deploy.yml`.

## Firestore
- אוסף אחד: `scores/{uid}`, עם השדות `uid, nickname, score, distance, coins, character, updatedAt`.
- כל שינוי בשדות צריך להתעדכן בשלושה מקומות יחד: `firebase.js`, `firestore.rules` ו-`PRD.md`.
- הכללים מחמירים כברירת מחדל:
  - קריאה ציבורית של `scores`.
  - כתיבה רק למסמך של עצמך, עם בדיקת טיפוסים וטווחים.
  - אין מחיקה.
  - כל השאר חסום.

## הרצה ובדיקה מקומית
```bash
cd public && python3 -m http.server 8080
```
- בודקים עם Playwright (Chromium מותקן מראש): מעבר מסכים, מקלדת, swipe באמולציית נייד, ואין שגיאות בקונסולה.
- `firebaseConfig` (כולל `apiKey`) הוא קונפיגורציה ציבורית של לקוח web, ולכן מותר שיופיע בקוד.
- סודות כמו Service Account לעולם לא נכנסים למאגר. הם שמורים רק ב-GitHub Secrets.

## פריסה
- Push ל-`main` מפעיל את GitHub Actions, שפורס את Hosting ואת כללי Firestore. לא מתקינים כלים מקומית.
- עובדים על ענף ייעודי ולא דוחפים ישירות ל-`main`.

## סגנון קוד
- JS מודרני (ES2020+), `const` ו-`let`, ופונקציות קטנות.
- אין תלויות חיצוניות מלבד Firebase.
- מספרי כוונון (מהירות, כוח משיכה, מרווחי ספאון) מרוכזים בקבוע `CONFIG` אחד ב-`game.js`.
