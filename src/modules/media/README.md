# Media module

وحدة ألبوم المناسبة تحت `/api`، ومقسّمة `routes → validation → controller → service → DatabaseRepository`.

توفّر `GET /api/events/:eventId/media` لعرض ألبوم المالك مرتبًا من الأحدث إلى الأقدم، و`POST /api/events/:eventId/media` لرفع ملف جديد، و`DELETE /api/media/:mediaId` لحذف عنصر. جميعها محمية بـJWT؛ `ownerId` يؤخذ من التوكن، ويتأكد الخادم من ملكية المناسبة والعنصر قبل القراءة أو الرفع أو الحذف.

حد الألبوم 10 عناصر لكل مناسبة ويُحجز مكانه ذريًا في وثيقة Event حتى لا تتجاوز الطلبات المتزامنة الحد. يقبل الرفع صورة أو فيديو من الأنواع المسموحة، عبر multipart field اسمه `file`، والحد الافتراضي 10 MB للملف. Cloudinary مطلوب للرفع والحذف. الواجهة الحالية ترفع الصور فقط؛ الفيديو متاح في عقد الباك إند تحضيرًا إذا أضيف رفع الفيديو للواجهة لاحقًا.

الاستجابة متوافقة مع Flutter `MediaItem`: `id`, `eventId`, `ownerId`, `storagePath`, `mediaType`, `originalFileName`, `uploadedAt`, `fileSize`, و`downloadUrl`. `fileSize` بوحدة البايت. `storagePath` هو Cloudinary public ID وليس مسارًا محليًا؛ استخدم `downloadUrl` لعرض الملف. يخزن الموديل Cloudinary ID داخليًا للحذف ولا يعيده للعميل.

حذف المناسبة من Events API يحذف سجلات Media وملفات Cloudinary المرتبطة بالغلاف والألبوم، بالإضافة إلى الدعوة. إذا تعذر حذف ملف من Cloudinary، يعيد الخادم 503 مع الإبقاء على سجلات قاعدة البيانات لكي يمكن إعادة المحاولة؛ بعض الملفات التي حُذفت بالفعل ستُقبل كـ`not found` في المحاولة التالية.
