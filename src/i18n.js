/* Interface text in English and Arabic. Keys are flat strings. A {name} in a
   text is filled from the values passed to t(). Numbers and dates are never
   typed here: they are formatted by format.js and passed in.
   The Arabic was written for this project and has not been reviewed by a
   fluent Arabic reader. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.i18n = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var en = {
    'page.title': 'Saudi tourism statistics, {from} to {to}',
    'page.skip': 'Skip to the content',
    'page.h1': 'Saudi tourism: occupancy, stays and employees',
    'page.lede':
      'National quarterly figures from the General Authority for Statistics (GASTAT), {from} to {to}. The figures are historical and official. They are not a forecast and not a count of job vacancies.',
    'page.noscript': 'This dashboard needs JavaScript to draw the charts. The figures are in data/tourism.csv.',

    'ctl.language': 'Language',
    'ctl.digits': 'Digits',
    'ctl.theme': 'Theme',
    'opt.en': 'English',
    'opt.ar': 'العربية',
    'opt.latn': '0123',
    'opt.arab': '٠١٢٣',
    'name.latn': 'Western digits, 0123',
    'name.arab': 'Arabic-Indic digits, ٠١٢٣',
    'opt.auto': 'Auto',
    'opt.light': 'Light',
    'opt.dark': 'Dark',

    'kf.title': 'Change from {from} to {to}',
    'kf.note': 'These figures compare only the first and the last quarter. The quarters in between moved differently, and the charts show them.',
    'kf.hotel': 'Hotel occupancy',
    'kf.apartment': 'Apartment occupancy',
    'kf.employees': 'Tourism employees',
    'kf.share': 'Saudi share of employees',
    'kf.fromTo': '{a} in {qa}, {b} in {qb}',
    'dir.up': 'Up',
    'dir.down': 'Down',
    'dir.flat': 'No change',
    'unit.pp': 'percentage points',
    'unit.nights': 'nights',
    'unit.people': 'people',
    'change.none': 'no change',

    'series.hotel': 'Hotels',
    'series.apartment': 'Serviced apartments and other facilities',
    'series.saudi': 'Saudi employees',
    'series.nonsaudi': 'Non-Saudi employees',
    'series.total': 'Total employees',

    'chart.showTable': 'Show as table',
    'chart.hideTable': 'Hide table',
    'chart.legend': 'Legend',
    'chart.statusIdle': 'No value selected yet. Focus the chart and use the arrow keys.',
    'chart.pos': '{pos} of {n}',
    'chart.tableRegion': '{title}: table, scrollable',
    'chart.tableCaption': '{title}: values in a table',
    'chart.timeDir.ltr': 'time runs from left to right',
    'chart.timeDir.rtl': 'time runs from right to left, in the reading direction',
    'chart.edge.left': 'left',
    'chart.edge.right': 'right',
    'chart.side.left': 'left',
    'chart.side.right': 'right',
    'chart.help.grid':
      'Press Tab to reach the chart, then use the arrow keys. Left and right move between quarters, up and down switch between the two lines, Home and End jump to the first and last quarter. The value appears below the chart.',
    'chart.help.list':
      'Press Tab to reach the chart, then use the arrow keys to move between bars. Home and End jump to the first and last bar. The value appears below the chart.',
    'chart.axisNote': 'The vertical axis starts at {lo}, not at zero.',

    'col.quarter': 'Quarter',
    'col.group': 'Group',
    'col.total': 'Total',
    'col.saudiShare': 'Saudi share',
    'col.nonSaudiShare': 'Non-Saudi share',
    'col.at': 'Employees in {q}',
    'col.changePeople': 'Change in people',
    'col.changePercent': 'Change in percent',

    'occupancy.title': 'Room occupancy by quarter',
    'occupancy.question': 'How full were hotel rooms and apartment rooms in each quarter?',
    'occupancy.unit': 'Percent of rooms occupied',
    'occupancy.desc':
      'Line chart with two lines. The horizontal axis shows {n} quarters, from {from} to {to}; {timeDir}. The vertical axis shows room occupancy in percent, from {lo} to {hi}. One line is for hotels and one for serviced apartments and other facilities. Every point has its value written beside it.',

    'stay.title': 'Average length of stay',
    'stay.question': 'How many nights did guests stay on average?',
    'stay.unit': 'Average nights per stay',
    'stay.axis': 'Nights',
    'stay.desc':
      'Line chart with two lines. The horizontal axis shows {n} quarters, from {from} to {to}; {timeDir}. The vertical axis shows the average stay in nights, from {lo} to {hi}. One line is for hotels and one for serviced apartments and other facilities. Every point has its value written beside it.',

    'employees.title': 'Tourism employees, Saudi and non-Saudi',
    'employees.question': 'How many people worked in tourism, and how many of them were Saudi?',
    'employees.unit': 'Number of employees (a count for each quarter, not to be added across quarters)',
    'employees.desc':
      'Stacked bar chart with one bar for each of {n} quarters, from {from} to {to}, listed from top to bottom. Each bar starts at zero on the {edge} edge and is split into Saudi employees and non-Saudi employees. The scale runs from {lo} to {hi} people. The total is written at the end of each bar.',

    'share.title': 'Saudi share of tourism employees',
    'share.question': 'What share of tourism employees were Saudi in each quarter?',
    'share.unit': 'Percent of employees in the quarter',
    'share.desc':
      'Bar chart with one bar for each of {n} quarters, from {from} to {to}, listed from top to bottom. Every bar stands for 100 percent of the employees in that quarter, starts on the {edge} edge and is split into the Saudi share and the non-Saudi share.',

    'change.title': 'Change in employees, first to last quarter',
    'change.question': 'Which groups of employees grew and which shrank?',
    'change.unit': 'Change in the number of employees, in percent',
    'change.desc':
      'Bar chart with {n} bars. Each bar shows the change in the number of employees between {from} and {to}, in percent. A bar pointing to the {pos} is an increase and a bar pointing to the {neg} is a decrease. A line in the middle marks zero.',

    'sum.line.moved': '{name} went from {v0} in {q0} to {v1} in {q1}, a change of {delta}.',
    'sum.line.same': '{name} stayed at {v0} in both {q0} and {q1}, so there was no change.',
    'sum.line.range': 'The lowest quarter was {qmin} ({vmin}) and the highest was {qmax} ({vmax}).',
    'sum.employees':
      'Total tourism employees went from {t0} in {q0} to {t1} in {q1}, a change of {dt} ({dtp}). Saudi employees changed by {ds} and non-Saudi employees by {dn}. Each bar is a count for one quarter, so the bars should not be added together.',
    'sum.share':
      'Saudi employees were {s0} of all tourism employees in {q0} and {s1} in {q1}, a change of {d}. {shape} The highest share was in {qmax} ({smax}) and the lowest in {qmin} ({smin}).',
    'sum.share.falling': 'The share fell from each quarter to the next.',
    'sum.share.rising': 'The share rose from each quarter to the next.',
    'sum.share.mixed': 'The share rose between some quarters and fell between others.',
    'sum.change':
      'Between {q0} and {q1}, total employees changed by {t}, Saudi employees by {s} and non-Saudi employees by {n}. Only the first and last quarters are compared.',

    'lbl.line': '{series}, {q}: {value}',
    'lbl.stack': '{q}: Saudi employees {a}; non-Saudi employees {b}; total {c}',
    'lbl.share': '{q}: Saudi {a} of employees; non-Saudi {b}',
    'lbl.change': '{group}: {pct}, from {a} to {b} employees',

    'src.title': 'Source and limits of the data',
    'src.publisher': 'Publisher',
    'src.publication': 'Publication',
    'src.retrieved': 'Retrieved',
    'src.link': 'Open the publication on the publisher’s site',
    'src.scope': 'Scope',
    'src.method': 'Method',
    'src.check': 'How the values were checked',
    'src.reuse': 'Reuse',
    'src.figures': 'Figures used',
    'src.figure': 'Figure {fig}, page {page}',
    'src.measure.occupancy': 'Occupancy',
    'src.measure.stay_nights': 'Average stay',
    'src.measure.employees': 'Employees',
    'src.limits': 'Limits',
    'src.measures':
      'Occupancy and average stay cover the licensed tourist hospitality facilities in the publication. Apartment figures stand for serviced apartments and other hospitality facilities.',
    'limit.city': 'This national series cannot identify demand in a particular city or explain the difference between hotel and apartment occupancy.',
    'limit.stock': 'Employment is a quarterly stock and must not be summed across quarters.',
    'limit.average': 'Occupancy is already a published percentage, so taking an unweighted average does not recover national occupied room nights.',
    'limit.cause': 'No causal claim, forecast or significance test is supported by this sample.',
    'limit.count': 'The data contains {count} quarterly observations.',
    'limit.pp': 'A difference between occupancy percentages is reported in percentage points.',
    'limit.aggregate': 'They are aggregate published measures, not guest-level records.',
    'limit.figure3':
      'The publication’s Figure 3 heading says 2023-2024, but its axis labels are Q1 2024 to Q1 2025. The CSV follows the axis labels. The two hotel stay values at the start of the series were checked visually, because text extraction can reorder chart labels.',
    'limit.recent': 'More recent GASTAT releases exist; this is a bounded historical comparison.',
    'limit.vacancies': 'These are national aggregate figures, not a count of job vacancies.',

    'kb.title': 'Keyboard',
    'kb.intro': 'Everything on this page can be used without a mouse. These keys work in the charts.',
    'kb.key': 'Key',
    'kb.does': 'What it does',
    'kb.or': 'or',
    'kb.tab': 'Move to the next control or chart. Each chart is one stop; the arrow keys move inside it.',
    'kb.shift-tab': 'Move back to the previous control or chart.',
    'kb.inline-next': 'Next quarter in the reading direction, or the next bar.',
    'kb.inline-prev': 'Previous quarter, or the previous bar.',
    'kb.block-next': 'Line charts: the other line at the same quarter. Bar charts: the next bar.',
    'kb.block-prev': 'Line charts: the other line at the same quarter. Bar charts: the previous bar.',
    'kb.first': 'First quarter of the line, or the first bar.',
    'kb.last': 'Last quarter of the line, or the last bar.',
    'kb.activate': 'Press the focused button, for example Show as table.',
    'kb.radio': 'Change the selected option inside Language, Digits or Theme.',

    'about.title': 'About this project',
    'about.text':
      'I built this dashboard as a portfolio project to show the same official numbers in a form that works for keyboard users, for screen reader users and for readers of Arabic. The Arabic text was written for this project and has not been reviewed by a fluent Arabic reader. I did not use a screen reader and no one has tested the dashboard as a user. The reports folder lists what was measured in a browser and what was not.'
  };

  var ar = {
    'page.title': 'إحصاءات السياحة في السعودية، من {from} إلى {to}',
    'page.skip': 'انتقل إلى المحتوى',
    'page.h1': 'السياحة في السعودية: الإشغال ومدة الإقامة والعاملون',
    'page.lede':
      'أرقام ربع سنوية على المستوى الوطني صادرة عن الهيئة العامة للإحصاء (GASTAT)، من {from} إلى {to}. الأرقام تاريخية ورسمية، وليست توقعات ولا عدداً للوظائف الشاغرة.',
    'page.noscript': 'تحتاج هذه اللوحة إلى JavaScript لرسم الرسوم البيانية. الأرقام موجودة في الملف data/tourism.csv.',

    'ctl.language': 'اللغة',
    'ctl.digits': 'الأرقام',
    'ctl.theme': 'المظهر',
    'opt.en': 'English',
    'opt.ar': 'العربية',
    'opt.latn': '0123',
    'opt.arab': '٠١٢٣',
    'name.latn': 'أرقام إنجليزية، 0123',
    'name.arab': 'أرقام عربية، ٠١٢٣',
    'opt.auto': 'تلقائي',
    'opt.light': 'فاتح',
    'opt.dark': 'داكن',

    'kf.title': 'التغيّر من {from} إلى {to}',
    'kf.note': 'تقارن هذه الأرقام أول ربع وآخر ربع فقط. أما الأرباع بينهما فقد تحركت بشكل مختلف، وتعرضها الرسوم البيانية.',
    'kf.hotel': 'إشغال الفنادق',
    'kf.apartment': 'إشغال الشقق',
    'kf.employees': 'العاملون في السياحة',
    'kf.share': 'نسبة السعوديين من العاملين',
    'kf.fromTo': '{a} في {qa}، و{b} في {qb}',
    'dir.up': 'ارتفاع',
    'dir.down': 'انخفاض',
    'dir.flat': 'دون تغيّر',
    'unit.pp': 'نقطة مئوية',
    'unit.nights': 'ليلة',
    'unit.people': 'شخص',
    'change.none': 'دون تغيّر',

    'series.hotel': 'الفنادق',
    'series.apartment': 'الشقق الفندقية ومرافق الضيافة الأخرى',
    'series.saudi': 'العاملون السعوديون',
    'series.nonsaudi': 'العاملون غير السعوديين',
    'series.total': 'إجمالي العاملين',

    'chart.showTable': 'عرض كجدول',
    'chart.hideTable': 'إخفاء الجدول',
    'chart.legend': 'دليل الرموز',
    'chart.statusIdle': 'لم تُحدَّد قيمة بعد. انتقل إلى الرسم واستخدم مفاتيح الأسهم.',
    'chart.pos': '{pos} من {n}',
    'chart.tableRegion': '{title}: جدول قابل للتمرير',
    'chart.tableCaption': '{title}: القيم في جدول',
    'chart.timeDir.ltr': 'يسير الزمن من اليسار إلى اليمين',
    'chart.timeDir.rtl': 'يسير الزمن من اليمين إلى اليسار، أي في اتجاه القراءة',
    'chart.edge.left': 'اليسرى',
    'chart.edge.right': 'اليمنى',
    'chart.side.left': 'اليسار',
    'chart.side.right': 'اليمين',
    'chart.help.grid':
      'اضغط Tab للوصول إلى الرسم، ثم استخدم مفاتيح الأسهم. السهمان الأيمن والأيسر ينقلان بين الأرباع، والسهمان لأعلى ولأسفل يبدّلان بين الخطين، ويذهب Home و End إلى أول ربع وآخر ربع. تظهر القيمة أسفل الرسم.',
    'chart.help.list':
      'اضغط Tab للوصول إلى الرسم، ثم استخدم مفاتيح الأسهم للتنقل بين الأشرطة. يذهب Home و End إلى أول شريط وآخر شريط. تظهر القيمة أسفل الرسم.',
    'chart.axisNote': 'يبدأ المحور الرأسي من {lo} وليس من الصفر.',

    'col.quarter': 'الربع',
    'col.group': 'الفئة',
    'col.total': 'الإجمالي',
    'col.saudiShare': 'نسبة السعوديين',
    'col.nonSaudiShare': 'نسبة غير السعوديين',
    'col.at': 'العاملون في {q}',
    'col.changePeople': 'التغيّر في العدد',
    'col.changePercent': 'التغيّر بالنسبة المئوية',

    'occupancy.title': 'نسبة إشغال الغرف حسب الربع',
    'occupancy.question': 'ما نسبة امتلاء غرف الفنادق وغرف الشقق في كل ربع؟',
    'occupancy.unit': 'نسبة الغرف المشغولة',
    'occupancy.desc':
      'رسم خطي بخطين. يعرض المحور الأفقي {n} أرباع من {from} إلى {to}؛ {timeDir}. يعرض المحور الرأسي نسبة إشغال الغرف من {lo} إلى {hi}. أحد الخطين للفنادق والآخر للشقق الفندقية ومرافق الضيافة الأخرى. تُكتب قيمة كل نقطة بجانبها.',

    'stay.title': 'متوسط مدة الإقامة',
    'stay.question': 'كم ليلة أقام الضيوف في المتوسط؟',
    'stay.unit': 'متوسط عدد الليالي للإقامة',
    'stay.axis': 'الليالي',
    'stay.desc':
      'رسم خطي بخطين. يعرض المحور الأفقي {n} أرباع من {from} إلى {to}؛ {timeDir}. يعرض المحور الرأسي متوسط مدة الإقامة بالليالي من {lo} إلى {hi}. أحد الخطين للفنادق والآخر للشقق الفندقية ومرافق الضيافة الأخرى. تُكتب قيمة كل نقطة بجانبها.',

    'employees.title': 'العاملون في السياحة: سعوديون وغير سعوديين',
    'employees.question': 'ما عدد العاملين في السياحة، وكم منهم سعوديون؟',
    'employees.unit': 'عدد العاملين (رقم لكل ربع، ولا يجوز جمعه عبر الأرباع)',
    'employees.desc':
      'رسم بأشرطة متراكبة، بشريط لكل ربع (عدد الأرباع {n}) من {from} إلى {to}، مرتبة من الأعلى إلى الأسفل. يبدأ كل شريط من الصفر عند الحافة {edge} وينقسم إلى العاملين السعوديين وغير السعوديين. يمتد المقياس من {lo} إلى {hi} شخص. يُكتب الإجمالي عند نهاية كل شريط.',

    'share.title': 'نسبة السعوديين من العاملين في السياحة',
    'share.question': 'ما نسبة السعوديين من العاملين في السياحة في كل ربع؟',
    'share.unit': 'نسبة مئوية من العاملين في الربع',
    'share.desc':
      'رسم بأشرطة، بشريط لكل ربع (عدد الأرباع {n}) من {from} إلى {to}، مرتبة من الأعلى إلى الأسفل. يمثل كل شريط ١٠٠ بالمئة من العاملين في ذلك الربع، ويبدأ من الحافة {edge}، وينقسم إلى نسبة السعوديين ونسبة غير السعوديين.',

    'change.title': 'التغيّر في عدد العاملين بين أول ربع وآخر ربع',
    'change.question': 'أي فئات العاملين ازدادت وأيها انخفضت؟',
    'change.unit': 'التغيّر في عدد العاملين بالنسبة المئوية',
    'change.desc':
      'رسم بأشرطة عددها {n}. يعرض كل شريط التغيّر في عدد العاملين بين {from} و{to} بالنسبة المئوية. الشريط المتجه إلى {pos} يعني زيادة، والشريط المتجه إلى {neg} يعني انخفاضاً. يشير الخط الأوسط إلى الصفر.',

    'sum.line.moved': '{name}: من {v0} في {q0} إلى {v1} في {q1}، أي بتغيّر قدره {delta}.',
    'sum.line.same': '{name}: {v0} في {q0} وفي {q1}، أي دون تغيّر.',
    'sum.line.range': 'أدنى ربع هو {qmin} ({vmin}) وأعلى ربع هو {qmax} ({vmax}).',
    'sum.employees':
      'إجمالي العاملين في السياحة: من {t0} في {q0} إلى {t1} في {q1}، أي بتغيّر قدره {dt} ({dtp}). وتغيّر عدد العاملين السعوديين بمقدار {ds}، وغير السعوديين بمقدار {dn}. كل شريط يمثل عدداً لربع واحد، فلا يصح جمع الأشرطة معاً.',
    'sum.share':
      'كان السعوديون يشكلون {s0} من العاملين في السياحة في {q0}، و{s1} في {q1}، أي بتغيّر قدره {d}. {shape} وكانت أعلى نسبة في {qmax} ({smax}) وأدناها في {qmin} ({smin}).',
    'sum.share.falling': 'انخفضت النسبة من كل ربع إلى الذي يليه.',
    'sum.share.rising': 'ارتفعت النسبة من كل ربع إلى الذي يليه.',
    'sum.share.mixed': 'ارتفعت النسبة بين بعض الأرباع وانخفضت بين أخرى.',
    'sum.change':
      'بين {q0} و{q1}، تغيّر إجمالي العاملين بنسبة {t}، والعاملون السعوديون بنسبة {s}، وغير السعوديين بنسبة {n}. المقارنة بين أول ربع وآخر ربع فقط.',

    'lbl.line': '{series}، {q}: {value}',
    'lbl.stack': '{q}: العاملون السعوديون {a}؛ العاملون غير السعوديين {b}؛ الإجمالي {c}',
    'lbl.share': '{q}: السعوديون {a} من العاملين؛ وغير السعوديين {b}',
    'lbl.change': '{group}: {pct}، من {a} إلى {b} عاملاً',

    'src.title': 'مصدر البيانات وحدودها',
    'src.publisher': 'الجهة الناشرة',
    'src.publication': 'المنشور',
    'src.retrieved': 'تاريخ الحصول عليه',
    'src.link': 'افتح المنشور في موقع الجهة الناشرة',
    'src.scope': 'النطاق',
    'src.method': 'الطريقة',
    'src.check': 'كيف جرى التحقق من القيم',
    'src.reuse': 'إعادة الاستخدام',
    'src.figures': 'الأشكال المستخدمة',
    'src.figure': 'الشكل {fig}، الصفحة {page}',
    'src.measure.occupancy': 'الإشغال',
    'src.measure.stay_nights': 'متوسط الإقامة',
    'src.measure.employees': 'العاملون',
    'src.limits': 'الحدود',
    'src.measures':
      'يشمل الإشغال ومتوسط الإقامة مرافق الضيافة السياحية المرخصة في المنشور. وتعبّر أرقام «الشقق» عن الشقق الفندقية ومرافق الضيافة الأخرى.',
    'src.publisherName': 'الهيئة العامة للإحصاء (GASTAT)',
    'src.scopeText': 'بيانات مجمّعة على المستوى الوطني من {from} إلى {to}. دراسة تاريخية وليست توقعاً لسوق اليوم.',
    'src.methodText': 'نُقلت القيم يدوياً من الأشكال {figs}. يجب مطابقة ملف CSV مع الأشكال المذكورة قبل أي تحديث.',
    'src.checkText':
      'تعذّر الوصول إلى مستند الجهة الناشرة لأن مهلة الاتصال انتهت. جرى التحقق من القيم مقابل نسخة من منشور الهيئة على موقع آخر، بما في ذلك رسومها البيانية. هذه النسخة ليست الجهة الناشرة.',
    'src.reuseText': 'يتضمن المشروع إحصاءات مجمّعة منقولة فقط. يبقى المنشور الكامل على موقع الجهة الناشرة.',
    'limit.city': 'لا تستطيع هذه السلسلة الوطنية تحديد الطلب في مدينة بعينها، ولا تفسير الفرق بين إشغال الفنادق وإشغال الشقق.',
    'limit.stock': 'عدد العاملين رصيد ربع سنوي، ولا يجوز جمعه عبر الأرباع.',
    'limit.average': 'الإشغال نسبة منشورة أصلاً، لذلك فإن المتوسط غير المرجّح لا يعطي عدد ليالي الغرف المشغولة على المستوى الوطني.',
    'limit.cause': 'لا تدعم هذه العينة أي ادعاء سببي ولا توقعاً ولا اختبار دلالة.',
    'limit.count': 'تحتوي البيانات على {count} ملاحظات ربع سنوية.',
    'limit.pp': 'يُعبَّر عن الفرق بين نسبتي إشغال بالنقاط المئوية.',
    'limit.aggregate': 'هذه مقاييس منشورة مجمّعة، وليست سجلات على مستوى الضيف.',
    'limit.figure3':
      'يذكر عنوان الشكل 3 في المنشور الفترة 2023-2024، لكن تسميات محوره تمتد من الربع الأول 2024 إلى الربع الأول 2025. تتبع البيانات تسميات المحور. جرى التحقق بالنظر من قيمتي مدة إقامة الفنادق في أول السلسلة، لأن استخراج النص قد يغيّر ترتيب تسميات الرسم.',
    'limit.recent': 'توجد إصدارات أحدث من الهيئة؛ وهذه مقارنة تاريخية محدودة.',
    'limit.vacancies': 'هذه أرقام مجمّعة على المستوى الوطني، وليست عدداً للوظائف الشاغرة.',

    'kb.title': 'لوحة المفاتيح',
    'kb.intro': 'يمكن استخدام كل ما في هذه الصفحة دون فأرة. تعمل هذه المفاتيح في الرسوم البيانية.',
    'kb.key': 'المفتاح',
    'kb.does': 'ما يفعله',
    'kb.or': 'أو',
    'kb.tab': 'الانتقال إلى العنصر التالي أو الرسم التالي. كل رسم محطة واحدة، وتتنقل مفاتيح الأسهم داخله.',
    'kb.shift-tab': 'الرجوع إلى العنصر السابق أو الرسم السابق.',
    'kb.inline-next': 'الربع التالي في اتجاه القراءة، أو الشريط التالي.',
    'kb.inline-prev': 'الربع السابق، أو الشريط السابق.',
    'kb.block-next': 'في الرسوم الخطية: الخط الآخر في الربع نفسه. في رسوم الأشرطة: الشريط التالي.',
    'kb.block-prev': 'في الرسوم الخطية: الخط الآخر في الربع نفسه. في رسوم الأشرطة: الشريط السابق.',
    'kb.first': 'أول ربع في الخط، أو أول شريط.',
    'kb.last': 'آخر ربع في الخط، أو آخر شريط.',
    'kb.activate': 'تفعيل الزر المحدد، مثل «عرض كجدول».',
    'kb.radio': 'تغيير الخيار المحدد داخل اللغة أو الأرقام أو المظهر.',

    'about.title': 'عن هذا المشروع',
    'about.text':
      'أنشأتُ هذه اللوحة كمشروع في ملف أعمالي لعرض الأرقام الرسمية نفسها بشكل يناسب مستخدمي لوحة المفاتيح وقارئات الشاشة وقراء العربية. كُتب النص العربي لهذا المشروع ولم يراجعه قارئ متمكن من العربية. لم أستخدم قارئ شاشة، ولم يختبر أحد اللوحة بصفته مستخدماً. يبيّن مجلد التقارير ما جرى قياسه في المتصفح وما لم يُقَس.'
  };

  var strings = { en: en, ar: ar };

  function placeholders(text) {
    var names = [];
    var pattern = /\{(\w+)\}/g;
    var match;
    while ((match = pattern.exec(text)) !== null) names.push(match[1]);
    return names.sort();
  }

  /* t('en', 'page.title', { from: 'Q1 2024', to: 'Q1 2025' }) */
  function t(lang, key, values) {
    var table = strings[lang];
    if (!table) throw new RangeError('Unknown language: ' + lang);
    if (!Object.prototype.hasOwnProperty.call(table, key)) {
      throw new RangeError('Missing text for ' + lang + ': ' + key);
    }
    return table[key].replace(/\{(\w+)\}/g, function (whole, name) {
      if (!values || !Object.prototype.hasOwnProperty.call(values, name)) {
        throw new RangeError('Missing value {' + name + '} for ' + lang + ': ' + key);
      }
      return String(values[name]);
    });
  }

  return { strings: strings, t: t, placeholders: placeholders };
});
