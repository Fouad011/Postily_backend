export interface ServiceNotice {
  title: { fr: string; ar: string };
  message: { fr: string; ar: string };
  mode: 'development_test';
}

export const SERVICE_NOTICE: ServiceNotice = {
  title: {
    fr: 'Service en cours de développement',
    ar: 'الخدمة قيد التطوير',
  },
  message: {
    fr: "Le service d'agent de candidature automatisée de Postily est actuellement en cours de développement et fonctionne en mode de test. Certaines fonctionnalités peuvent être incomplètes ou temporairement indisponibles. Merci de votre compréhension.",
    ar: 'خدمة وكيل الترشيح الآلي في بوستيلي قيد التطوير حالياً وتعمل في وضع الاختبار والتجربة. قد تكون بعض الميزات غير مكتملة أو غير متاحة مؤقتاً. نشكرك على تفهمكم.',
  },
  mode: 'development_test',
};
