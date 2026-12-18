export type Project = {
	slug: string;
	title: string;
	type: string;
	image: string;
	images: string[];
	video: string;
	videoType?: "youtube";
	videoPublishedAt: string;
	articleUrl: string;
	description: string;
	location: string;
	workType: string;
	details: string;
	results: string[];
};

export const projects: Project[] = [
	{
		slug: "elevator-openings-al-wissam-taif",
		title: "عمل فتحات المصاعد — حي الوسام، الطائف | خبراء القص والتخريم",
		type: "قص فتحات مصاعد",
		image: "/images/projects/عمل فتحات مصاعد حي الوسام الطائف.jpg",
		images: ["/images/projects/عمل فتحات مصاعد حي الوسام الطائف.jpg"],
		video: "https://www.youtube.com/embed/m2L8BRAUFqo",
		videoType: "youtube",
		videoPublishedAt: "2026-12-13T04:49:56-08:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/qass-watakhreem-al-kharasana-w-fath-fathat-almasaed-wal-asaansir-bijeddah",
		description:
			"يوثق الفيديو أعمال فتح فتحات المصاعد في حي الوسام بمدينة الطائف، ضمن مشاريع خبراء القص والتخريم.",
		location: "الطائف - حي الوسام",
		workType: "فتح فتحات مصاعد",
		details:
			"يوثق المشروع تنفيذ أعمال فتح فتحات المصاعد في حي الوسام بالطائف، باستخدام أساليب قص الخرسانة المناسبة لمتطلبات الموقع.",
		results: [
			"تنفيذ فتحات للمصاعد في حي الوسام بالطائف",
			"توثيق أعمال المشروع بالفيديو",
			"استخدام معدات قص الخرسانة المناسبة لمتطلبات الموقع",
		],
	},
	{
		slug: "concrete-cutting-drilling-quraysh-makkah",
		title: "مشروع قص وتخريم الخرسانة بحي قريش مكة | خبراء القص والتخريم",
		type: "قص عمود خرساني بمنشار جداري",
		image: "/images/services/منشار.png",
		images: ["/images/services/منشار.png"],
		video: "https://www.youtube.com/embed/uDRkrIGBOFM",
		videoType: "youtube",
		videoPublishedAt: "2026-12-10T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/concrete-cutting-makkah",
		description:
			"قص عمود خرساني داخل مبنى سكني بحي قريش في مكة، بمنشار جداري مثبت على سكة لقص دقيق دون تكسير الجدران المجاورة، مع تجهيز الموقع وإدارة الغبار. للاستفسار: 0565883781.",
		location: "مكة المكرمة - حي قريش",
		workType: "قص عمود خرساني بمنشار جداري على سكة",
		details:
			"ضمن أعمال تعديل مبنى سكني بحي قريش في مكة، جُهّز موقع العمل وثُبّت المنشار الجداري على سكة لتنفيذ قص العمود الخرساني بدقة. روعي الحفاظ على الجدران المجاورة من التكسير، مع تنظيم الموقع وإدارة الغبار أثناء التنفيذ.",
		results: [
			"قص دقيق لعمود خرساني بمنشار جداري على سكة",
			"الحفاظ على الجدران المجاورة من التكسير",
			"تجهيز موقع العمل وإدارة الغبار",
		],
	},
	{
		slug: "large-diameter-concrete-pipe-wire-cutting-taif",
		title: "مشروع قص مواسير خرسانية كبيرة القطر باستخدام الواير الماسي بالطائف | خبراء القص والتخريم",
		type: "قص مواسير بالواير الماسي",
		image: "/images/projects/مشروع قص مواسير خرسانية كبيرة القطر باستخدام الواير الماسي بالطائف.jpeg",
		images: ["/images/projects/مشروع قص مواسير خرسانية كبيرة القطر باستخدام الواير الماسي بالطائف.jpeg"],
		video: "https://www.youtube.com/embed/eoaztKw3QT4",
		videoType: "youtube",
		videoPublishedAt: "2026-10-26T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/diamond-wire-concrete-cutting-taif",
		description: "تنفيذ قص مواسير خرسانية كبيرة القطر باستخدام تقنية الواير الماسي في الطائف، بمعدات متخصصة تناسب طبيعة المشروع.",
		location: "الطائف - المملكة العربية السعودية",
		workType: "قص مواسير خرسانية كبيرة القطر بالواير الماسي",
		details:
			"شمل المشروع قص مواسير خرسانية كبيرة القطر في الطائف باستخدام تقنية الواير الماسي، مع تجهيز موقع العمل واختيار أسلوب القص المناسب لطبيعة المواسير ومتطلبات المشروع.",
		results: [
			"قص مواسير خرسانية كبيرة القطر",
			"استخدام تقنية الواير الماسي المناسبة للمشروع",
			"تنظيم موقع العمل بما يتناسب مع متطلبات التنفيذ",
		],
	},
	{
		slug: "concrete-floor-cutting-quwaizah-jeddah",
		title: "مشروع قص أرضيات خرسانية بحي قويزة جدة | خبراء القص والتخريم",
		type: "قص أرضيات خرسانية",
		image: "/images/projects/قص أرضيات خرسانية بحي قويزة جدة.jpg.jpeg",
		images: ["/images/projects/قص أرضيات خرسانية بحي قويزة جدة.jpg.jpeg"],
		video: "https://www.youtube.com/embed/5GMlwBRy0xM",
		videoType: "youtube",
		videoPublishedAt: "2026-10-26T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/floor-concrete-cutting-jeddah",
		description: "تنفيذ أعمال قص أرضيات خرسانية في حي قويزة بجدة باستخدام معدات متخصصة وبما يلائم متطلبات المشروع.",
		location: "جدة - حي قويزة",
		workType: "قص أرضيات خرسانية",
		details:
			"شمل المشروع قص أرضيات خرسانية في حي قويزة بجدة، مع تحديد مسار القص وتنفيذ العمل باستخدام المعدات المناسبة لطبيعة الأرضية.",
		results: [
			"تنفيذ قص الأرضيات وفق متطلبات المشروع",
			"استخدام معدات متخصصة لقص الخرسانة",
			"تنظيم موقع العمل أثناء التنفيذ",
		],
	},
	{
		slug: "concrete-base-cutting-al-mahjar-jeddah",
		title: "مشروع قص قاعدة خرسانية بحي المحجر جدة | خبراء القص والتخريم",
		type: "قص قاعدة خرسانية",
		image: "/images/projects/قص-قاعدة-خرسانية-حي-المحجر-جدة.jpg",
		images: ["/images/projects/قص-قاعدة-خرسانية-حي-المحجر-جدة.jpg"],
		video: "https://www.youtube.com/embed/o86ZVYGdXW0",
		videoType: "youtube",
		videoPublishedAt: "2026-12-09T05:28:29-08:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/qass-khrsana-bil-manshar-al-mas-bijeddah",
		description: "مشروع قص قاعدة خرسانية في حي المحجر بجدة، ويوثق الفيديو المرفق جانبًا من أعمال التنفيذ.",
		location: "جدة - حي المحجر",
		workType: "قص قاعدة خرسانية",
		details: "تنفيذ أعمال قص قاعدة خرسانية في حي المحجر بمدينة جدة. يعرض الفيديو المرفق جانبًا من تنفيذ المشروع.",
		results: [
			"تنفيذ قص قاعدة خرسانية",
			"موقع المشروع: حي المحجر في جدة",
			"توثيق العمل عبر فيديو المشروع",
		],
	},
	{
		slug: "elevator-openings-al-balad-jeddah",
		title: "مشروع قص فتحات مصاعد بحي البلد جدة لمبنى سكني متعدد الطوابق",
		type: "قص فتحات مصاعد",
		image: "/images/projects/مشروع قص فتخات مصاعد بجدة .jpg.jpeg",
		images: ["/images/projects/مشروع قص فتخات مصاعد بجدة .jpg.jpeg"],
		video: "https://www.youtube.com/embed/pxiqJMSrPPA",
		videoType: "youtube",
		videoPublishedAt: "2026-10-26T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/qass-watakhreem-al-kharasana-w-fath-fathat-almasaed-wal-asaansir-bijeddah",
		description: "تنفيذ قص فتحات المصاعد في مبنى سكني متعدد الطوابق بحي البلد في جدة، باستخدام معدات متخصصة لتنفيذ الفتحات بدقة.",
		location: "جدة - حي البلد",
		workType: "قص فتحات مصاعد لمبنى سكني متعدد الطوابق",
		details:
			"شمل المشروع تنفيذ فتحات مصاعد في مبنى سكني متعدد الطوابق بحي البلد في جدة، مع تحديد حدود الفتحات واستخدام معدات قص الخرسانة المناسبة لطبيعة المبنى.",
		results: [
			"تنفيذ فتحات المصاعد وفق المقاسات المطلوبة",
			"استخدام معدات متخصصة لقص الخرسانة",
			"تنظيم موقع العمل أثناء التنفيذ",
		],
	},
	{
		slug: "core-drilling-jeddah",
		title: "مشروع فتح كور بجدة",
		type: "فتح كور",
		image: "/images/projects/فتح كور بجدة.jpg",
		images: [
			"/images/projects/فتح كور بجدة.jpg",
			"/images/projects/فتح كور بجدة1.jpg",
		],
		video: "https://www.youtube.com/embed/gRvYyYLZsxM",
		videoType: "youtube",
		videoPublishedAt: "2026-09-21T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/sharikat-fath-kor-bijeddah",
		description: "تنفيذ أعمال فتح كور في جدة بدقة عالية باستخدام معدات متخصصة للخرسانة.",
		location: "جدة - المملكة العربية السعودية",
		workType: "فتح كور بالخرسانة",
		details:
			"شمل العمل تنفيذ فتحات كور دقيقة في جدة حسب المقاسات المطلوبة، مع تحديد مواقع التخريم واستخدام المعدات المناسبة للحفاظ على محيط منطقة العمل.",
		results: [
			"تنفيذ فتحات دقيقة بالمقاسات المطلوبة",
			"استخدام معدات تخريم متخصصة للخرسانة",
			"تقليل التكسير والمحافظة على نظافة الموقع",
		],
	},
	{
		slug: "concrete-wall-cutting-jeddah",
		title: "مشروع قص جدران خرسانية بجدة",
		type: "قص جدران خرسانية",
		image: "/images/projects/قص جدران خرسانية بجدة.jpg",
		images: [
			"/images/projects/قص جدران خرسانية بجدة.jpg",
			"/images/projects/قص جدران خرسانية بجدة1.jpg",
		],
		video: "https://www.youtube.com/embed/eLF0Ma4F9UE",
		videoType: "youtube",
		videoPublishedAt: "2026-09-21T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/concrete-wall-cutting-jeddah-no-vibration",
		description: "تنفيذ أعمال قص جدران خرسانية في جدة بدقة عالية وباستخدام معدات قص متخصصة.",
		location: "جدة - المملكة العربية السعودية",
		workType: "قص جدران خرسانية",
		details:
			"شمل العمل قص جدران خرسانية في جدة وفق المقاسات المطلوبة، مع تحديد مسارات القص بدقة وتنفيذ العمل بطريقة منظمة تساعد على الحفاظ على الأجزاء المحيطة.",
		results: [
			"تنفيذ القص بالمقاسات المطلوبة بدقة عالية",
			"تقليل التكسير والاهتزاز أثناء العمل",
			"الحفاظ على نظافة وتنظيم موقع التنفيذ",
		],
	},
	{
		slug: "diamond-wire-concrete-cutting-jeddah",
		title: "مشروع قص خرسانة بالواير الماسي بجدة",
		type: "قص خرسانة بالواير الماسي",
		image: "/images/projects/قص خرسانة بالواير جدة.jpg",
		images: [
			"/images/projects/قص خرسانة بالواير جدة.jpg",
			"/images/projects/قص خرسانة بالواير جدة1.jpg",
		],
		video: "https://www.youtube.com/embed/NzoLpB1DcYQ",
		videoType: "youtube",
		videoPublishedAt: "2026-09-21T00:00:00+03:00",
		articleUrl: "https://www.cuttinganddrillingexperts.com/blog/diamond-wire-concrete-cutting-jeddah",
		description: "تنفيذ أعمال قص الخرسانة بالواير الماسي في جدة بدقة عالية وباستخدام معدات متخصصة.",
		location: "جدة - المملكة العربية السعودية",
		workType: "قص خرسانة بالواير الماسي",
		details:
			"شمل العمل تنفيذ قص خرسانة بالواير الماسي في جدة لفصل أجزاء خرسانية كبيرة بدقة وتنظيم، مع تجهيز منطقة العمل واستخدام المعدات المناسبة لطبيعة المشروع.",
		results: [
			"تنفيذ القص بالمقاسات المطلوبة بدقة عالية",
			"استخدام تقنية الواير الماسي لقص الكتل الخرسانية",
			"تقليل الاهتزاز والمحافظة على الأجزاء المحيطة",
		],
	},
];

export const projectTypes = ["الكل", "سكني", "تجاري", "صناعي", "تعليمي"] as const;

export type ProjectType = (typeof projectTypes)[number];