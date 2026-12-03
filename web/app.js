'use strict';
/* TabShark website: landing, sign-up/sign-in (Firebase Auth REST), new-device email code (TabShark OTP Worker),
   account page, support form (Firestore). Public config only. No packet data exists on this site. */
(function () {
  var C = window.TS || {};
  var $ = function (id) { return document.getElementById(id); };
  var LK = 'ts.lang', SK = 'ts.session', DK = 'ts.device';
  var IDT = 'https://identitytoolkit.googleapis.com/v1/accounts:', STS = 'https://securetoken.googleapis.com/v1/token';
  var FSB = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(C.projectId) + '/databases/(default)/documents';
  var D = {
    en: { hero_pill: 'Packet analyzer for Windows and the web', nav_how: 'How to use', how_t: 'How to use TabShark', how_p: 'Two short videos that show how to open a capture and read it. Pick the language you prefer.', how_ar: 'Arabic tutorial', how_en: 'English tutorial', how_priv: 'Videos are for viewing only.', nav_home: 'Home', nav_web: 'Use in browser', nav_out: 'Sign out', aria_lang: 'Language', aria_store: 'Get it from Microsoft', web_line: 'Prefer the web? Use TabShark in your browser.', web_btn: 'Open TabShark on the web', dl_win: 'Direct download for Windows', dl_warn: 'Windows will show a warning because the installer is not code-signed yet. Choose "More info", then "Run anyway".', dl_unix: 'Also for Linux and macOS:', dl_linux: 'Linux (.AppImage)', dl_linux_deb: 'Linux (.deb)', dl_mac_arm: 'macOS (Apple Silicon)', dl_mac_intel: 'macOS (Intel)', dl_mac_note: 'The macOS app is not signed or notarized yet, so the first time you open it, right-click the app and choose Open.', nav_support: 'Support', nav_account: 'Account', hero_title: 'See what is inside your network captures', hero_lead: 'TabShark opens packet capture files and shows you packets, protocols and conversations, fast, on your own computer.', get_store: 'Get it on the Microsoft Store', make_account: 'Create your free account',
      f1_t: 'Private by design', f1_p: 'Your captures are read on your device and never uploaded. The Windows app needs a free TabShark account, which keeps only your details, saved filters and language.', f2_t: 'One free account, app and web', f2_p: 'The Windows app and the web analyzer at tabshark.qd.je/app use the same free account. Sign in with a verified email. Your captures are still read on your device and never uploaded.', f3_t: 'Arabic and English', f3_p: 'A full interface in both languages, including right-to-left.', f4_t: 'Safe sign-in on every device', f4_p: 'A new device must confirm a short code sent to your email before it gets in.',
      au_wb: 'Welcome back', au_wb_s: 'Sign in to your TabShark account.', au_nu: 'Create your free account', au_nu_s: 'It takes a minute. Then open any capture.', au_min: 'At least 8 characters', show: 'Show', hide: 'Hide', au_p1: 'Your captures never leave your device', au_p1d: 'Packets are analysed on your computer. Only your account details are stored.', au_p2: 'Safe on every device', au_p2d: 'A short emailed code confirms each new device.', au_p3: 'Arabic and English', au_p3d: 'A full interface in both languages, including right-to-left.', au_note: 'Only your email, and the saved filters and language you choose to sync, are stored. Packet captures and their contents never leave your device.',
      auth_t: 'Sign in or create an account', email: 'Email', password: 'Password', sign_in: 'Sign in', sign_up: 'Create account', forgot: 'Forgot password?',
      dev_t: 'Confirm this device', dev_p: 'This is a new device. We will email a 6-digit code to confirm it is you.', send_code: 'Send code', resend_code: 'Resend code', code: '6-digit code', verify: 'Verify', sign_out: 'Sign out', acc_page: 'Account and Telegram page',
      acc_t: 'Your account', signed_as: 'Signed in as', send_ver: 'Send verification email', check_again: 'Check again', devices: 'Verified devices', events: 'Recent activity', tickets: 'Your support messages', delete_acc: 'Delete my account',
      nav_contact: 'Contact', contact_t: 'Contact the team', contact_p: 'Write to us. You will get an automatic receipt by email, and we reply as soon as we can. Please do not send packet contents or passwords.', m_contact_sent: 'Sent. A receipt is on its way to your email. We will reply as soon as we can.', e_contact: 'Enter your name, a valid email and a message of at least 5 characters.', e_busy: 'Too many messages today. Please write to the email below.', e_crate: 'Too many messages from you. Try again later.',
      name: 'Name', phone: 'Phone number (optional)', consent: 'I agree to join the TabShark app channel (news and updates). You can change this later.', signup_more: 'To create an account, add your name. A phone number is optional. Then press Create account again.', profile: 'Your details', save: 'Save', revoke: 'Sign out this device', this_device: 'this device',
      ver_send: 'Send the link again', ver_acc: 'Go to my account', m_ver_who: 'The address on this account is', m_ver_nosign: 'Sign in to send a new link.', m_ver_resend: 'Sent again. Check your inbox.', m_ver_notyet: 'Not confirmed yet. Open the link in the email, then press Check again.', rs_in: 'Send again in', sec_s: 's',
      m_saved: 'Saved.', m_revoked: 'Device signed out. It must confirm a code again.', e_name: 'Enter your name.', e_phone: 'Enter a valid phone number, or leave it empty.', e_blocked: 'This account is blocked. Contact support.',
      ev_device_revoked: 'Device signed out', ev_profile_saved: 'Details saved',
      privacy: 'We keep your email, name, optional phone number and your choice about the app channel, saved filters and language, the devices you verified, a short activity log, your support messages, and a security log (event type, time and a shortened network address). Only you can read your details. Messages you send through the contact form are kept for the team. Packet captures never leave your device.',
      sup_t: 'Contact support', sup_p: 'Tell us what happened. Please do not paste packet contents or passwords.', subject: 'Subject', message: 'Message', send: 'Send', or_mail: 'You can also write to', foot: 'A packet analyzer that runs on your device.',
      m_ver_done: 'Your email is verified. You can go back to TabShark.', m_ver_bad: 'This link is not valid or has expired. Open your account and ask for a new verification email.', ver_t: 'Email verification',
      tg_t: 'Telegram', tg_off_note: 'Link your TabShark account to the Telegram bot to get sign-in codes and news there.', tg_get: 'Link my account', tg_open: 'Open the bot', tg_unlink: 'Unlink Telegram', tg_link: 'Telegram', tg_support: 'Ask on Telegram', tg_linked: 'Your account is linked to Telegram.', tg_waiting: 'Open the bot and press Start, or send /link with the code below.', tg_unlinked: 'Telegram is unlinked.', tg_off: 'Telegram is not available yet.', tg_needdev: 'Confirm this device first.', tg_badcode: 'That code is not right. Ask for a new one.',
      code_6: 'Enter the 6-digit code.', m_wait: 'Please wait...', m_verified: 'Email verified', m_unverified: 'Email not verified yet', m_none: 'Nothing yet.', m_sent_to: 'Code sent to', m_dev_ok: 'Device verified.', m_ver_sent: 'Verification email sent. Open the link in it, then press Check again.', m_reset: 'Reset email sent. Check your inbox.', m_enter_email: 'Enter your email first.',
      m_ticket_sent: 'Sent. We will reply by email.', m_need_text: 'Write a subject and a message.', m_need_signin: 'Sign in first to send a message.', m_del_q: 'Delete your account and all cloud data? This cannot be undone.', m_deleted: 'Account deleted.',
      e_net: 'No internet connection.', e_gen: 'Something went wrong. Try again.', e_cred: 'Wrong email or password.', e_old: 'For security, sign in again, then delete your account.', e_exists: 'This email already has an account. Sign in instead.', e_email: 'Enter a valid email address.', e_weak: 'Password must be at least 8 characters.', e_many: 'Too many tries. Wait a few minutes.',
      rst_t: 'Reset your password', rst_p: 'We emailed you a 6-digit code. Enter it with your new password.', new_pass: 'New password', rst_btn: 'Change password', back: 'Back', m_rst_sent: 'If this email has an account, a code is on its way. You can ask for 2 codes every 3 hours.', m_rst_done: 'Password changed. Sign in with the new one.', e_locked_login: 'Too many wrong passwords. This account is locked here for about 3 hours. You can reset the password by email.', e_left: 'Wrong email or password. Tries left:',
      e_wrong: 'Wrong code.', e_expired: 'Code expired. Send a new one.', e_locked: 'Too many wrong codes. Send a new one.', e_rate: 'Wait a minute before sending another code.', e_mail: 'Could not send the email. Try again later.',
      ev_signup: 'Account created', ev_signin: 'Signed in', ev_mail_otp: 'Email sent: sign-in code', ev_mail_welcome: 'Email sent: welcome', ev_mail_newdevice: 'Email sent: new device notice', ev_device_verified: 'Device verified', ev_support_sent: 'Support message sent' },
    ar: { hero_pill: 'محلل حزم لويندوز والويب', nav_how: 'كيفية الاستخدام', how_t: 'كيفية استخدام TabShark', how_p: 'فيديوهان قصيران يوضحان طريقة فتح ملف الالتقاط وقراءته. اختر اللغة التي تناسبك.', how_ar: 'الشرح بالعربية', how_en: 'الشرح بالإنجليزية', how_priv: 'الفيديوهات للمشاهدة فقط.', nav_home: 'الرئيسية', nav_web: 'استخدمه من المتصفح', nav_out: 'تسجيل الخروج', aria_lang: 'اللغة', aria_store: 'احصل عليه من Microsoft', web_line: 'تفضّل الويب؟ استخدم TabShark من متصفحك.', web_btn: 'افتح TabShark على الويب', dl_win: 'تحميل مباشر للويندوز', dl_warn: 'سيُظهر ويندوز تحذيراً لأن ملف التثبيت غير موقّع بعد. اختر «مزيد من المعلومات» ثم «تشغيل على أي حال».', dl_unix: 'أيضاً للينكس والماك:', dl_linux: 'لينكس (AppImage)', dl_linux_deb: 'لينكس (deb)', dl_mac_arm: 'ماك (Apple Silicon)', dl_mac_intel: 'ماك (Intel)', dl_mac_note: 'تطبيق الماك غير موقّع وغير موثّق من Apple بعد، لذا عند أول فتح اضغط بزر الفأرة الأيمن على التطبيق ثم اختر «فتح».', nav_support: 'الدعم', nav_account: 'الحساب', hero_title: 'شاهد ما بداخل ملفات التقاط الشبكة', hero_lead: 'يفتح TabShark ملفات التقاط الحزم ويعرض لك الحزم والبروتوكولات والمحادثات بسرعة وعلى جهازك أنت.', get_store: 'احصل عليه من متجر مايكروسوفت', make_account: 'أنشئ حسابك المجاني',
      f1_t: 'خصوصية بالتصميم', f1_p: 'تُقرأ ملفاتك على جهازك ولا تُرفع أبداً. تطبيق ويندوز يحتاج حساب TabShark مجانياً، ويحتفظ فقط ببياناتك والفلاتر المحفوظة واللغة.', f2_t: 'حساب مجاني واحد للتطبيق والويب', f2_p: 'تطبيق ويندوز والمحلل على الويب tabshark.qd.je/app يستخدمان الحساب المجاني نفسه. سجّل الدخول ببريد مفعّل. ملفات الالتقاط تُقرأ على جهازك ولا تُرفع أبداً.', f3_t: 'عربي وإنجليزي', f3_p: 'واجهة كاملة باللغتين مع دعم الكتابة من اليمين لليسار.', f4_t: 'دخول آمن على كل جهاز', f4_p: 'الجهاز الجديد يجب أن يؤكد رمزاً قصيراً نرسله لبريدك قبل أن يدخل.',
      au_wb: 'أهلاً بعودتك', au_wb_s: 'سجّل الدخول إلى حسابك في TabShark.', au_nu: 'أنشئ حسابك المجاني', au_nu_s: 'تأخذ دقيقة. بعدها افتح أي ملف التقاط.', au_min: 'على الأقل 8 أحرف', show: 'إظهار', hide: 'إخفاء', au_p1: 'ملفات الالتقاط لا تغادر جهازك أبداً', au_p1d: 'تُحلَّل الحزم على جهازك. نخزّن بيانات حسابك فقط.', au_p2: 'آمن على كل جهاز', au_p2d: 'رمز قصير بالبريد يؤكد كل جهاز جديد.', au_p3: 'عربي وإنجليزي', au_p3d: 'واجهة كاملة باللغتين، بما فيها من اليمين لليسار.', au_note: 'نخزّن بريدك فقط، والفلاتر المحفوظة واللغة التي تختار مزامنتها. ملفات الالتقاط ومحتواها لا تغادر جهازك أبداً.',
      auth_t: 'سجّل الدخول أو أنشئ حساباً', email: 'البريد الإلكتروني', password: 'كلمة المرور', sign_in: 'تسجيل الدخول', sign_up: 'إنشاء حساب', forgot: 'نسيت كلمة المرور؟',
      dev_t: 'تأكيد هذا الجهاز', dev_p: 'هذا جهاز جديد. سنرسل رمزاً من 6 أرقام على بريدك للتأكد أنه أنت.', send_code: 'إرسال الرمز', resend_code: 'إعادة إرسال الرمز', code: 'الرمز (6 أرقام)', verify: 'تأكيد', sign_out: 'تسجيل الخروج', acc_page: 'صفحة الحساب وتيليجرام',
      acc_t: 'حسابك', signed_as: 'مسجّل الدخول باسم', send_ver: 'إرسال رسالة التفعيل', check_again: 'تحقق مرة أخرى', devices: 'الأجهزة المؤكدة', events: 'النشاط الأخير', tickets: 'رسائل الدعم الخاصة بك', delete_acc: 'حذف حسابي',
      nav_contact: 'تواصل معنا', contact_t: 'تواصل مع الفريق', contact_p: 'اكتب لنا. ستصلك رسالة استلام تلقائية على بريدك ونرد عليك في أقرب وقت. من فضلك لا ترسل محتوى الحزم أو كلمات المرور.', m_contact_sent: 'تم الإرسال. رسالة الاستلام في الطريق إلى بريدك. سنرد عليك في أقرب وقت.', e_contact: 'اكتب اسمك وبريداً صحيحاً ورسالة من 5 أحرف على الأقل.', e_busy: 'رسائل كثيرة اليوم. من فضلك اكتب إلى البريد الموجود أسفل الصفحة.', e_crate: 'أرسلت رسائل كثيرة. حاول لاحقاً.',
      name: 'الاسم', phone: 'رقم الهاتف (اختياري)', consent: 'أوافق على الانضمام إلى قناة تطبيق TabShark (الأخبار والتحديثات). يمكنك تغيير ذلك لاحقاً.', signup_more: 'لإنشاء حساب أضف اسمك. رقم الهاتف اختياري. ثم اضغط إنشاء حساب مرة أخرى.', profile: 'بياناتك', save: 'حفظ', revoke: 'تسجيل خروج هذا الجهاز', this_device: 'هذا الجهاز',
      ver_send: 'أرسل الرابط مرة أخرى', ver_acc: 'اذهب إلى حسابي', m_ver_who: 'العنوان على هذا الحساب هو', m_ver_nosign: 'سجّل الدخول لإرسال رابط جديد.', m_ver_resend: 'أرسلنا رابطاً جديداً. افحص بريدك.', m_ver_notyet: 'لم يتم التأكيد بعد. افتح الرابط في الرسالة ثم اضغط تحقق مرة أخرى.', rs_in: 'أرسل مرة أخرى بعد', sec_s: 'ث',
      m_saved: 'تم الحفظ.', m_revoked: 'تم تسجيل خروج الجهاز. سيحتاج إلى تأكيد رمز من جديد.', e_name: 'اكتب اسمك.', e_phone: 'اكتب رقم هاتف صحيحاً أو اتركه فارغاً.', e_blocked: 'هذا الحساب محظور. تواصل مع الدعم.',
      ev_device_revoked: 'تسجيل خروج جهاز', ev_profile_saved: 'حفظ البيانات',
      privacy: 'نحتفظ ببريدك واسمك ورقم هاتفك الاختياري وقرارك بشأن قناة التطبيق والفلاتر المحفوظة واللغة والأجهزة التي أكدتها وسجل نشاط قصير ورسائل الدعم وسجل أمان (نوع الحدث والوقت وعنوان شبكة مختصر). الرسائل التي ترسلها من نموذج التواصل تُحفظ للفريق. أنت فقط من يستطيع قراءة بياناتك. ملفات الالتقاط لا تغادر جهازك أبداً.',
      sup_t: 'تواصل مع الدعم', sup_p: 'أخبرنا بما حدث. من فضلك لا تلصق محتوى الحزم أو كلمات المرور.', subject: 'الموضوع', message: 'الرسالة', send: 'إرسال', or_mail: 'يمكنك أيضاً الكتابة إلى', foot: 'محلل حزم يعمل على جهازك.',
      m_ver_done: 'تم تفعيل بريدك الإلكتروني. يمكنك العودة إلى TabShark.', m_ver_bad: 'الرابط غير صالح أو انتهت صلاحيته. افتح حسابك واطلب رسالة تفعيل جديدة.', ver_t: 'تفعيل البريد الإلكتروني',
      tg_t: 'تيليجرام', tg_off_note: 'اربط حسابك في TabShark ببوت تيليجرام لتصلك رموز الدخول والأخبار هناك.', tg_get: 'اربط حسابي', tg_open: 'افتح البوت', tg_unlink: 'افصل تيليجرام', tg_link: 'تيليجرام', tg_support: 'اسأل في تيليجرام', tg_linked: 'حسابك مرتبط بتيليجرام.', tg_waiting: 'افتح البوت واضغط بدء، أو أرسل /link مع الرمز أدناه.', tg_unlinked: 'تم فصل تيليجرام.', tg_off: 'تيليجرام غير متاح بعد.', tg_needdev: 'أكّد هذا الجهاز أولاً.', tg_badcode: 'الرمز غير صحيح. اطلب رمزاً جديداً.',
      code_6: 'اكتب الرمز المكوّن من 6 أرقام.', m_wait: 'يرجى الانتظار...', m_verified: 'البريد مفعّل', m_unverified: 'البريد غير مفعّل بعد', m_none: 'لا شيء بعد.', m_sent_to: 'تم إرسال الرمز إلى', m_dev_ok: 'تم تأكيد الجهاز.', m_ver_sent: 'تم إرسال رسالة التفعيل. افتح الرابط فيها ثم اضغط تحقق مرة أخرى.', m_reset: 'تم إرسال رابط إعادة التعيين. افحص بريدك.', m_enter_email: 'اكتب بريدك الإلكتروني أولاً.',
      m_ticket_sent: 'تم الإرسال. سنرد عليك بالبريد.', m_need_text: 'اكتب الموضوع والرسالة.', m_need_signin: 'سجّل الدخول أولاً لإرسال رسالة.', m_del_q: 'حذف الحساب وكل البيانات السحابية؟ لا يمكن التراجع.', m_deleted: 'تم حذف الحساب.',
      e_net: 'لا يوجد اتصال بالإنترنت.', e_gen: 'حدث خطأ. حاول مرة أخرى.', e_cred: 'البريد أو كلمة المرور غير صحيحة.', e_old: 'لأسباب أمنية، سجّل الدخول مرة أخرى ثم احذف حسابك.', e_exists: 'هذا البريد لديه حساب بالفعل. سجّل الدخول.', e_email: 'اكتب بريداً إلكترونياً صحيحاً.', e_weak: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.', e_many: 'محاولات كثيرة. انتظر بضع دقائق.',
      rst_t: 'إعادة تعيين كلمة المرور', rst_p: 'أرسلنا لك رمزاً من 6 أرقام. اكتبه مع كلمة المرور الجديدة.', new_pass: 'كلمة المرور الجديدة', rst_btn: 'تغيير كلمة المرور', back: 'رجوع', m_rst_sent: 'إذا كان لهذا البريد حساب فالرمز في الطريق. يمكنك طلب رمزين كل 3 ساعات.', m_rst_done: 'تم تغيير كلمة المرور. سجّل الدخول بالجديدة.', e_locked_login: 'كلمات مرور خاطئة كثيرة. الحساب مقفول هنا لمدة 3 ساعات تقريباً. يمكنك إعادة تعيين كلمة المرور بالبريد.', e_left: 'البريد أو كلمة المرور غير صحيحة. المحاولات المتبقية:',
      e_wrong: 'الرمز غير صحيح.', e_expired: 'انتهت صلاحية الرمز. أرسل رمزاً جديداً.', e_locked: 'محاولات خاطئة كثيرة. أرسل رمزاً جديداً.', e_rate: 'انتظر دقيقة قبل إرسال رمز آخر.', e_mail: 'تعذر إرسال الرسالة. حاول لاحقاً.',
      ev_signup: 'إنشاء الحساب', ev_signin: 'تسجيل دخول', ev_mail_otp: 'رسالة بريد: رمز الدخول', ev_mail_welcome: 'رسالة بريد: ترحيب', ev_mail_newdevice: 'رسالة بريد: تنبيه جهاز جديد', ev_device_verified: 'تأكيد جهاز', ev_support_sent: 'إرسال رسالة دعم' }
  };
  Object.assign(D.en, {
    nav_features: 'Features', nav_link: 'Telegram', nav_community: 'Community', ln_foot: 'Link to Telegram',
    ft_t: 'What TabShark does today', ft_p: 'Every line below is in the app now. Nothing here is planned or promised.',
    ft_lim: 'The limits, plainly: TabShark reads capture files you already have. It does not capture live traffic, it does not upload your captures, and nothing is analysed on a server. The team\u2019s own admin tools are not part of the app.',
    ln_t: 'Link your account to Telegram', ln_p: 'The bot ‎@tabshark_bot‎ can send you sign-in codes and TabShark news in Telegram. Linking is optional and you can undo it at any time.',
    ln_open: 'Open ‎@tabshark_bot‎', ln_get: 'Get a code', ln_acc: 'Go to my account',
    ln_signin: 'Sign in first, then come back to this page.', ln_notyet: 'Not linked yet.',
    ln_got: 'Code ready. Press the button above to open the bot and press Start, or send the code in the chat.',
    ln_small: 'A code works once, for your account only, and lasts ten minutes. Do not share it. The bot never asks for your password and never sees your capture files.'
  });
  Object.assign(D.ar, {
    nav_features: 'الميزات', nav_link: 'تيليجرام', nav_community: 'المجتمع', ln_foot: 'اربط حسابك بتيليجرام',
    ft_t: 'ما يفعله TabShark اليوم', ft_p: 'كل سطر أدناه موجود في التطبيق الآن. لا شيء هنا مخطط أو موعود به.',
    ft_lim: 'الحدود بصراحة: يقرأ TabShark ملفات الالتقاط التي لديك بالفعل. لا يلتقط حركة مباشرة، ولا يرفع ملفاتك، ولا شيء يُحلَّل على خادم. أدوات الفريق الإدارية ليست جزءاً من التطبيق.',
    ln_t: 'اربط حسابك بتيليجرام', ln_p: 'بوت ‎@tabshark_bot‎ يمكنه إرسال رموز الدخول وأخبار TabShark على تيليجرام. الربط اختياري ويمكنك إلغاؤه في أي وقت.',
    ln_open: 'افتح ‎@tabshark_bot‎', ln_get: 'احصل على رمز', ln_acc: 'اذهب إلى حسابي',
    ln_signin: 'سجّل الدخول أولاً ثم ارجع إلى هذه الصفحة.', ln_notyet: 'لم يتم الربط بعد.',
    ln_got: 'الرمز جاهز. اضغط الزر أعلاه لتفتح البوت واضغط Start، أو أرسل الرمز في المحادثة.',
    ln_small: 'الرمز يعمل مرة واحدة، لحسابك وحده، وصلاحيته عشر دقائق. لا تشاركه. البوت لا يطلب كلمة المرور ولا يرى ملفات الالتقاط أبداً.'
  });
  var lang = 'en';
  try { var sl = localStorage.getItem(LK); lang = sl === 'ar' || sl === 'en' ? sl : (/^ar/i.test(navigator.language || '') ? 'ar' : 'en'); } catch (e) { /* default */ }
  /* Everything listed on the features page is live in the app today; the linking page text matches the Worker contract.
     The words live in info-content.js so the site and the app show exactly the same list. */
  var BOT = 'https://t.me/tabshark_bot';
  var INFO = window.TabSharkInfo || { features: [], link: [] };
  function fillCards(id, data) {
    var g = $(id); if (!g) return;
    g.textContent = '';
    (data || []).forEach(function (grp) {
      var card = document.createElement('div'); card.className = 'card';
      var h = document.createElement('h3'); h.textContent = grp.t[lang] || grp.t.en; card.appendChild(h);
      var ul = document.createElement('ul'); ul.className = 'list';
      (grp.i || []).forEach(function (x) { var li = document.createElement('li'); li.textContent = x[lang] || x.en; ul.appendChild(li); });
      card.appendChild(ul); g.appendChild(card);
    });
  }
  function renderInfo() { fillCards('ft-grid', INFO.features); fillCards('ln-grid', INFO.link); }
  var t = function (k) { return (D[lang] && D[lang][k]) || D.en[k] || k; };
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    $('lang').textContent = lang === 'ar' ? 'English' : 'العربية';
    $('lang').setAttribute('aria-label', t('aria_lang')); $('store-link').setAttribute('aria-label', t('aria_store'));
    var sub = $('s-subject'); if (sub) sub.placeholder = '';
    authMode(authUp); renderInfo();
  }
  var authUp = false;
  function authMode(up) {
    authUp = !!up; var p = $('a-pass'); if (!p) return;
    $('au-title').textContent = t(up ? 'au_nu' : 'au_wb'); $('au-sub').textContent = t(up ? 'au_nu_s' : 'au_wb_s');
    $('au-tab-in').classList.toggle('on', !up); $('au-tab-up').classList.toggle('on', up);
    $('a-in').hidden = up; $('a-up').hidden = !up; $('a-forgot').hidden = up; $('signup-extra').hidden = !up;
    p.placeholder = t('au_min'); p.autocomplete = up ? 'new-password' : 'current-password';
    $('a-eye').textContent = t(p.type === 'password' ? 'show' : 'hide');
    upHint();
  }
  function setLang(l) { lang = l; try { localStorage.setItem(LK, l); } catch (e) { /* ok */ } applyLang(); if (view === 'account') renderAccount(); }

  function fail(key, code) { var e = new Error(key); e.key = key; e.code = code || ''; return e; }
  var ERR = { EMAIL_EXISTS: 'e_exists', INVALID_LOGIN_CREDENTIALS: 'e_cred', INVALID_PASSWORD: 'e_cred', EMAIL_NOT_FOUND: 'e_cred', INVALID_EMAIL: 'e_email', MISSING_EMAIL: 'e_email', WEAK_PASSWORD: 'e_weak', MISSING_PASSWORD: 'e_weak', TOO_MANY_ATTEMPTS_TRY_LATER: 'e_many', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'e_old' };
  async function http(url, opts) {
    var res, data = {};
    try { res = await window.fetch(url, opts); } catch (e) { throw fail('e_net', 'offline'); }
    try { data = await res.json(); } catch (e) { /* empty */ }
    return { ok: res.ok, status: res.status, data: data };
  }
  async function api(method, body) {
    var r = await http(IDT + method + '?key=' + encodeURIComponent(C.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { var m = r.data && r.data.error && (r.data.error.message || '') || ''; throw fail(ERR[String(m).split(' ')[0].split(':')[0]] || 'e_gen', m); }
    return r.data;
  }
  var idToken = '', idExp = 0;
  function session() { try { var s = JSON.parse(localStorage.getItem(SK) || 'null'); return s && s.uid && s.refreshToken ? s : null; } catch (e) { return null; } }
  function setSession(s) { try { if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); } catch (e) { /* ok */ } }
  function adopt(d, email) { idToken = d.idToken; idExp = Date.now() + (Number(d.expiresIn) || 3600) * 1000 - 60000; setSession({ uid: d.localId, email: d.email || email, refreshToken: d.refreshToken }); }
  async function token() {
    var s = session(); if (!s) throw fail('e_gen', 'nosession');
    if (idToken && Date.now() < idExp) return idToken;
    var r = await http(STS + '?key=' + encodeURIComponent(C.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(s.refreshToken) });
    if (!r.ok) { setSession(null); throw fail('e_gen', 'refresh'); }
    idToken = r.data.id_token; idExp = Date.now() + (Number(r.data.expires_in) || 3600) * 1000 - 60000;
    setSession({ uid: r.data.user_id || s.uid, email: s.email, refreshToken: r.data.refresh_token || s.refreshToken });
    return idToken;
  }
  function cleanPhone(v) { return String(v == null ? '' : v).replace(/[^0-9+ ()-]/g, '').slice(0, 20); }
  function signupIssue(live) {
    var e = String(($('a-email') || {}).value || '').trim(), p = String(($('a-pass') || {}).value || ''),
        n = String(($('a-name') || {}).value || '').trim(), ph = String(($('a-phone') || {}).value || '').trim();
    if (!e) return live ? '' : 'e_email';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return 'e_email';
    if (!p) return live ? '' : 'e_weak';
    if (p.length < 8) return 'e_weak';
    if (!n) return live ? '' : 'e_name';
    if (ph && !/^\+?[0-9 ()-]{7,20}$/.test(ph)) return 'e_phone';
    return '';
  }
  function upHint() {
    var el = $('up-hint'); if (!el) return;
    var issue = authUp ? signupIssue(true) : '';
    el.textContent = issue ? t(issue) : '';
  }
  function submitSignup() {
    var issue = signupIssue(false);
    if (issue) { msg('auth-msg', issue, false); upHint(); return; }
    run($('a-up'), 'auth-msg', function () { return signUp($('a-email').value, $('a-pass').value, { name: $('a-name').value, phone: $('a-phone').value, consent: $('a-consent').checked }); }).then(function () { location.hash = '#/account'; route(); }, function () {});
  }
  function checkCreds(email, pw) { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email).trim())) throw fail('e_email'); if (String(pw).length < 8) throw fail('e_weak'); }
  function cleanProfile(p) {
    p = p || {}; var name = String(p.name || '').trim().replace(/\s+/g, ' '), phone = String(p.phone || '').trim();
    if (!name || name.length > 80) throw fail('e_name');
    if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) throw fail('e_phone');
    return { name: name, phone: phone, consent: !!p.consent };
  }
  async function signUp(email, pw, profile) {
    checkCreds(email, pw); var pr = profile ? cleanProfile(profile) : null;
    var d = await api('signUp', { email: email.trim(), password: pw, returnSecureToken: true }); adopt(d, email.trim());
    if (pr) await saveProfile(pr, true).catch(function () {});
    await sendVerification().catch(function () {});
    await logEvent('signup').catch(function () {}); return d;
  }
  /* name, optional phone and the app-channel choice live in users/{uid}; only the owner can read them */
  async function saveProfile(pr, create) {
    var s = session(), now = new Date(), o = { email: s.email, lang: lang, name: pr.name, phone: pr.phone, channelConsent: pr.consent, updatedAt: now };
    if (pr.consent && (create || pr.consentChanged)) o.channelConsentAt = now;
    if (create) o.createdAt = now;
    var keys = Object.keys(o);
    await fs('PATCH', '/users/' + s.uid, fields(o), '?' + keys.map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&'));
  }
  async function loadProfile() { var s = session(); var r = await fs('GET', '/users/' + s.uid); return r.status === 404 ? {} : plain(r.data); }
  async function updateProfile(p) {
    var pr = cleanProfile(p), cur = await loadProfile().catch(function () { return {}; });
    pr.consentChanged = !!pr.consent !== !!cur.channelConsent; await saveProfile(pr, false); await logEvent('profile_saved').catch(function () {}); return pr;
  }
  async function revokeDevice(target) {
    var s = session(), tk = ''; try { tk = localStorage.getItem(devTok(s.uid)) || ''; } catch (e) { /* none */ }
    await wk('/device/revoke', { deviceId: deviceId(), deviceToken: tk, target: target });
    await fs('DELETE', '/users/' + s.uid + '/devices/' + target).catch(function () {});
    await logEvent('device_revoked').catch(function () {});
  }
  async function pub(path, body) {
    var r = await http(C.otpUrl.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok && r.data.ok) return r.data;
    var er = r.data && r.data.error, e;
    if (er === 'locked') e = fail('e_locked_login', 'locked');
    else if (er === 'cred') { e = fail('e_left', 'cred'); e.left = r.data.left; }
    else if (er === 'blocked') e = fail('e_blocked', 'blocked');
    else if (er === 'not_configured') e = fail('e_gen', 'not_configured');
    else e = fail({ rate: 'e_rate', wrong: 'e_wrong', expired: 'e_expired', weak: 'e_weak' }[er] || 'e_gen', er || 'http');
    if (er === 'wrong' && r.data.left != null) e.left = r.data.left;
    throw e;
  }
  async function signIn(email, pw) { checkCreds(email, pw); var r = await pub('/login', { email: email.trim(), password: pw }); adopt(r.auth, email.trim()); return r.auth; }
  async function requestReset(email) {
    if (!String(email).trim()) throw fail('m_enter_email');
    await pub('/reset/send', { email: email.trim() }); return 'code';
  }
  async function confirmReset(email, code, pw) { if (String(pw).length < 8) throw fail('e_weak'); await pub('/reset/confirm', { email: email.trim(), code: String(code || '').replace(/\D/g, ''), password: pw }); }
  var devFlow = null;
  function autoAsk() { setTimeout(function () { try { var sb = $('d-send'), mm = $('dev-msg'); if (devFlow && sb && !sb.disabled && !(mm && /\bok\b/.test(mm.className))) devFlow.ask(); } catch (e) { /* none */ } }, 250); }
  function signOut() { try { var s0 = session(), a0 = idToken; if (s0 && a0 && Date.now() < idExp && C.otpUrl) { var tk0 = ''; try { tk0 = localStorage.getItem(devTok(s0.uid)) || ''; } catch (e) { /* none */ } window.fetch(C.otpUrl.replace(/\/$/, '') + '/auth/signout', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a0 }, body: JSON.stringify({ deviceId: deviceId(), deviceToken: tk0, label: label() }) }).catch(function () {}); } } catch (e) { /* notice is best effort */ } idToken = ''; idExp = 0; setSession(null); try { updateNav(); } catch (e) { /* not ready */ } }

  /* Firestore (REST, typed fields) */
  function fv(v) { if (typeof v === 'boolean') return { booleanValue: v }; if (typeof v === 'number') return { integerValue: String(v) }; if (v instanceof Date) return { timestampValue: v.toISOString() }; return { stringValue: String(v) }; }
  function fields(o) { var f = {}; Object.keys(o).forEach(function (k) { f[k] = fv(o[k]); }); return { fields: f }; }
  async function fs(method, path, body, query) {
    var r = await http(FSB + path + (query || ''), { method: method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token() }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok && r.status !== 404) throw fail('e_gen', 'fs' + r.status);
    return r;
  }
  function plain(doc) { var o = { _id: String(doc.name || '').split('/').pop() }; var f = doc.fields || {}; Object.keys(f).forEach(function (k) { var x = f[k]; o[k] = x.stringValue != null ? x.stringValue : x.timestampValue != null ? x.timestampValue : x.integerValue != null ? Number(x.integerValue) : x.booleanValue; }); return o; }
  function logEvent(type, extra) { var s = session(); if (!s) return Promise.resolve(); return fs('POST', '/users/' + s.uid + '/events', fields(Object.assign({ type: type, at: new Date(), device: deviceId().slice(0, 8) }, extra || {}))); }
  function label() { var ua = (navigator.userAgent || ''); var os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Device'; var br = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'; return os + ' ' + br; }

  /* New-device check */
  function deviceId() {
    try { var d = localStorage.getItem(DK); if (d && /^[A-Za-z0-9_-]{16,64}$/.test(d)) return d; var a = new Uint8Array(18); window.crypto.getRandomValues(a); d = 'w' + Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); localStorage.setItem(DK, d); return d; } catch (e) { return 'wxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'; }
  }
  var devTok = function (uid) { return 'ts.devtok.' + uid; };
  async function wk(path, body) {
    var r = await http(C.otpUrl.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token() }, body: JSON.stringify(body) });
    if (!r.ok || !r.data.ok) { var m = { rate: 'e_rate', wrong: 'e_wrong', expired: 'e_expired', locked: 'e_locked', mail_failed: 'e_mail', blocked: 'e_blocked' }; throw fail(m[r.data.error] || 'e_gen', r.data.error || 'http'); }
    return r.data;
  }
  async function trusted() {
    var s = session(); if (!s) return false; var tk = ''; try { tk = localStorage.getItem(devTok(s.uid)) || ''; } catch (e) { /* none */ }
    return !!(await wk('/device/status', { deviceId: deviceId(), deviceToken: tk })).trusted;
  }
  async function logMailed(list) { for (var i = 0; i < (list || []).length; i++) await logEvent('mail_' + list[i]).catch(function () {}); }
  /* Telegram linking. The Worker contract: POST with the signed-in token and the device pair in the body.
     /tg/code -> {ok, code (8 chars), minutes, bot}; /tg/status -> {ok, linked, otp, sub, configured}; /tg/unlink -> {ok, was}.
     A 501 (not configured) or a 404 (route absent) is the quiet state: the card steps aside. */
  async function tgCall(path, body) {
    var s = session(); if (!s) throw fail('m_need_signin');
    var tk = ''; try { tk = localStorage.getItem(devTok(s.uid)) || ''; } catch (e) { /* none */ }
    if (!deviceId() || !tk) throw fail('tg_needdev', 'device');
    var payload = Object.assign({ deviceId: deviceId(), deviceToken: tk }, body || {});
    var r = await http(C.otpUrl.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token() }, body: JSON.stringify(payload) });
    if (r.status === 501 || r.status === 404) throw fail('tg_off', 'notdeployed');
    if (!r.ok || !r.data.ok) {
      var m = { device: 'tg_needdev', bad: 'tg_needdev', unverified: 'e_unverified', verify: 'e_unverified', auth: 'm_need_signin', rate: 'e_rate' };
      throw fail(m[r.data.error] || 'e_gen', r.data.error || 'http');
    }
    return r.data;
  }
  function tgCard() {
    var note = $('tg-note'), box = $('tg-code'), get = $('tg-get'), open = $('tg-open'), un = $('tg-unlink'), m = $('tg-msg');
    if (!note) return;
    var poll = 0, bot = 'tabshark_bot';
    function stopPoll() { if (poll) { clearInterval(poll); poll = 0; } }
    function quiet() { stopPoll(); note.textContent = t('tg_off'); get.hidden = true; un.hidden = true; if (box) box.hidden = true; }
    function paint(st) {
      var linked = !!(st && st.linked);
      note.textContent = t(linked ? 'tg_linked' : 'tg_off_note');
      get.hidden = linked; un.hidden = !linked;
      if (linked) { stopPoll(); if (box) box.hidden = true; }
    }
    if (!session()) { note.textContent = t('tg_off_note'); get.hidden = false; return; }
    tgCall('/tg/status', {}).then(paint, function (e) {
      if (e && e.code === 'notdeployed') quiet();
      else if (e && e.code === 'device') note.textContent = t('tg_needdev');
    });
    get.addEventListener('click', function () {
      run(get, 'tg-msg', function () { return tgCall('/tg/code', { lang: lang }); }).then(function (r) {
        var code = String(r.code || '');
        bot = String(r.bot || bot);
        if (box) { box.hidden = !code; box.textContent = code; }
        open.setAttribute('href', 'https://t.me/' + bot + (code ? '?start=' + encodeURIComponent(code) : ''));
        msg('tg-msg', 'tg_waiting', true);
        stopPoll();
        var tries = 0;
        poll = setInterval(function () {
          tries++;
          tgCall('/tg/status', {}).then(function (st) { if (st && st.linked) { paint(st); msg('tg-msg', 'tg_linked', true); } }, function () { stopPoll(); });
          if (tries >= 12) stopPoll();
        }, 5000);
      }, function (e) { if (e && e.code === 'notdeployed') quiet(); });
    });
    un.addEventListener('click', function () {
      run(un, 'tg-msg', function () { return tgCall('/tg/unlink', {}); }).then(function () { stopPoll(); paint({ linked: false }); msg('tg-msg', 'tg_unlinked', true); }, function (e) { if (e && e.code === 'notdeployed') quiet(); });
    });
  }
  async function sendCode() { var r = await wk('/device/send', { deviceId: deviceId(), lang: lang }); await logMailed(r.mailed); return r; }
  async function checkCode(code) {
    var s = session(); var r = await wk('/device/check', { deviceId: deviceId(), code: String(code || '').replace(/\D/g, '').slice(0, 6), label: label() });
    try { localStorage.setItem(devTok(s.uid), r.deviceToken); } catch (e) { /* ok */ }
    var now = new Date();
    await fs('PATCH', '/users/' + s.uid + '/devices/' + deviceId(), fields({ label: label(), verifiedAt: now, lastSeen: now }), '?updateMask.fieldPaths=label&updateMask.fieldPaths=verifiedAt&updateMask.fieldPaths=lastSeen').catch(function () {});
    await fs('PATCH', '/users/' + s.uid, fields({ email: s.email, lang: lang }), '?updateMask.fieldPaths=email&updateMask.fieldPaths=lang').catch(function () {});
    await logEvent('device_verified').catch(function () {});
    await logMailed((r.mailed || []).filter(function (x) { return x !== 'otp'; }));
    try { var w = await wk('/mail/welcome', { deviceId: deviceId(), deviceToken: r.deviceToken }); if (!w.already) await logMailed(w.mailed); } catch (e) { /* welcome is best effort */ }
    return true;
  }

  async function sendContact(o) {
    var name = String(o.name || '').trim(), email = String(o.email || '').trim(), message = String(o.message || '').trim();
    if (!name || name.length > 80 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || message.length < 5 || message.length > 3000) throw fail('e_contact');
    var r = await http(C.otpUrl.replace(/\/$/, '') + '/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, email: email, message: message, lang: lang, hp: String(o.hp || '') }) });
    if (r.ok && r.data.ok) return r.data;
    var er = r.data && r.data.error; throw fail({ rate: 'e_crate', busy: 'e_busy', bad: 'e_contact', mail_failed: 'e_mail' }[er] || 'e_gen', er || 'http');
  }
  /* the verification mail is sent by the TabShark Worker in the TabShark design, never Firebase's plain default mail */
  async function sendVerification() { await wk('/verify/send', {}); }
  async function confirmVerify(tok) { await pub('/verify/confirm', { token: tok }); }
  async function isVerified() { var d = await api('lookup', { idToken: await token() }); return !!(d.users && d.users[0] && d.users[0].emailVerified); }
  
  async function submitTicket(subject, message) {
    var s = session(); if (!s) throw fail('m_need_signin');
    subject = String(subject || '').trim().slice(0, 200); message = String(message || '').trim().slice(0, 4000);
    if (!subject || !message) throw fail('m_need_text');
    await fs('POST', '/support', fields({ uid: s.uid, email: s.email, subject: subject, message: message, lang: lang, status: 'open', createdAt: new Date() }));
    await logEvent('support_sent').catch(function () {});
  }
  async function list(path, orderBy) { var r = await fs('GET', path, null, '?pageSize=20' + (orderBy ? '&orderBy=' + orderBy : '')); return r.status === 404 ? [] : ((r.data.documents || []).map(plain)); }
  async function myTickets() {
    var s = session(); var r = await fs('POST', ':runQuery', { structuredQuery: { from: [{ collectionId: 'support' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: s.uid } } }, limit: 20 } });
    return (r.data || []).filter(function (x) { return x.document; }).map(function (x) { return plain(x.document); });
  }
  async function deleteAccount() {
    var s = session();
    var a = await list('/users/' + s.uid + '/events'), b = await list('/users/' + s.uid + '/devices'), c = await myTickets();
    var jobs = a.map(function (x) { return '/users/' + s.uid + '/events/' + x._id; }).concat(b.map(function (x) { return '/users/' + s.uid + '/devices/' + x._id; })).concat(['/users/' + s.uid]);
    /* delete the sign-in first: it is the step that can ask for a recent login, so nothing is half-deleted */
    await api('delete', { idToken: await token() });
    for (var i = 0; i < jobs.length; i++) { try { await fs('DELETE', jobs[i]); } catch (e) { /* the sign-in is already deleted */ } }
    try { localStorage.removeItem(devTok(s.uid)); } catch (e) { /* ok */ }
    signOut();
  }

  /* UI */
  var view = '', resetEmail = '';
  function msg(id, key, ok, left) { var m = $(id); m.textContent = key ? t(key) + (left != null ? ' ' + left : '') : ''; m.className = 'msg ' + (ok ? 'ok' : 'err'); }
  async function run(btn, msgId, fn, okKey) {
    btn.disabled = true; msg(msgId, 'm_wait', true);
    try { var r = await fn(); msg(msgId, okKey || '', true); return r; } catch (e) { msg(msgId, e.key || 'e_gen', false, e.left); throw e; } finally { btn.disabled = false; }
  }
  function secs(n) { return t('rs_in') + ' ' + n + ' ' + t('sec_s'); }
  function verState(v) {
    var st = $('ver-state'); if (!st) return;
    st.hidden = false; st.textContent = t(v ? 'm_verified' : 'm_unverified'); st.className = 'tag ' + (v ? 'ok' : 'warn');
    var a = $('ver-acc'); if (a) a.hidden = !v;
  }
  async function renderVerify(tok) {
    var s = session(), who = $('ver-who'), chk = $('ver-check'), snd = $('ver-send'), acc = $('ver-acc'), inn = $('ver-in');
    var signed = !!s;
    if (who) who.textContent = signed ? t('m_ver_who') + ' ' + s.email : '';
    if (chk) chk.hidden = !signed;
    if (snd) snd.hidden = !signed;
    if (acc) acc.hidden = true;
    if (inn) inn.hidden = signed;
    var st = $('ver-state'); if (st) { st.hidden = !signed; st.textContent = ''; st.className = 'tag'; }
    if (tok) {
      msg('ver-msg', 'm_wait', true);
      try { await confirmVerify(tok); msg('ver-msg', 'm_ver_done', true); verState(true); }
      catch (e) { msg('ver-msg', 'm_ver_bad', false); verState(false); }
      return;
    }
    if (!signed) { msg('ver-msg', 'm_ver_nosign', false); return; }
    msg('ver-msg', '', true);
    try { verState(await isVerified()); } catch (e) { verState(false); }
  }
  function show(v) { view = v; ['home', 'auth', 'reset', 'device', 'account', 'support', 'contact', 'verify', 'share', 'how', 'features', 'link'].forEach(function (n) { $('v-' + n).hidden = n !== v; }); window.scrollTo && window.scrollTo(0, 0); }
  function updateNav() { var signed = !!session(); $('nav-signin').hidden = signed; $('nav-signup').hidden = signed; $('nav-account').hidden = !signed; $('nav-out').hidden = !signed; }
  async function route() {
    updateNav();
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    if (h === 'account' || h === 'support') {
      if (!session()) { if (h === 'support') { show('support'); return; } show('auth'); return; }
      var ok = false; try { ok = await trusted(); } catch (e) { ok = false; }
      if (!ok) { show('device'); autoAsk(); return; }
      if (h === 'account') { show('account'); renderAccount(); } else show('support');
      return;
    }
    if (/^r\//.test(h)) { show('share'); if (window.TabSharkShare) window.TabSharkShare.start(h); return; }
    if (h === 'features') { show('features'); renderInfo(); return; }
    if (h === 'link') { show('link'); renderInfo(); linkPage(); return; }
    if (h === 'how') { show('how'); return; }
    if (h === 'contact') { show('contact'); return; }
    if (/^verify(\?|$)/.test(h)) { show('verify'); var tk = (h.match(/[?&]t=([\w.-]+)/) || [])[1] || ''; renderVerify(tk); return; }
    if (h === 'auth' || h === 'signup') { if (session()) { location.hash = '#/account'; return; } show('auth'); authMode(h === 'signup'); msg('auth-msg', '', true); return; }
    if (h === 'device') { show(session() ? 'device' : 'auth'); if (session()) autoAsk(); return; }
    show('home');
  }
  var li = function (text) { var e = document.createElement('li'); e.textContent = text; return e; };
  function fillList(id, items, fmt) { var ul = $(id); ul.textContent = ''; if (!items.length) ul.appendChild(li(t('m_none'))); items.forEach(function (x) { ul.appendChild(li(fmt(x))); }); }
  var when = function (x) { return String(x || '').replace('T', ' ').slice(0, 16); };
  async function renderAccount() {
    var s = session(); if (!s) return; $('acc-email').textContent = s.email;
    var setVer = function (v) { var g = $('acc-ver'); g.textContent = t(v ? 'm_verified' : 'm_unverified'); g.className = 'tag ' + (v ? 'ok' : 'warn'); $('acc-sendver').hidden = v; $('acc-chk').hidden = v; };
    var g0 = $('acc-ver'); g0.textContent = t('m_wait'); g0.className = 'tag'; $('acc-sendver').hidden = true; $('acc-chk').hidden = true;
    isVerified().then(setVer, function () { setVer(false); });
    try {
      var d = await list('/users/' + s.uid + '/devices'), e = await list('/users/' + s.uid + '/events', 'at desc'), k = await myTickets();
      fillList('acc-devices', d, function (x) { return x.label + ' · ' + when(x.lastSeen) + (x._id === deviceId() ? ' · ' + t('this_device') : ''); });
      Array.prototype.forEach.call($('acc-devices').children, function (node, i) {
        if (!d[i] || d[i]._id === deviceId()) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost sm rv'; b.textContent = t('revoke');
        b.addEventListener('click', function () { run(b, 'acc-msg', function () { return revokeDevice(d[i]._id); }, 'm_revoked').then(renderAccount, function () {}); });
        node.appendChild(b);
      });
      loadProfile().then(function (pf) { $('p-name').value = pf.name || ''; $('p-phone').value = pf.phone || ''; $('p-consent').checked = !!pf.channelConsent; }, function () {});
      fillList('acc-events', e, function (x) { return when(x.at) + ' · ' + (D.en['ev_' + x.type] ? t('ev_' + x.type) : x.type); });
      fillList('acc-tickets', k, function (x) { return when(x.createdAt) + ' · ' + x.subject; });
      tgCard();
    } catch (err) { msg('acc-msg', err.key || 'e_gen', false); }
  }
  function cleanCode(v) { return String(v == null ? '' : v).replace(/\D/g, '').slice(0, 6); }
  /* one shared one-time-code flow: digits only, auto-verify at six, Enter, focus, 60 s countdown (30 s after a failure).
     Used by the site's device screen; the analyzer has the same flow in account.js for its own screens. */
  /* a plain countdown for buttons that only resend something: 60 s, or 30 s after a failure */
  function countdown(btn) {
    var timer = 0, left = 0;
    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    function tick() { if (left <= 0) { stop(); btn.disabled = false; btn.textContent = t('resend_code'); return; } left--; btn.textContent = secs(left); }
    function cool(n) { stop(); if (!(n > 0)) { btn.disabled = false; btn.textContent = t('resend_code'); return; } left = n; btn.disabled = true; btn.textContent = secs(left); timer = setInterval(tick, 1000); }
    return { cool: cool, stop: stop };
  }
  function otpFlow(o) {
    var timer = 0, left = 0, busy = false;
    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    function tick() { if (left <= 0) { stop(); o.send.disabled = false; o.send.textContent = t('resend_code'); return; } left--; o.send.textContent = secs(left); }
    function cool(n) { stop(); if (!(n > 0)) { o.send.disabled = false; o.send.textContent = t('resend_code'); return; } left = n; o.send.disabled = true; o.send.textContent = secs(left); timer = setInterval(tick, 1000); }
    function verify() {
      if (busy) return;
      var v = cleanCode(o.code.value); o.code.value = v;
      if (v.length !== 6) { msg(o.msgId, 'code_6', false); try { o.code.focus(); } catch (e) { /* none */ } return; }
      busy = true;
      run(o.ok, o.msgId, function () { return o.checkFn(v); }, o.okKey || 'm_dev_ok').then(function () { busy = false; stop(); o.done(); }, function () { busy = false; });
    }
    function ask() {
      if (o.send.disabled) return;
      run(o.send, o.msgId, o.sendFn).then(function (r) {
        var m = $(o.msgId); m.textContent = t('m_sent_to') + ' ' + (r && r.masked ? r.masked : ''); m.className = 'msg ok';
        cool(30);
      }, function (e) { if (e && e.code === 'rate') cool(30); else if (e && e.code === 'offline') { o.send.disabled = false; } else cool(30); });
    }
    o.send.addEventListener('click', ask);
    o.ok.addEventListener('click', verify);
    o.code.addEventListener('input', function () { var v = cleanCode(o.code.value); if (v !== o.code.value) o.code.value = v; if (v.length === 6) verify(); });
    o.code.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
    try { o.code.focus(); } catch (e) { /* none */ }
    return { cool: cool, stop: stop, ask: ask, verify: verify };
  }
  /* The linking page: one button that opens the bot, a code when the account is signed in and trusted,
     and the live confirmation state from /tg/status. The bot URL is always built on t.me, never on this origin. */
  function linkPage() {
    var st = $('ln-state'), get = $('ln-code'), box = $('ln-shown'), open = $('ln-open');
    if (!st || !get || !open) return;
    st.hidden = true; st.className = 'tag'; get.hidden = true; if (box) box.hidden = true;
    msg('ln-msg', '', true);
    open.setAttribute('href', BOT);
    if (!session()) { st.hidden = false; st.textContent = t('ln_signin'); return; }
    get.hidden = false;
    tgCall('/tg/status', {}).then(function (r) {
      var linked = !!(r && r.linked);
      st.hidden = false; st.className = 'tag' + (linked ? ' ok' : '');
      st.textContent = t(linked ? 'tg_linked' : 'ln_notyet');
      get.hidden = linked;
    }, function (e) {
      if (e && e.code === 'notdeployed') { st.hidden = true; get.hidden = true; return; }
      get.hidden = true; st.hidden = false; st.className = 'tag';
      st.textContent = t(e && e.code === 'device' ? 'tg_needdev' : 'ln_notyet');
    });
    get.onclick = function () {
      run(get, 'ln-msg', function () { return tgCall('/tg/code', { lang: lang }); }).then(function (r) {
        var code = String(r.code || ''), bot = String(r.bot || 'tabshark_bot');
        if (box) { box.hidden = !code; box.textContent = code; }
        open.setAttribute('href', 'https://t.me/' + bot + (code ? '?start=' + encodeURIComponent(code) : ''));
        msg('ln-msg', 'ln_got', true);
      }, function (e) { if (e && e.code === 'notdeployed') { st.hidden = true; get.hidden = true; } });
    };
  }
  function init() {
    applyLang();
    $('store-link').href = C.storeUrl; $('sup-mail').textContent = C.supportEmail; $('ct-mail').textContent = C.supportEmail; $('ct-mail').href = 'mailto:' + C.supportEmail; $('foot-mail').textContent = C.supportEmail; $('foot-mail').href = 'mailto:' + C.supportEmail; $('sup-mail').href = 'mailto:' + C.supportEmail;
    $('lang').addEventListener('click', function () { setLang(lang === 'ar' ? 'en' : 'ar'); });
    $('auth-form').addEventListener('submit', function (e) { e.preventDefault(); if (authUp) { submitSignup(); return; } run($('a-in'), 'auth-msg', function () { return signIn($('a-email').value, $('a-pass').value); }).then(function () { logEvent('signin').catch(function () {}); location.hash = '#/account'; route(); }, function () {}); });
    $('a-eye').addEventListener('click', function () { var p = $('a-pass'); p.type = p.type === 'password' ? 'text' : 'password'; authMode(authUp); });
    $('a-up').addEventListener('click', function () {
      if ($('signup-extra').hidden) { $('signup-extra').hidden = false; msg('auth-msg', 'signup_more', true); return; }
      submitSignup();
    });
    ['a-email', 'a-pass', 'a-name', 'a-phone'].forEach(function (id) {
      var i = $(id); if (!i) return;
      i.addEventListener('input', function () {
        if (id === 'a-phone') { var c = cleanPhone(i.value); if (c !== i.value) i.value = c; }
        upHint();
      });
    });
    $('prof-form').addEventListener('submit', function (e) { e.preventDefault(); run($('p-save'), 'acc-msg', function () { return updateProfile({ name: $('p-name').value, phone: $('p-phone').value, consent: $('p-consent').checked }); }, 'm_saved').catch(function () {}); });
    var rsend = $('r-send'), rt = countdown(rsend);
    function openReset() {
      show('reset'); msg('rst-msg', 'm_rst_sent', true);
      rt.cool(60);
      try { $('r-code').focus(); } catch (e) { /* none */ }
    }
    $('a-forgot').addEventListener('click', function () {
      resetEmail = String($('a-email').value || '').trim();
      run($('a-forgot'), 'auth-msg', function () { return requestReset(resetEmail); }).then(function (kind) { if (kind === 'link') msg('auth-msg', 'm_reset', true); else openReset(); }, function () {});
    });
    rsend.addEventListener('click', function () {
      if (rsend.disabled) return;
      run(rsend, 'rst-msg', function () { return requestReset(resetEmail); }, 'm_rst_sent').then(function () { rt.cool(60); }, function (e) { if (e && e.code === 'rate') rt.cool(60); else rt.cool(30); });
    });
    function resetGo() {
      var code = cleanCode($('r-code').value), pw = String($('r-pass').value || '');
      $('r-code').value = code;
      if (code.length !== 6) { msg('rst-msg', 'code_6', false); try { $('r-code').focus(); } catch (e) { /* none */ } return; }
      if (pw.length < 8) { msg('rst-msg', 'e_weak', false); try { $('r-pass').focus(); } catch (e) { /* none */ } return; }
      run($('r-ok'), 'rst-msg', function () { return confirmReset(resetEmail, code, pw); }, 'm_rst_done').then(function () {
        $('r-code').value = ''; $('r-pass').value = ''; rt.stop();
        setTimeout(function () { location.hash = '#/auth'; if (resetEmail) $('a-email').value = resetEmail; show('auth'); }, 900);
      }, function () {});
    }
    $('r-ok').addEventListener('click', resetGo);
    $('r-code').addEventListener('input', function () { var v = cleanCode($('r-code').value); if (v !== $('r-code').value) $('r-code').value = v; });
    $('r-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); resetGo(); } });
    $('r-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); resetGo(); } });
    $('r-back').addEventListener('click', function () { rt.stop(); if (resetEmail) $('a-email').value = resetEmail; show('auth'); });
    devFlow = otpFlow({ send: $('d-send'), code: $('d-code'), ok: $('d-ok'), msgId: 'dev-msg', sendFn: sendCode, checkFn: checkCode, okKey: 'm_dev_ok', done: function () { location.hash = '#/account'; route(); } });
    $('nav-out').addEventListener('click', function (e) { e.preventDefault(); signOut(); location.hash = '#/'; route(); });
    $('d-out').addEventListener('click', function () { signOut(); location.hash = '#/auth'; route(); });
    $('acc-out').addEventListener('click', function () { signOut(); location.hash = '#/'; route(); });
    $('ver-check').addEventListener('click', function () { run($('ver-check'), 'ver-msg', isVerified).then(function (v) { verState(v); msg('ver-msg', v ? 'm_ver_done' : 'm_ver_notyet', v); }, function () {}); });
    (function () {
      var b = $('ver-send'), left = 0, timer = null;
      function tick() { if (left <= 0) { if (timer) { clearInterval(timer); timer = null; } b.disabled = false; b.textContent = t('ver_send'); return; } b.textContent = secs(left); left -= 1; }
      function start(n) { left = n; b.disabled = true; if (timer) clearInterval(timer); timer = setInterval(tick, 1000); tick(); }
      b.addEventListener('click', function () { run(b, 'ver-msg', sendVerification, 'm_ver_resend').then(function () { start(60); }, function () { start(30); }); });
    })();
    $('acc-sendver').addEventListener('click', function () { run($('acc-sendver'), 'acc-msg', sendVerification, 'm_ver_sent').catch(function () {}); });
    $('acc-chk').addEventListener('click', function () { run($('acc-chk'), 'acc-msg', isVerified).then(function (v) { var g = $('acc-ver'); g.textContent = t(v ? 'm_verified' : 'm_unverified'); g.className = 'tag ' + (v ? 'ok' : 'warn'); $('acc-sendver').hidden = v; $('acc-chk').hidden = v; }, function () {}); });
    $('acc-del').addEventListener('click', function () { if (!window.confirm(t('m_del_q'))) return; run($('acc-del'), 'acc-msg', deleteAccount).then(function () { location.hash = '#/'; route(); }, function (e) { if (e && e.key === 'e_old') { signOut(); location.hash = '#/auth'; route(); msg('auth-msg', 'e_old', false); } }); });
    $('ct-form').addEventListener('submit', function (e) { e.preventDefault(); run($('c-send'), 'ct-msg', function () { return sendContact({ name: $('c-name').value, email: $('c-email').value, message: $('c-msg').value, hp: $('c-hp').value }); }, 'm_contact_sent').then(function () { $('c-msg').value = ''; }, function () {}); });
    $('sup-form').addEventListener('submit', function (e) { e.preventDefault(); run($('s-send'), 'sup-msg', function () { return submitTicket($('s-subject').value, $('s-msg').value); }, 'm_ticket_sent').then(function () { $('s-subject').value = ''; $('s-msg').value = ''; }, function () {}); });
    window.addEventListener('hashchange', route); route();
  }
  window.TabSharkSite = { tgCard: tgCard, tgCall: tgCall, countdown: countdown, otpFlow: otpFlow, cleanCode: cleanCode, renderVerify: renderVerify, verState: verState, secs: secs, signupIssue: signupIssue, cleanPhone: cleanPhone, upHint: upHint, confirmVerify: confirmVerify, sendVerification: sendVerification, signUp: signUp, signIn: signIn, requestReset: requestReset, confirmReset: confirmReset, signOut: signOut, session: session, trusted: trusted, sendCode: sendCode, checkCode: checkCode, submitTicket: submitTicket, sendContact: sendContact, updateProfile: updateProfile, loadProfile: loadProfile, revokeDevice: revokeDevice, deleteAccount: deleteAccount, setLang: setLang, route: route, renderInfo: renderInfo, linkPage: linkPage, INFO: INFO, BOT: BOT, deviceId: deviceId };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
