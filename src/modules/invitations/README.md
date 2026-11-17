# Invitations module

وحدة إدارة الدعوة تحت `/api`، ومقسمة إلى `routes → validation → controller → service → DatabaseRepository`.

تسمح للمستخدم بجلب الدعوة المرتبطة بمناسبته، وإنشاء الدعوة عند عدم وجودها، ونشرها أو إلغاء نشرها أو حذفها. يضمن MongoDB وجود دعوة واحدة لكل Event، ويُولد backend slug عام عشوائيًا بطول 12 حرفًا. `ownerId` لا يأتي من Body؛ كل عمليات المالك تتحقق من المستخدم المستخرج من JWT.

المسارات الأساسية هي `GET/PUT/DELETE /api/events/:eventId/invitation` و`PATCH /api/invitations/:invitationId/publish` و`PATCH /api/invitations/:invitationId/unpublish`. هناك أيضًا `GET /api/public/invitations/:publicSlug` لجلب الدعوة المنشورة المناسبة لصفحة عامة. الحقول المسترجعة تطابق Flutter: `id`, `eventId`, `ownerId`, `publicSlug`, `isPublished`, `templateId`, `createdAt`, و`updatedAt`.

يُنسخ `templateId` إلى الدعوة عند إنشائها. تحديث قالب المناسبة لاحقًا لا يغير snapshot الموجود في Invitation تلقائيًا، كما يحدث في مستودع Firebase الحالي؛ موديل Event يظل مصدر القالب الذي تعرضه شاشة تفاصيل المناسبة. نشر الدعوة يحدّث `isPublished` فقط ولا يغيّر `Event.status`. حذف المناسبة من Events API يزيل الدعوة المرتبطة بها.
