# Moments Backend | لحظات

باك إند REST لتطبيق Flutter **Moments**. يحتوي على وحدات **Auth وEvents وInvitations وMedia/Gallery**، مبنية باستخدام Node.js (ES Modules)، Express، MongoDB/Mongoose، JWT، Joi، Multer وCloudinary.

هذا المستودع يجهز الـbackend فقط؛ لم أعدّل ملفات Flutter أو أزلت Firebase منها. يوضح هذا الدليل المسارات والعقود الحالية وما يحتاج مطور Flutter إلى تغييره عند ربط التطبيق.

## أهم النقاط لمطور Flutter

- صلاحية Access Token الافتراضية **24 ساعة كاملة** (`JWT_EXPIRES_IN=1d`).
- خزّن `accessToken` بأمان على الجهاز وأرسله للمسارات المحمية في Header باسم `Authorization: Bearer <accessToken>`.
- لا يوجد Refresh Token أو endpoint لتسجيل الخروج. تسجيل الخروج يعني مسح الرمز محليًا. إذا انتهت صلاحيته أو أُبطل، يرجع الخادم `401` ويحتاج المستخدم إلى تسجيل الدخول مجددًا.
- عند فتح التطبيق، استعد الرمز المحفوظ ثم تحقق من الجلسة عن طريق `GET /api/auth/me`.
- كل معرفات MongoDB التي يعيدها الباك إند نصوص ObjectId. لا تستخدم Firebase UID أو Firestore document ID القديم كمعرف Event أو Invitation أو Media.
- لا ترسل `ownerId` في Body أو Query. يستخرجه الخادم من JWT ويتحقق من ملكية المورد.
- REST لا يرسل Firebase Streams حية؛ بعد الإنشاء أو التعديل أو الحذف حدّث بيانات الشاشة بطلب GET، أو أضف polling إذا احتجت تحديثًا دوريًا.

## الاتصال بالـAPI

جميع المسارات موضحة أدناه كاملة وتبدأ بـ`/api`. عنوان التطوير الافتراضي هو `http://localhost:4000`.

| بيئة Flutter | عنوان محلي شائع |
|---|---|
| Flutter Web على نفس الكمبيوتر | `http://localhost:4000` |
| Android Emulator | `http://10.0.2.2:4000` |
| iOS Simulator | `http://localhost:4000` |
| هاتف حقيقي | `http://<LAN-IP-of-your-computer>:4000` |
| Production | عنوان HTTPS المنشور للـAPI |

عرّف `API_BASE_URL` حسب بيئة التشغيل في Flutter. أضف Origin الخاص بواجهة الويب إلى `CLIENT_URL` في ملف backend `.env`. استخدم HTTPS في الإنتاج. عند اختبار هاتف حقيقي، اجعل الهاتف والكمبيوتر على الشبكة نفسها واستخدم عنوان الكمبيوتر المحلي.

طلبات JSON ترسل `Content-Type: application/json`. طلبات رفع الملفات ترسل `multipart/form-data`; اترك مكتبة HTTP في Flutter تضبط قيمة الـboundary تلقائيًا، ولا تكتبها يدويًا.

## شكل الاستجابات والأخطاء

