# ColorEnglish · feature/colorenglish-readiness

## Гүйцэтгэсэн

- [x] Анхны git status шалгаж, master дээрх өөрчлөлтийг хадгалсан салбар үүсгэв.
- [x] CORS, түр эрх, session сэргээх, түгжээтэй бүлгийн хамгаалалт, Nest build зам засав.
- [x] Safe area, viewport, skeleton, тоглоомын цэсний swipe, manifest нэмэв.
- [x] ЭЕШ 2026 А сургалтын горимд хугацаа, түр хадгалалт, сэргээх, оноо, алдсан ба алгассан хариултын шүүлтүүр нэмэв.
- [x] Flutter дээр унших, үг хадгалах, зайтай давтах, эрэмбэ, ЭЕШ дэлгэц нэмэв.
- [x] EshPaper migration болон импортын шалгалт бэлдэв.

## QA

| Шалгалт | Үр дүн |
| --- | --- |
| Frontend lint, typecheck | Тэнцсэн |
| Frontend test | Вэбийн ЭЕШ ба Flutter asset тохирсон. UI unit suite байхгүй |
| Next production build | Амжилттай, 53 static page. Browserslist шинэчлэх анхааруулгатай |
| Nest build | dist/main.js үүссэн, локал API ассан |
| Backend Jest | 3 suite, 7 тест тэнцсэн |
| Prisma validate | Schema хүчинтэй. Migration болон DB insert туршаагүй |
| Flutter analyze, flutter test | Алдаагүй, 60 тест тэнцсэн |
| Flutter build apk | Хоёр удаа бүтэлгүйтэв. Gradle 9.5.0, JDK 17, loopback SocketException Invalid argument: connect. IPv4 болон gradlew help --no-daemon мөн бүтэлгүйтсэн |
| Edge 320x800, 1366x800 | /, /login, /rule, /reading, /listening, /leaderboard, /online, /esh/2026-a зочны хувилбар. ЭЕШ нэвтрэх рүү шилжсэн. Унших зургийн 404 зассаны дараа /reading, /login, /rule дахин шалгасан. Mobile цэс нээж Escape-аар хаасан |

## Дуусаагүй

- [ ] Бүх хуудасны нэгдсэн дизайн, accessibility, Core Web Vitals, offline web, responsive завсрын хэмжээнүүд.
- [ ] Dashboard, XP, achievement, personalized path болон skill бүрийн ахицын нэгдсэн шалгалт.
- [ ] Flutter listening, placement test одоогоор Удахгүй. Writing, speaking, вебийн бусад боломж, серверийн sync, iOS/Android төхөөрөмжийн тест.
- [ ] ЭЕШ-ийн 12 хувилбарын эх, түлхүүр, ашиглах эрх, DB API, серверийн цаг ба үнэлгээ.
- [ ] Нэвтэрсэн хэрэглэгчийн end-to-end, төлбөр, онлайн анги, админ, серверийн ачаалал, аюулгүй байдлын иж бүрэн шалгалт.
- [ ] APK build орчны доголдол. iOS build ажиллуулаагүй.

## UI/UX шинэчлэл

- [x] Вэб нүүрэнд ЭЕШ шууд холбоос, өнгөөр ялгасан интерактив жишээ, бодит мэдээллийн мөр. Тогтмол 3/4 үзүүлэлтийг хасав.
- [x] Самбарын дүрмийн ахиц, идэвхтэй өдрүүд, тоглолтын тоо, түвшний зам. Тусдаа схемийн суралцагчаар нэвтэрч, эхний хичээл үзэхийн өмнө болон дараа шалгасан.
- [x] ЭЕШ жагсаалтад хэсэг бүрийн асуултын тоо, хугацаа, горимын тайлбар. Сорилд явцын мөр, томруулсан товчлуурууд.
- [x] Flutter Дасгал, Сурах зам, ЭЕШ, нийтлэг гарчиг, карт, өнгө. ЭЕШ-ийн 320px тест light/dark хоёр горимд тэнцсэн.
- [x] Edge 320/768/1366 дээр нүүр, ЭЕШ, дүрэм, нэвтрэх хуудсыг шалгасан. 375/1024 дээр reduced motion тохиргоотой нүүрээс ЭЕШ нээж нэвтрэх хуудас руу шилжсэн.
- [ ] Бодит утас болон өгөгдөл шаардсан дэлгэрэнгүй төлөвүүдийн QA.

## Дотоод хуудас ба нэвтэрсэн самбар

- [x] Суралцагч, админы тусдаа тестийн бүртгэлээр Edge дээр нэвтэрсэн. Түр PostgreSQL схем, тусдаа API ашиглаж, дараа нь цэвэрлэв.
- [x] Самбарыг 320, 375, 768, 1024, 1366 пикселд хэмжиж, 320 дээрх 72px халилтыг арилгав. Бүх 6 хэсгийг дэлгэж шалгав.
- [x] Самбар → A1 → самбар. Үзсэн хичээл 1/15, идэвхтэй өдөр 1, үргэлжлүүлэх товч гарсан. Тэнцсэн тоо нэмэгдээгүй.
- [x] Самбар → ЭЕШ → хугацаатай сорил → сонголт → refresh → дуусгах → давтах.
- [x] Суралцагчийн болон админ үндсэн замуудыг 320, 1366 өргөнд шалгав. Зарим хуучин админ зам автоматаар шилждэг. Төлбөрийн багц зэрэг үүсэхэд гарсан 500 засагдаж үнийн хуудас дахин нээгдсэн.
- [x] Frontend lint, typecheck, asset test, тусдаа хуулбарын production build, Nest build, 7 Jest тест.
- [ ] Бодит төлбөр, олон тоглогч, амьд анги, өгүүллэг болон клипийн дэлгэрэнгүй төлөвүүдийг бүрэн шалгаагүй. Flutter энэ шатанд өөрчлөөгүй.

## 2026 B/C/D and learning levels
- [x] Verify three EEC PDFs, expose web and Flutter links and web answer sheets. Check public /esh at 320 and 1366 px.
- [x] Add skill gaps and promotion notifications. Verify unpaid exclusion and repeated promotion in rolled-back PostgreSQL test.
- [ ] Verify keys and reuse rights before importing and grading. Test authenticated web flow with running API and real devices.

- [x] Render B/C/D question excerpts from hash-checked EEC sources and retain 67 individual selections. Test score weights with isolated fixtures.
- [ ] Obtain official B/C/D keys before enabling live scores.

## 2026 English text practice (supersedes PDF-only plan)
- [x] B/C/D text tasks, explanations, non-official practice scores, timed review, previous selection migration.
- [x] Test all four exams with node frontend/paper-score.test.cjs.
- [ ] Compare with official keys if published. Verify republication rights before deployment.

- [x] Online class callback identifiers, independent VIP retries, room refresh and rollback integration test.
- [ ] Verify external QPay delivery on public HTTPS environment.
- [x] Verify HTTPS callback URL generation, public route reachability, and isolated automatic VIP grant before room visit.
