/* ==========================================================
   إعدادات موقع عطر الشرق
   ----------------------------------------------------------
   عدّل من هنا فقط: الأسعار، العروض، أرقام التواصل، الشحن.
   لا تحتاج لتغيير أي كود آخر.
   ========================================================== */
window.ATR_CONFIG = {
  brand: "عطر الشرق",
  currency: "ج.م",

  /* ---------- التواصل ---------- */
  whatsapp: "201028278500",          // رقم الواتساب بصيغة دولية بدون +
  phoneDisplay: "01028278500",

  /* ---------- استقبال الطلبات على الإيميل (FormSubmit) ---------- */
  orderEndpoint: "https://formsubmit.co/Mohamed.elhadedy220@gmail.com",

  /* ---------- الشحن ----------
     shippingFee: 0  يعني لا تتم إضافة مبلغ شحن للإجمالي (يظهر "يُحدد عند التأكيد").
     لو عايز تضيف رسوم شحن ثابتة اكتب الرقم، ولو عايز شحن مجاني فوق مبلغ معين
     اكتب المبلغ في freeShippingFrom.                                      */
  shippingFee: 0,
  freeShippingFrom: 0,
  shippingNote: "الشحن يُحدد عند تأكيد الطلب",

  /* ---------- طرق الدفع ----------
     لو عايز تضيف "الدفع عند الاستلام" ضيف سطر جديد:
     { id: "cod", label: "الدفع عند الاستلام", icon: "fa-hand-holding-usd" }          */
  payments: [
    { id: "vodafone", label: "فودافون كاش", number: "01028278500", icon: "fa-mobile-alt" },
    { id: "instapay", label: "إنستا باي",   number: "01028278500", icon: "fa-university" },
    { id: "cod",      label: "الدفع عند الاستلام", icon: "fa-hand-holding-usd" }
  ],

  /* ---------- الأحجام والأسعار ---------- */
  sizes: [
    { ml: 30,  eco: { price: 100, img: "imgs/popular-30.webp"  }, premium: { price: 150, img: "imgs/premium-30.webp"  } },
    { ml: 50,  eco: { price: 200, img: "imgs/popular-50.webp"  }, premium: { price: 250, img: "imgs/premium-50.webp"  }, featured: true },
    { ml: 100, eco: { price: 300, img: "imgs/popular-100.webp" }, premium: { price: 350, img: "imgs/premium-100.webp" } }
  ],

  /* ---------- البلي (عطور زيتية) ---------- */
  bolia: [
    { id: "bolia-s", label: "بلية صغيرة", price: 30 },
    { id: "bolia-m", label: "بلية وسط",   price: 50 },
    { id: "bolia-l", label: "بلية كبيرة", price: 70 }
  ],

  /* ---------- العروض ---------- */
  offers: [
    {
      id: "trial", name: "عرض التجربة", count: 1, price: 250, oldPrice: 0, icon: "fa-flask",
      features: ["زجاجة 50 مللى من اختيارك", "عينة مجانية لعطر آخر لإستكشافه", "تغليف بسيط وأنيق", "شحن قياسي"]
    },
    {
      id: "duo", name: "الثنائي المميز", count: 2, price: 450, oldPrice: 500, icon: "fa-gem", popular: true,
      features: ["زجاجتين 50 مللى من اختيارك", "عينة 25 مللى برفيوم جديد", "تغليف بسيط وأنيق", "شحن مجانى بالكامل"]
    },
    {
      id: "royal", name: "المجموعة الملكية كاملة", count: 3, price: 600, oldPrice: 750, icon: "fa-crown",
      features: ["ثلاث زجاجات 50 مللى من اختيارك", "مجموعة عينات لكل إصداراتنا الجديدة", "تغليف بسيط وأنيق", "شحن سريع ومجاني"]
    }
  ],

  /* ---------- الأكثر مبيعاً ---------- */
  bestSellers: [
    { name: "خمرة",          img: "imgs/gallery-01.webp" },
    { name: "سوفاج",         img: "imgs/gallery-02.webp" },
    { name: "فيرزاتشي",      img: "imgs/gallery-03.webp" },
    { name: "سكاندل",        img: "imgs/gallery-04.webp" },
    { name: "أوليمبيا",      img: "imgs/gallery-05.webp" },
    { name: "جود جيرل",      img: "imgs/gallery-06.webp" },
    { name: "عود مضاوى",     img: "imgs/gallery-07.webp" },
    { name: "عود كلمات",     img: "imgs/gallery-08.webp" },
    { name: "مسك الرمان",    img: "imgs/gallery-09.webp" }
  ]
};
