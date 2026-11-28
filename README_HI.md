# TELESUPAR LEARN — Setup Guide (Hindi)

Yeh ek independent learning platform starter project hai. Ismein All Batches → Subjects → Chapters → Videos/PDFs ka flow hai.

## 1) Backend ko Render par deploy karo

1. GitHub par `TELESUPAR_LEARN` naam ka naya repository banao.
2. Is ZIP ko extract karke project files upload karo.
3. Render par **New + → Web Service** select karo aur GitHub repo connect karo.
4. Root Directory: `backend`
5. Build Command: `npm install`
6. Start Command: `npm start`
7. Render Environment mein ye variables add karo:
   - `MONGODB_URI` = apna MongoDB Atlas connection string
   - `ADMIN_API_KEY` = kam-se-kam 32 characters ka secret
   - `FRONTEND_ORIGIN` = Vercel frontend URL (deploy ke baad)
   - `NODE_ENV` = `production`
8. Deploy ke baad `https://YOUR-RENDER.onrender.com/api/health` kholo. Database connected aana chahiye.

## 2) Frontend ko Vercel par deploy karo

1. Vercel mein same GitHub repo import karo.
2. Root Directory: `frontend`
3. Framework Preset: Other
4. Deploy karo.
5. `frontend/config.js` mein `API_BASE` ko apne Render URL + `/api` se replace karo. Example:
   `https://my-learn-api.onrender.com/api`
6. Vercel par redeploy karo.
7. Render ke `FRONTEND_ORIGIN` mein exact Vercel URL set karke backend redeploy karo.

## 3) Admin se content add karna

Har request mein header bhejna zaroori hai:
`x-admin-key: YOUR_ADMIN_API_KEY`

Batch:
POST `/api/admin/batches`
```json
{"title":"RRB NTPC Foundation","description":"Complete preparation batch","category":"Railway","language":"Hindi","instructor":"Demo Teacher","isPublished":true}
```

Subject:
POST `/api/admin/subjects`
```json
{"batchId":"BATCH_OBJECT_ID","title":"Mathematics","description":"Maths classes"}
```

Chapter:
POST `/api/admin/chapters`
```json
{"subjectId":"SUBJECT_OBJECT_ID","title":"Number System"}
```

Video:
POST `/api/admin/content`
```json
{"chapterId":"CHAPTER_OBJECT_ID","type":"video","title":"Number System Lecture 1","url":"https://YOUR-AUTHORIZED-VIDEO-URL","duration":"45 min"}
```

PDF:
POST `/api/admin/content`
```json
{"chapterId":"CHAPTER_OBJECT_ID","type":"pdf","title":"Number System Notes","url":"https://YOUR-AUTHORIZED-PDF-URL"}
```

Admin API ko Postman/Thunder Client jaise API client se use kar sakte ho. Admin key ko frontend JavaScript mein kabhi mat daalna.

## 4) Public APIs

- `GET /api/health`
- `GET /api/batches`
- `GET /api/batches?q=railway`
- `GET /api/batches/:batchId`
- `GET /api/batches/:batchId/subjects`
- `GET /api/subjects/:subjectId/chapters`
- `GET /api/chapters/:chapterId/content`

## 5) StudyBee integration

Abhi project StudyBee ke private endpoints ko call nahi karta. Koi endpoint ya credential assume/invent nahi kiya gaya hai. StudyBee ke official API docs aur written permission milne par backend mein dedicated connector add kiya ja sakta hai. API keys backend environment variables mein hi rakhein.

## Notes

- Sirf apne ya distribute karne ki permission wale video/PDF URLs add karein.
- Is starter mein student login, payments, progress tracking, live streaming aur DRM abhi shamil nahi hain.
- Production launch se pehle admin authentication ko proper user roles, audit logs aur stronger access controls se upgrade karna chahiye.