كل استجابة ناجحة لها envelope موحد:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Events fetched successfully.",
  "data": {}
}
```

البيانات الفعلية داخل `data`؛ أمثلة: `data.user`, `data.event`, `data.events`, `data.invitation`, أو `data.media`.

الأخطاء ترجع `success: false` و`message`، وقد تحتوي `details` عند فشل validation:

```json
{
  "success": false,
  "message": "Request validation failed.",
  "details": []
}
```

حوّل أخطاء HTTP إلى رسائل مناسبة في Flutter، ولا تعتمد على Firebase exceptions بعد استبدال repositories. معاني الحالات الشائعة:

| Status | المعنى |
|---|---|
| `400` | مدخلات غير صحيحة أو JSON غير صالح |
| `401` | بيانات دخول غير صحيحة، أو JWT مفقود/منتهي/مبطل |
| `403` | صلاحية غير كافية، مثل استخدام endpoint خاص بالـAdmin من حساب user |
| `404` | المورد غير موجود أو لا يملكه المستخدم الحالي |
| `409` | بريد مكرر، تعارض تعديل، أو امتلاء معرض المناسبة |
| `413` | حجم الملف أكبر من الحد |
| `415` | نوع الملف غير مدعوم |
| `503` | Cloudinary أو SMTP غير مهيأ أو تعذر تنفيذ عملية التخزين |

## Auth API

كل المسارات تحت `/api/auth`:

| Method | Path | الحماية | الاستخدام |
|---|---|---|---|
| `POST` | `/api/auth/register` | عام | إنشاء حساب بدور `user` |
| `POST` | `/api/auth/login` | عام | تسجيل الدخول |
| `GET` | `/api/auth/me` | Bearer JWT | جلب الحساب الحالي واستعادة الجلسة |
| `PATCH` | `/api/auth/change-password` | Bearer JWT | تغيير كلمة المرور |
| `POST` | `/api/auth/forgot-password` | عام | بدء استعادة كلمة المرور؛ يحتاج SMTP |
| `POST` | `/api/auth/reset-password/:token` | عام | تعيين كلمة مرور من رابط البريد |
| `PATCH` | `/api/auth/users/:userId/role` | Admin JWT | تغيير دور مستخدم آخر |

### التسجيل وتسجيل الدخول

`POST /api/auth/register` يقبل:

```json
{
  "displayName": "Test User",
  "email": "user@example.com",
  "password": "secret123"
}
```

`POST /api/auth/login` يقبل:

```json
{
  "email": "user@example.com",
  "password": "secret123"
}
```

التسجيل يرجع `201`، والدخول يرجع `200`. كلاهما يعيدان داخل `data`:

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "uid": "507f1f77bcf86cd799439011",
    "displayName": "Test User",
    "email": "user@example.com",
    "role": "user"
  },
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": "1d"
}
```

`user.uid` و`user.id` نفس MongoDB ID، ويمكن استخدام `uid` لتوافق واجهة `AppUser` القديمة؛ لا تخلطهما مع Firebase UID. لا ترسل `role` مع التسجيل؛ كل تسجيل عام يبدأ بدور `user`.

### الجلسة وكلمة المرور

- خزّن JWT في secure storage، وأرفقه بكل طلب محمي.
- عند تشغيل التطبيق، إن وُجد رمز محفوظ، اطلب `GET /api/auth/me`. نجاح الطلب يعيد `data.user`; `401` يعني مسح الرمز وإظهار تسجيل الدخول.
- لا يوجد endpoint لـlogout أو refresh؛ الخروج محلي. مدة الرمز يوم واحد. بعد انتهائها سجّل الدخول من جديد.
- `PATCH /api/auth/change-password` يقبل `currentPassword`, `newPassword`, `newPasswordConfirm`. عند النجاح يعيد جلسة جديدة وAccess Token جديدًا، ويبطل الرمز القديم.
- `POST /api/auth/forgot-password` يقبل `{ "email": "user@example.com" }`. عند النجاح يرسل رابطًا بالبريد إذا كان SMTP مهيأ.
- `POST /api/auth/reset-password/:token` يقبل `{ "password": "...", "confirmPassword": "..." }`. رمز الاستعادة صالح لمرة واحدة لمدة 15 دقيقة.
- شاشة Flutter الحالية لا تتضمن صفحة إدخال رمز reset وإكمال التعيين؛ يلزم إضافتها إذا أردتم تدفق الاستعادة من التطبيق.
- التسجيل العام لا ينشئ Admin. مسار تغيير الدور خاص بمدير موجود، ولا يستطيع المدير تغيير دوره بنفسه.
- `PATCH /api/auth/me` يقبل `{ "displayName": "..." }` فقط ويرجع `data.user` المحدث. البريد هو معرّف تسجيل الدخول ولا يتغير من هذا المسار.
- `DELETE /api/auth/me` يقبل `{ "password": "..." }` للتأكيد (محدود المعدل مثل باقي فحوص كلمات المرور؛ كلمة خاطئة ترجع `401` ولا تحذف شيئًا). عند النجاح يحذف الخادم حساب المستخدم وكل مناسباته ودعواته ووسائطه وردود RSVP التابعة له، ويحاول حذف ملفات Cloudinary (الأغلفة والوسائط) بأفضل جهد ممكن دون أن يمنع فشل التخزين إتمام الحذف. الاستجابة داخل `data`: `deleted`, `deletedEvents`, `deletedInvitations`, `deletedMedia`, `deletedRsvps`, و`cloudinary: { attempted, failed }`. بعدها يصبح التوكن الحالي غير صالح لأن الحساب لم يعد موجودًا؛ امسح الجلسة محليًا في Flutter.

