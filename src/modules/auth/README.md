# Auth module

وحدة المصادقة في Moments، مركبة تحت `/api/auth`، ومقسّمة بنفس نمط `routes → controller → service → repository`.

- `auth.routes.js`: يجمع المسارات تحت أقسام Public وProtected وAdmin only، ويربط كل مسار بالتحقق وتحديد معدل الطلبات.
- `auth.validation.js`: مخططات Joi الخاصة بمدخلات التسجيل والدخول وكلمات المرور وتغيير الدور.
- `auth.controller.js`: يتعامل مع Express والـHTTP response فقط، ثم يستدعي الخدمة.
- `auth.service.js`: منطق الحسابات والجلسات وكلمات المرور والبريد وتغيير الدور.
- `DatabaseRepository`: طبقة الاستعلام والتحديث المشتركة المستخدمة من الخدمة.

التسجيل عام لأنه مطلوب في شاشة تسجيل Moments، ويُنشئ حسابًا بدور `user`؛ لم ننقل حقول `Doctor` من المثال القديم لأنها تخص مشروع العيادة. يوجد مسار Admin لتغيير دور مستخدم آخر. لا يمكن للمدير تغيير دوره بنفسه.

تسجيل الخروج في JWT stateless يتم بحذف الرمز من العميل، لذلك لا يوجد logout endpoint. تطبيق Flutter لم يتحول بعد من Firebase Auth إلى هذه المسارات.
