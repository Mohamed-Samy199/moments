# Events module

وحدة إدارة المناسبات تحت `/api/events`، ومقسّمة `routes → validation → controller → service → DatabaseRepository`.

تدعم إنشاء المناسبة وعرض قائمة المالك مع الفلاتر والترقيم والبحث، وجلب مناسبة واحدة وتعديلها وحذفها. كل المسارات محمية بـJWT، والمالك يؤخذ من التوكن وليس من Body. تطابق الحقول وقيودها نموذج Flutter الحالي، وتاريخ المناسبة `YYYY-MM-DD` يخزن عند 12:00 UTC ويعاد كنص تاريخ فقط. عند جمع القائمة كاملة يجب على REST client متابعة pagination.

رفع صورة الغلاف متاح عبر `POST /api/events/:eventId/cover` كـmultipart field باسم `coverImage`. تُرفع الصورة إلى Cloudinary ويُحدّث `coverImagePath` آليًا. حذف المناسبة دائم، ويحذف المناسبة والدعوة المرتبطة بها وغلاف Cloudinary وملفات الألبوم وسجلات Media التابعة إن وجدت. إذا تعذر تنظيف ملفات Cloudinary، يحتفظ الخادم بسجلات المناسبة ليتيح إعادة المحاولة.