## Events API

كل مسارات Events تتطلب Bearer JWT. الـowner يؤخذ من التوكن. **صاحب المناسبة فقط** يستطيع قراءتها أو تعديلها أو حذفها؛ دور Admin لا يتجاوز فحص الملكية في Events API.

| Method | Path | الاستخدام |
|---|---|---|
| `POST` | `/api/events` | إنشاء مناسبة |
| `GET` | `/api/events` | قائمة المالك مع الفلاتر والصفحات |
| `GET` | `/api/events/:eventId` | جلب مناسبة واحدة |
| `PATCH` | `/api/events/:eventId` | تعديل جزئي |
| `POST` | `/api/events/:eventId/cover` | رفع/استبدال صورة الغلاف |
| `DELETE` | `/api/events/:eventId` | حذف المناسبة وكل بياناتها التابعة |

### إنشاء Event

```json
{
  "title": "Wedding of Ahmed and Mona",
  "eventType": "wedding",
  "eventDate": "2026-12-15",
  "eventTime": "19:30",
  "hostNames": "Ahmed and Mona",
  "description": "We are happy to celebrate with you.",
  "venueName": "Orchid Hall",
  "venueAddress": "Cairo, Egypt",
  "mapsUrl": "https://maps.google.com/",
  "coverImagePath": null,
  "templateId": "elegant_romantic",
  "status": "draft"
}
```

`title` و`eventDate` مطلوبان. التاريخ يقبل `YYYY-MM-DD` فقط ويرجع بنفس الصيغة كنص؛ حوّله في Flutter كتاريخ يوم محلي لتجنب تحريك اليوم بسبب UTC. الوقت اختياري `HH:mm` بنظام 24 ساعة. إذا كان `eventType` هو `custom` أرسل `customEventType`. أنواع المناسبات: `birthday`, `engagement`, `wedding`, `anniversary`, `graduation`, `babyShower`, `familyGathering`, `custom`. معرّفات القوالب: `elegant_romantic`, `minimal_modern`, `birthday_celebration`.

لا ترسل `id` أو `ownerId` مع الإنشاء. خذ `data.event.id` الذي يرجع من الخادم، واستخدمه لكل طلب لاحق للمناسبة.

### القائمة والبحث

مثال:

```http
GET /api/events?period=upcoming&eventType=wedding&status=draft&page=1&limit=100&timezoneOffsetMinutes=-120
Authorization: Bearer <accessToken>
```

Query اختياري: `eventType`, `status`, `period=all|upcoming|past`, `search`, `fromDate`, `toDate`, `timezoneOffsetMinutes`, `page`, `limit`. الصفحات تبدأ من 1، والحد الافتراضي والأقصى 100 نتيجة. الاستجابة تحتوي `data.events` و`data.pagination`؛ اجلب الصفحات التالية إذا كان `totalPages` أكبر من صفحة واحدة. أرسل `DateTime.timeZoneOffset.inMinutes` إلى `timezoneOffsetMinutes` لتحديد upcoming/past حسب اليوم المحلي. يدعم البحث أسماء الأنواع الإنجليزية والتسميات العربية الظاهرة في التطبيق.

### تعديل الغلاف والحذف

رفع الغلاف endpoint مستقل عن JSON:

```text
POST /api/events/:eventId/cover
Header: Authorization: Bearer <accessToken>
Body: multipart/form-data, file field = coverImage
```

