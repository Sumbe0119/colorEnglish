# ColorEnglish
Next 14 + NestJS + Prisma/PostgreSQL + Flutter/Riverpod. Started on master with uncommitted online classes, navigation, ESH and mobile work. Preserve it.
- Web ESH persists by slug across accounts and reveals answers immediately. Existing 2026 A is editorial, not an official key.
- Flutter Practice lists five unavailable skills. Games have separate access providers.
- StudyStreak, dailyGoalMinutes, VocabularyProgress and lesson records exist. Avoid synthetic metrics.
- HTTP CORS reflects all origins. DTO whitelist enabled. Review socket origins separately.
- EEC https://www.eec.mn/tasks and https://www.eec.mn/materials require independent rights and answer-key checks before import.

## Өөрчлөлт ба эрсдэл

- Next.js 14.2.16, Nest, Prisma/PostgreSQL, Flutter/Riverpod ашиглаж байна. Бүх dependency-ийн аюулгүй байдлыг баталгаажуулаагүй.
- HTTP болон гурван тоглоомын CORS нь colorenglish.mn, www.colorenglish.mn хаягийг зөвшөөрнө. Development, test орчинд localhost болон 127.0.0.1 порт 3001 нэмэгдэнэ. Бусад хаягийг CORS_ORIGINS-д таслалаар ялгана. Socket-ийн WebSocket upgrade хамгаалалтыг тусдаа шалгах шаардлагатай.
- Mock VIP зөвхөн development/test орчинд ENABLE_MOCK_UPGRADE=true үед ажиллана. SMTP хэрэглэгчийн нэрийг бэлэн болсон тухай логоос хассан.
- Nest build одоо src доторх файлуудыг хөрвүүлж dist/main.js үүсгэнэ. scripts доторх хэрэгслүүд тусдаа ажиллана.
- Refresh cookie байхгүй үед optional=1 хүсэлт 200, энгийн refresh 401. Сэргээхэд шинэчилсэн access token-ийг хуучнаар сольдог алдааг зассан. Access token хадгалалт localStorage хэвээр.
- Энгийн уншигчид VIP бүлгийн эх, үгийн сан, нэгтгэсэн эх буцахгүй. Локал хавтасны зураг байхгүй бол жагсаалтын coverUrl null болно. Эх файл болон DB мөрд өөрчлөлт оруулаагүй.
- ЭЕШ-ийн 80 минут бол сургалтын тохиргоо. 67 дэд асуулт, 100 оноотой одоогийн материалд тохируулсан. Албан шалгалт гэж ашиглахгүй. Хариултын түлхүүр client дээр байгаа тул дүнг гэрчилгээ олгоход ашиглахгүй. Хугацаа нь төхөөрөмжийн цагаар явна.
- Өмнөх ce:esh:2026-a түлхүүрийг хэвээр хадгалсан. Эзэмшигчийг мэдэхгүй учир хэрэглэгчийн шинэ түлхүүрт автоматаар хуулсангүй. Вэб ба Flutter оролдлогыг төхөөрөмж дотроо тусдаа хадгална.
- Flutter-ийн давтлага нь хадгалсан үгсийг API-аас ачаалж, интервалаа төхөөрөмжид хадгална. Сургалтын материалтай ЭЕШ дэлгэц локал asset уншина. PWA manifest нэмсэн ч offline web cache бүрэн хийгдээгүй.

## ЭЕШ материал оруулах

БҮТ-ийн https://www.eec.mn/tasks болон https://www.eec.mn/materials санг шалгасан. 2024–2026 оны A–D нийт 12 хувилбарын бүрэн эх, ашиглах эрх, хариултын түлхүүрийг хамтад нь баталгаажуулаагүй. Баталгаатай гэж үзэж оруулсан хувилбар 0.

backend дотроос node prisma/seed-esh.cjs papers.json ажиллуулахад зөвхөн бүтэц шалгана. JSON массивын нэг бичлэгт year (2024–2026), variant (A–D латин үсэг), source, keySource (БҮТ-ийн HTTPS холбоос), rightsRef (зөвшөөрлийн баримтын дугаар), questions шаардлагатай. Асуулт бүр id, prompt, сонголтын options [{key,text}], answer, points, explanationMn болон шаардлагатай бол passage талбартай. Бодит баримт, түлхүүр, бүрэн байдлыг редактор заавал нягтална. Скрипт баримтын хүчинтэй эсэхийг батлахгүй.

Шинэ migration болон Prisma Client үүсгэсний дараа баталгаажсан файлыг --apply сонголтоор нэг transaction дотор INSERT хийнэ. Давхардсан хувилбар дээр rollback хийнэ. Энэ удаа migration, import ажиллуулаагүй. Шинэ хүснэгтийг frontend/mobile руу холбох API үлдсэн.

Сургалтын материалыг дахин гаргахад root-оос node mobile/tool/export-esh.cjs ажиллана. npm test -w frontend нь asset-ийн бүтцийг харьцуулна.

## Нэвтэрсэн UI шалгалт
Дэлгэцийн шалгалт, орчны цэвэрлэгээ, үлдсэн хамрах хүрээг TASKS.md-д тэмдэглэв. Дотоод загварын файл frontend/src/app/interior.css. Анхдагч багц үүсгэхдээ зэрэг ирэх хүсэлтэд createMany ба skipDuplicates ашигладаг болов.

## 2026 English papers and level evidence
B/C/D link to the official EEC materials catalogue files. Web answers stay in the current browser per user and paper. No verified keys or republication permission established. No grading or question import. Flutter opens the source PDFs.
Learning level uses completed unlocked placement results. Require 3/4 grammar, 2/3 vocabulary and 1/1 reading per successive band. This is a product threshold with limited reading evidence and no speaking, writing or listening assessment. No automatic downgrade.

## B/C/D web follow-up
PDF.js renders question regions on demand. No third-party PDF is committed. Each variant has 47 multiple-choice and 20 numbered responses. The key registry is intentionally empty pending verification. Automated checks: node frontend/paper-score.test.cjs. The scoring weights follow A for 17–18 (3 points each, despite the printed 3x2 for two questions), pending official confirmation.

## B/C/D text revision
Replaced the previous PDF viewer and empty key registry. The three JSON files contain text and editorial solutions, not verified official keys. The shared 2026 scoring code assigns 80+20 points. Review cautions before interpreting results, especially C17. No Flutter changes for this revision.

## Online class payments
Existing paid invoice verified via merchant API. Local BACKEND_PUBLIC_URL points to localhost. External callbacks require a reachable HTTPS backend. Delayed VIP record observed, cause unconfirmed.
The local production profile now uses https://colorenglish.mn/api. Public GET and POST without identifiers returned ok=false. No deployment or live payment was made. Development remains on localhost to avoid routing local invoices to a different database.
