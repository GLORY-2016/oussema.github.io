;(()=>{
const menu=document.querySelector('#language')
let lang='en'
try{lang=JSON.parse(localStorage.getItem('on:lang'))||'en'}catch{}
menu.value=lang;menu.onchange=()=>{try{localStorage.setItem('on:lang',JSON.stringify(menu.value))}catch{}location.reload()}
if(!['fr','ar'].includes(lang))return
const ar=lang==='ar';document.documentElement.lang=lang;document.documentElement.dir=ar?'rtl':'ltr'
const set=(query,fr,arabic)=>{const el=document.querySelector(query);if(el)el.textContent=ar?arabic:fr}
set('.lead','Repérez les pilotes manquants, les erreurs et les mises à jour. SmartUpdate est libre et gratuit. Vous choisissez quoi installer.','اكتشف التعريفات الناقصة وأخطاء الأجهزة وراجع التحديثات. SmartUpdate مجاني ومفتوح المصدر وأنت تختار ما تثبّته.')
set('.live','Dernière version ↗','آخر إصدار ↗')
set('.download','Télécharger pour Windows ↗','تحميل لويندوز ↗')
set('.notes','Notes de version','سجل الإصدار')
set('.small','Exécutable non signé de GitHub Releases. .NET est inclus.','ملف تنفيذي غير موقّع من إصدارات GitHub. بيئة ‎.NET مضمّنة.')
set('#getting-started','Premier diagnostic','أول فحص')
set('.steps li:first-child h3','Analyser le PC','افحص الحاسوب')
set('.steps li:first-child p','Scan lit les identifiants, les versions et les erreurs sans installation ni redémarrage.','يقرأ Scan معرّفات الأجهزة والإصدارات والأخطاء دون تثبيت أو إعادة تشغيل.')
set('.steps li:nth-child(2) h3','Examiner les résultats','راجع النتائج')
set('.steps li:nth-child(2) p','Dans Drivers, filtrez les offres et les problèmes. Consultez les détails des périphériques et les liens d’assistance.','في Drivers صفِّ العروض والأعطال وراجع تفاصيل الأجهزة وروابط الدعم.')
set('.steps li:last-child h3','Choisir une mise à jour','اختر تحديثًا')
set('.steps li:last-child p','Consultez les pilotes facultatifs dans les paramètres Windows. Update driver ouvre l’assistant Windows avec autorisation administrateur. Relancez le diagnostic.','راجع التعريفات الاختيارية في إعدادات ويندوز. يفتح Update driver معالج ويندوز بإذن المسؤول. أعد الفحص للتحقق.')
set('.explain div:first-child h2','Pilote réseau manquant ?','تعريف الشبكة مفقود؟')
set('.explain div:first-child p','Avec Offline tools, enregistrez un rapport sur clé USB. Sur un PC connecté, consultez le constructeur puis rapportez les fichiers extraits et comparez les identifiants.','احفظ تقرير Offline tools على USB وافتحه على حاسوب متصل للعثور على دعم المصنّع. انقل الملفات المستخرجة وطابق معرّفات الأجهزة.')
set('.explain div:last-child h2','Limites du diagnostic','حدود الفحص')
set('.explain div:last-child p','Vérifiez Windows Update séparément. La disponibilité dépend de Windows, du matériel et du fabricant. Vérifiez le modèle et le paquet. Pas de retour automatique.','افحص Windows Update منفصلًا. يعتمد التوفر على ويندوز والعتاد والمصنّع. تحقق من الطراز والحزمة. لا يوجد تراجع تلقائي.')
set('summary','Ressources pour développeurs · EN','موارد المطورين · EN')
set('section:last-child h2','Démo · EN','شرح مصور · EN')
})()