الخادم يرفع صورة الغلاف إلى Cloudinary ويرجع Event مع `coverImagePath` كرابط HTTPS. أنواع الغلاف المقبولة JPEG/PNG/WebP/AVIF، والحد الافتراضي 10 MB. لا ترفع الغلاف إلى FirebaseStorage بعد الانتقال؛ أضف رفع multipart إلى REST repository، سواء عند إنشاء Event أو تعديله.

حذف Event متاح للمالك فقط. يحذف الخادم المناسبة والدعوة المرتبطة بها إن وجدت، ووسائط المعرض والغلاف وملفات Cloudinary التابعة. إذا تعذر تنظيف Cloudinary يرجع `503` مع الحفاظ على سجلات MongoDB لإمكانية إعادة المحاولة.

## Invitations API

عمليات المالك محمية بـJWT؛ endpoint الصفحة العامة لا يحتاج تسجيل دخول:

| Method | Path | الاستخدام |
|---|---|---|
| `GET` | `/api/events/:eventId/invitation` | جلب دعوة المناسبة أو `null` |
| `PUT` | `/api/events/:eventId/invitation` | إنشاء الدعوة إذا لم توجد أو إرجاع الموجودة |
| `DELETE` | `/api/events/:eventId/invitation` | حذف الدعوة فقط |
| `PATCH` | `/api/invitations/:invitationId/publish` | نشر الدعوة |
| `PATCH` | `/api/invitations/:invitationId/unpublish` | إلغاء نشرها |
| `GET` | `/api/public/invitations/:publicSlug` | جلب دعوة منشورة للزوار |
| `POST` | `/api/public/invitations/:publicSlug/rsvps` | تسجيل رد ضيف (RSVP) على دعوة منشورة |
| `GET` | `/api/events/:eventId/rsvps` | جلب ردود ضيوف المناسبة للمالك مع ملخص |

`PUT` يقبل Body اختياريًا مثل `{ "templateId": "elegant_romantic" }`. عند عدم إرسال القالب، ينسخ الخادم `Event.templateId`. ينشئ دعوة واحدة لكل Event بحالة `isPublished=false` و`publicSlug` عشوائي ينشئه الخادم. خذ `publicSlug` من `data.invitation.publicSlug` ولا تولده في Flutter. الطلب يرجع `201` عند الإنشاء أو `200` إذا كانت الدعوة موجودة.

حقول Invitation هي `id`, `eventId`, `ownerId`, `publicSlug`, `isPublished`, `templateId`, `createdAt`, و`updatedAt`. نشر الدعوة يغير `isPublished` فقط ولا يغير `Event.status`. القالب الموجود لا يتزامن تلقائيًا إذا تغير قالب Event لاحقًا.

لصفحة الرابط العام، Flutter/الموقع يستخدم الرابط مثل:

```text
https://moments.app/invitation/<publicSlug>
```

الصفحة تستخرج الـslug ثم تطلب `GET /api/public/invitations/:publicSlug`. المسار العام يرجع `data.invitation` و`data.event`، ولا يعرض دعوة غير منشورة؛ يعيد بيانات JSON فقط. توجد أيضًا صفحة HTML جاهزة على نفس الخادم في `GET /i/:publicSlug` تعرض الدعوة المنشورة مع نموذج تأكيد حضور.

### ردود الضيوف (RSVP)

`POST /api/public/invitations/:publicSlug/rsvps` عام من دون تسجيل دخول (محدود المعدل لكل IP) ويعمل فقط مع دعوة منشورة؛ غير المنشورة أو غير الموجودة ترجع `404`. يقبل JSON:

```json
{
  "guestName": "Ahmed",
  "status": "attending",
  "guestsCount": 2,
  "phone": "+201012345678",
  "message": "Mabrook!"
}
```

