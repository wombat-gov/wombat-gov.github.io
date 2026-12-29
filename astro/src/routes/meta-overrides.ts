import type { Locale } from '../i18n/routes';

interface MetaOverride {
  title?: string;
  seoTitle?: string;
  description?: string;
}

/**
 * Search/social metadata that is intentionally richer than the copy inherited
 * from Jekyll. Keep this list small and page-specific; titles are still given
 * the " · Wombat" suffix by the SEO builder.
 */
export const META_OVERRIDES: Record<string, Partial<Record<Locale, MetaOverride>>> = {
  about: {
    en: {
      description:
        'The people, mission and history behind Wombat — an open, cloud-agnostic framework for sovereign, secure and audit-ready architecture.',
    },
    de: {
      description:
        'Die Menschen, Mission und Geschichte hinter Wombat — einem offenen, cloud-agnostischen Framework für souveräne, sichere und auditbereite Architektur.',
    },
    fr: {
      description:
        "Les personnes, la mission et l'histoire derrière Wombat — un framework ouvert et cloud-agnostique pour une architecture souveraine, sécurisée et prête pour l'audit.",
    },
    nl: {
      description:
        'De mensen, missie en geschiedenis achter Wombat — een open, cloud-agnostisch framework voor soevereine, veilige en auditklare architectuur.',
    },
    es: {
      description:
        'Las personas, la misión y la historia detrás de Wombat: un framework abierto y agnóstico de nube para una arquitectura soberana, segura y lista para auditoría.',
    },
    it: {
      description:
        "Le persone, la missione e la storia dietro Wombat — un framework aperto e cloud-agnostico per un'architettura sovrana, sicura e pronta per l'audit.",
    },
    pl: {
      description:
        'Ludzie, misja i historia stojące za Wombat — otwartym, niezależnym od chmury frameworkiem dla suwerennej, bezpiecznej i gotowej do audytu architektury.',
    },
    pt: {
      description:
        'As pessoas, a missão e a história por trás do Wombat — um framework aberto e agnóstico de nuvem para uma arquitetura soberana, segura e pronta para auditoria.',
    },
  },
  roadmap: {
    en: {
      description:
        'The public Wombat roadmap: framework, controls, tooling and community milestones from 2026 to 2030.',
    },
    de: {
      description:
        'Die öffentliche Wombat-Roadmap: Meilensteine für Framework, Controls, Tooling und Community von 2026 bis 2030.',
    },
    fr: {
      description:
        "La feuille de route publique de Wombat : jalons du framework, des contrôles, de l'outillage et de la communauté de 2026 à 2030.",
    },
    nl: {
      description:
        'De openbare Wombat-roadmap: mijlpalen voor framework, controls, tooling en community van 2026 tot 2030.',
    },
    es: {
      description:
        'La hoja de ruta pública de Wombat: hitos del framework, los controles, las herramientas y la comunidad de 2026 a 2030.',
    },
    it: {
      description:
        'La roadmap pubblica di Wombat: milestone per framework, controlli, tooling e community dal 2026 al 2030.',
    },
    pl: {
      description:
        'Publiczna roadmapa Wombat: kamienie milowe frameworku, kontroli, narzędzi i społeczności w latach 2026–2030.',
    },
    pt: {
      description:
        'O roadmap público do Wombat: marcos do framework, controles, ferramentas e comunidade de 2026 a 2030.',
    },
  },
  wombat: {
    en: {
      description:
        'Explore the Wombat control room: run a live check, inspect the eight pillars and see how the framework scores an architecture.',
    },
    de: {
      description:
        'Entdecke den Wombat-Kontrollraum: Starte einen Live-Check, prüfe die acht Säulen und sieh, wie das Framework eine Architektur bewertet.',
    },
  },
  blog: {
    en: {
      description:
        'Updates, insights and new content around Wombat: cloud architecture, sovereignty, governance and the open-source community.',
    },
    de: {
      description:
        'Updates, Einblicke und neue Inhalte rund um Wombat: Cloud-Architektur, Souveränität, Governance und die Open-Source-Community.',
    },
  },
  'blog_category_best-practices': {
    en: {
      description:
        'Practical Wombat best practices for cloud architecture, governance and platform engineering.',
    },
    de: {
      description:
        'Praktische Wombat-Best-Practices für Cloud-Architektur, Governance und Plattform-Engineering.',
    },
  },
  'blog_category_cloud': {
    en: {
      description:
        'Articles on sovereign cloud architecture, provider comparisons and multi-cloud operations.',
    },
    de: {
      description:
        'Artikel zu souveräner Cloud-Architektur, Provider-Vergleichen und Multi-Cloud-Betrieb.',
    },
  },
  'blog_category_governance': {
    en: {
      description:
        'Articles on open governance, RFCs and community decisions in the Wombat project.',
    },
    de: {
      description:
        'Artikel zu offener Governance, RFCs und Community-Entscheidungen im Wombat-Projekt.',
    },
  },
  'blog_category_open-source': {
    en: {
      description:
        'Articles on open-source strategy, licensing and community-driven cloud frameworks.',
    },
    de: {
      description:
        'Artikel zu Open-Source-Strategie, Lizenzierung und community-getriebenen Cloud-Frameworks.',
    },
  },
  'cloud_open-telekom-cloud': {
    en: {
      description:
        'Open Telekom Cloud is covered in the WOMBATpass region map. Apply the sovereignty and residency lens to your assessment.',
    },
  },
  'post:60-days': {
    en: { seoTitle: '60 Days to Frankfurt — Why WAF++ Matters' },
    de: { seoTitle: '60 Tage bis Frankfurt — Warum WAF++ zählt' },
  },
  'post:waf-new-approach': {
    en: { seoTitle: 'WAF++ — A New Approach to Multi-Cloud' },
    de: { seoTitle: 'WAF++ — Ein neuer Ansatz für Multi-Cloud' },
  },
  controls: {
    fr: { seoTitle: 'Contrôles Wombat — couverture pays et réglementation' },
    de: { seoTitle: 'Wombat-Controls — Länder- und Regulierungsabdeckung' },
  },
};