`guestName` مطلوب (حتى 100 حرف). `status` اختياري: `attending` (الافتراضي) أو `maybe` أو `declined`. `guestsCount` اختياري من 1 إلى 20 (الافتراضي 1، ويُحفظ 1 عند `declined`). `phone` و`message` اختياريان. النجاح يرجع `201` مع `data.rsvp` من دون `ownerId`. نموذج صفحة `/i/:publicSlug` يرسل نفس المسار بصيغة form ويتلقى صفحة شكر HTML بدل JSON.

`GET /api/events/:eventId/rsvps` للمالك فقط ويرجع `data.rsvps` من الأحدث إلى الأقدم (حقولها: `id`, `invitationId`, `eventId`, `ownerId`, `guestName`, `status`, `guestsCount`, `phone`, `message`, `createdAt`, `updatedAt`) مع `data.summary`: ‏`total`, `attending`, `declined`, `maybe`, و`attendingGuests` (مجموع `guestsCount` للحاضرين فقط). حذف الدعوة أو المناسبة أو الحساب يحذف ردود RSVP التابعة.

## Media / Gallery API

كل المسارات محمية بـBearer JWT، والخادم يتحقق من ملكية المناسبة أو الوسيط:

| Method | Path | الاستخدام |
|---|---|---|
| `GET` | `/api/events/:eventId/media` | جلب ألبوم المناسبة من الأحدث إلى الأقدم |
| `POST` | `/api/events/:eventId/media` | رفع صورة أو فيديو |
| `DELETE` | `/api/media/:mediaId` | حذف عنصر من الألبوم |

رفع الملف يستخدم `multipart/form-data`:

```text
POST /api/events/:eventId/media
Authorization: Bearer <accessToken>
file: <binary file>
mediaType: image أو video (اختياري، ويجب أن يطابق MIME إذا أُرسل)
```

اسم file field هو `file`. الصور المقبولة JPEG/PNG/WebP/AVIF/GIF/HEIC/HEIF، والفيديو MP4/QuickTime/WebM. الحد الافتراضي `MAX_MEDIA_SIZE_MB=10` (10 MB لكل ملف). Cloudinary مطلوب لرفع الملفات وحذفها.

حد المعرض 10 عناصر لكل مناسبة، والـbackend يحجز المساحة ذريًا حتى لا تتجاوز الطلبات المتزامنة الحد. القائمة ترجع `data.media`, `data.count`, و`data.maxItems`؛ لا تحتاج pagination بسبب الحد الأقصى. كل عنصر يرجع حقول Flutter `MediaItem`: `id`, `eventId`, `ownerId`, `storagePath`, `mediaType`, `originalFileName`, `uploadedAt`, `fileSize`, و`downloadUrl`. `fileSize` بالبايت. `storagePath` هو Cloudinary public ID وليس مسار جهاز؛ استخدم `downloadUrl` للعرض، ولا تستدعِ endpoint مستقلًا للحصول على رابط.

الواجهة الحالية ترفع الصور فقط، بينما backend جاهز للصور والفيديو. مكوّن المعرض الحالي يعرض الملفات كصور؛ يلزم إضافة اختيار/عرض فيديو قبل تفعيل رفع الفيديو في Flutter.

## Packages

لا يوجد أي backend للباقات أو الفوترة حاليًا: لا endpoints ولا models ولا تكامل دفع أو اشتراكات في هذا المستودع. أي شاشة Packages في Flutter ليس لها مقابل خادمي بعد، وبناؤها يحتاج قرار منتج أولًا (مزود الدفع، حدود الباقات، وكيف تُفرض الحدود على Events/Media) قبل كتابة الكود.

## ما الذي يجب أن يغيّره مطور Flutter؟

1. أضف `API_BASE_URL` وعميل HTTP مركزيًا (مثل Dio أو package:http). العميل يضيف `Authorization` عند وجود جلسة، ويفك envelope من `data`، ويحوّل رسائل وأكواد backend إلى أخطاء التطبيق.
2. في `service_locator.dart` استبدل تدريجيًا `FirebaseAuthRepository`, `FirebaseEventRepository`, `FirebaseInvitationRepository`, و`FirebaseMediaRepository` بمستودعات REST. أبقِ `InMemory*` لوضع demo إن كان مطلوبًا.
3. نفّذ Auth أولًا: register/login، تخزين آمن للـJWT، استعادة الجلسة عبر `/api/auth/me`، مسح الرمز محليًا عند logout أو `401`. لا تتوقع `authStateChanges()` من الخادم.
4. نفّذ Events: استخدم Mongo `id` بدل Firestore IDs، وادعم pagination والـquery filters. بعد mutations أعد جلب القائمة/التفاصيل. بدّل رفع الغلاف المباشر إلى FirebaseStorage بـmultipart `coverImage`.
5. نفّذ Invitations: جلب/ensure الدعوة حسب eventId، واستخدم الـslug الذي ينشئه backend؛ استدعِ publish/unpublish، وأضف route للصفحة العامة إن كان التطبيق سيعرضها.
6. نفّذ Media: استبدل FirebaseStorage وFirestore بالرفع multipart `file`، واعرض `downloadUrl`، واحذف بـmediaId. استبدل stream بجلب أولي وتحديث بعد upload/delete أو polling عند الحاجة.
7. أزل أي اعتماد مباشر متبقٍ على Firebase من `EventEditorPage` وغيره بعد اكتمال التبديل، وحدّث معالجة الأخطاء التي ما زالت تتوقع FirebaseException.
8. اختبر التسجيل والدخول، إعادة تشغيل التطبيق، انتهاء/إبطال JWT، ownership بـuserين، الترقيم، رفع الغلاف والمعرض، امتلاء حد العشرة، الدعوات المنشورة وغير المنشورة، وفشل/استعادة Cloudinary.

### فروق مهمة عن Firebase الحالي

- Firebase UIDs وFirestore IDs لا تنتقل إلى Mongo تلقائيًا؛ البيانات القديمة تحتاج migration منفصلًا إذا أردتم الاحتفاظ بها. التسجيل الجديد يعطي Mongo ID.
- Flutter repositories الحالية تعتمد streams؛ REST الحالي يعيد snapshots عند الطلب فقط.
- صفحة إدارة الدعوة قد تكون موجودة، لكن route/page للزائر عبر public slug يحتاج إعدادًا في Flutter/موقع الدعوات.
- شاشة Flutter الحالية لا تكمل password reset بعد استلام الرابط؛ تحتاج صفحة/Deep Link تقرأ token وترسل reset endpoint.
- تطبيق Flutter يرفع صور Media حاليًا فقط، حتى لو كان نموذج API يقبل الفيديو.
- تسجيل الخروج محلي، ولا يوجد endpoint refresh. غيّر/استعد كلمة المرور يبطل الرموز السابقة؛ تغيير كلمة المرور يرجع جلسة جديدة.

## التشغيل والإعداد

```bash
cp .env.example .env
npm install
npm run check
npm test
npm run dev
```

Node.js المطلوب `20.13+` وMongoDB متاح على `MONGODB_URI`. اضبط متغيرات Cloudinary عند تجربة الأغلفة أو Media، وSMTP عند تجربة استعادة كلمة المرور. تأكد أن `JWT_EXPIRES_IN=1d` في بيئة التشغيل إن كانت قيمة مخصصة موجودة خارج `.env.example`.

## Postman والملفات

هذه أدلة نصية عادية؛ لا تحتاج Collection للاستيراد. كل طلب موضح بـMethod وPath وHeaders وQuery وBody:

- [دليل Auth API](postman/AUTH_API.txt)
- [دليل Events API](postman/EVENTS_API.txt)
- [دليل Invitations API](postman/INVITATIONS_API.txt)
- [دليل Media API](postman/MEDIA_API.txt)

المجلدات الرئيسية: `src/modules/` للخدمات، `src/models/` لمخططات MongoDB، `src/middlewares/` للـJWT والتحقق والرفع، `src/db/` للاتصال والـrepository المشترك، و`test/` للاختبارات.

`npm test` يشغل اختبارات validation وDTO وHTTP access control من دون الاتصال بقاعدة بيانات أو Cloudinary. لاختبار End-to-End شغّل MongoDB واضبط Cloudinary ثم جرّب الطلبات بأدلة Postman.
