export interface EducationItem {
  institution: string;
  program: string;
  years: string;
}

export interface ExperienceItem {
  id: string;
  organization: string;
  role: string;
  period: string;
  /** Optional explicit YYYY-MM overrides; otherwise parsed automatically from `period`. */
  startDate?: string;
  endDate?: string;
  location: string;
  disciplines: string[];
  summary: string;
  highlights: string[];
  metrics: string;
}

export interface ShowcaseItem {
  id: string;
  title: string;
  category: string;
  period?: string;
  detail: string;
  disciplines?: string[];
  highlights?: string[];
  metrics?: string;
  link?: string;
  linkLabel?: string;
}

export interface PortfolioProfile {
  name: string;
  role: string;
  location: string;
  educationBadge: string;
  summaryHeadline: string;
  summaryBody: string;
  coreStack: string;
  education: EducationItem[];
  email: string;
  phoneDisplay: string;
  phoneHref: string;
  linkedinUrl: string;
  linkedinHandle: string;
  cvPdfUrl: string;
  languages: string;
  interests: string;
  experiences: ExperienceItem[];
  showcaseItems: ShowcaseItem[];
}

export type ChapterId = 'summary' | 'experience' | 'showcase' | 'contact';

export interface ChapterDefinition {
  id: ChapterId;
  indexLabel: string;
  label: string;
  timeLabel: string;
  phaseLabel: string;
  stop: number;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function parseDateValue(raw?: string): number {
  if (!raw) return 0;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return 0;
  if (/(present|current|now|ongoing)/.test(normalized)) {
    return Number.MAX_SAFE_INTEGER;
  }

  // ISO format: YYYY-MM or YYYY
  const isoMatch = /^(\d{4})(?:-(\d{1,2}))?/.exec(normalized);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = isoMatch[2] ? Number(isoMatch[2]) : 12;
    return year * 12 + month;
  }

  // Human-readable format: "Nov 2022", "May 2027", "2024"
  const yearMatch = /\b(\d{4})\b/.exec(normalized);
  if (!yearMatch) return 0;
  const year = Number(yearMatch[1]);

  let month = 12;
  for (const [token, idx] of Object.entries(MONTH_INDEX)) {
    if (new RegExp(`\\b${token}\\b`).test(normalized)) {
      month = idx;
      break;
    }
  }
  return year * 12 + month;
}

function getExperienceSortKeys(item: ExperienceItem): { end: number; start: number } {
  const parts = item.period.split(/\s*(?:–|—|-|\bto\b)\s*/i);
  const parsedStart = parseDateValue(item.startDate ?? parts[0]);
  const parsedEnd = parseDateValue(item.endDate ?? parts[1] ?? parts[0]);
  return { end: parsedEnd, start: parsedStart };
}

/**
 * Automatically sorts experiences reverse-chronologically (most recent first / leftmost).
 * You can add or edit entries in RAW_EXPERIENCES in any order.
 */
function sortExperiencesChronologically(items: ExperienceItem[]): ExperienceItem[] {
  return [...items].sort((a, b) => {
    const ka = getExperienceSortKeys(a);
    const kb = getExperienceSortKeys(b);
    if (kb.end !== ka.end) return kb.end - ka.end;
    return kb.start - ka.start;
  });
}

// Add, edit, or reorder freely — automatically sorted most-recent-first on build
const RAW_EXPERIENCES: ExperienceItem[] = [
  {
    id: 'budpal-capstone',
    organization: 'Capstone Project with BudPal',
    role: 'Data Engineer, Team Lead',
    period: 'Sep 2026 – May 2027',
    location: 'Montreal, Canada',
    disciplines: ['Python', 'SQL', 'Power BI', 'XGBoost'],
    summary:
      'Leading database architecture and forecasting pipelines to power customer segmentation and Canada-wide service expansion.',
    highlights: [
      'Architecting a structured database to support data-driven customer segmentation and Canada-wide service expansion.',
      'Building end-to-end SQL and Python data engineering pipelines paired with Power BI dashboards and XGBoost forecasting models.',
    ],
    metrics: 'Team Lead · SQL & Python · XGBoost',
  },
  {
    id: 'air-canada',
    organization: 'Air Canada',
    role: 'Application Support Analyst (Revenue Mgmt) & Business Analyst (Cargo AI)',
    period: 'Nov 2022 – Apr 2025',
    location: 'Montreal, Canada',
    disciplines: ['SQL', 'Databricks', 'Snowflake', 'Power BI'],
    summary:
      'Delivered 20+ Agile application enhancements across Revenue Management and Cargo AI while serving as primary liaison between IT, BI, and commercial teams.',
    highlights: [
      'Gathered requirements from Revenue Operations stakeholders and authored Jira user stories with IT Product Owners and vendors to ship 20+ enhancements.',
      'Resolved high-priority operational issues and enabled data-informed commercial strategies using SQL, Databricks, and Snowflake.',
      'Designed Power BI dashboards monitoring application and AI solution performance for leadership decision-making.',
      'Facilitated stakeholder workshops and UAT sessions for the new Sabre pricing platform, synthesizing 50+ user feedback points and renewing Confluence onboarding docs.',
    ],
    metrics: '20+ enhancements · 50+ UAT insights',
  },
  {
    id: 'rogers-communications',
    organization: 'Rogers Communication Inc.',
    role: 'New Grad Leadership Development Program, Data & Business Analyst',
    period: 'Dec 2021 – Jun 2022',
    location: 'Montreal, Canada',
    disciplines: ['Azure Databricks', 'SQL / Scala', 'Hadoop', 'Power BI'],
    summary:
      'Analyzed 100M+ monthly records on Azure Databricks to automate churn insights, helping cut Connected Home churn by 1M in 6 months.',
    highlights: [
      'Leveraged SQL and Scala on Azure Databricks across 100M+ monthly records, automating churn insights and reducing Connected Home churn by 1M in 6 months.',
      'Migrated 50GB of customer data between Hadoop systems and built Power BI reports optimizing Marketing’s Atlantic region expansion.',
      'Delivered ad-hoc SAS Enterprise Guide and Oracle SQL (Hadoop) reports tracking Disney+ offer redemption and Ignite TV app launches.',
      'Built a B&P competitive analysis program with 31 industry reports, reducing call volume by 350K minutes in 6 months.',
    ],
    metrics: '100M+ records/mo · 1M churn cut · 350K mins saved',
  },
];

export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: 'Ruilei Ma',
  role: 'Analytics & Data Engineering',
  location: 'Montreal, Canada',
  educationBadge: 'McGill MMA ’27 · HEC Montreal BBA',
  summaryHeadline: 'Turning complex operational data into clear commercial decisions.',
  summaryBody:
    'Master of Management in Analytics candidate at McGill University (Entrance Scholarships) with analytics and business transformation experience at Air Canada and Rogers Communications.',
  coreStack: 'Python · SQL · Power BI · Databricks · Snowflake · Azure',
  education: [
    {
      institution: 'McGill University · Desautels Faculty of Management',
      program: 'Master of Management in Analytics · Entrance Scholarships',
      years: '2026 – 2027',
    },
    {
      institution: 'HEC Montreal',
      program: 'BBA, Business Analysis & Data Science',
      years: '2017 – 2021',
    },
  ],
  email: 'ruilei.ma@mail.mcgill.ca',
  phoneDisplay: '(819) 979-3899',
  phoneHref: 'tel:+18199793899',
  linkedinUrl: 'https://www.linkedin.com/in/ruileima',
  linkedinHandle: 'linkedin.com/in/ruileima',
  cvPdfUrl: '/assets/aistudio/MMA-Ruilei-Ma_01da6d9f.pdf',
  languages: 'English · French · Mandarin (Fluent)',
  interests: 'Formula 1 · Hospitality · Aviation',
  experiences: sortExperiencesChronologically(RAW_EXPERIENCES),
  showcaseItems: [
    {
      id: 'technical-stack',
      title: 'Technical Stack & Modeling',
      category: 'Skills',
      period: 'Production & Academic',
      detail:
        'Python, SQL, Power BI, Excel, Databricks, Snowflake, Azure, XGBoost, and Random Forest.',
      disciplines: ['Python', 'SQL', 'Power BI', 'Databricks', 'Snowflake', 'Azure', 'XGBoost'],
      highlights: [
        'Data engineering and large-scale querying across SQL, Python, Scala, Azure Databricks, Snowflake, and Hadoop.',
        'Predictive modeling and experimentation with XGBoost, Random Forest, and structured segmentation pipelines.',
        'Executive BI reporting and KPI monitoring in Power BI and Excel for commercial and leadership teams.',
      ],
      metrics: 'Python · SQL · Cloud Data Warehouses · ML',
    },
    {
      id: 'analytics-practice',
      title: 'Analytics & Delivery Practice',
      category: 'Competencies',
      period: 'Aviation & Telecom',
      detail:
        'Requirements gathering, stakeholder liaison, change management, and end-to-end data engineering across aviation and telecom.',
      disciplines: ['Requirements', 'Agile / Jira', 'UAT Facilitation', 'Change Management'],
      highlights: [
        'Translated commercial operations needs into 20+ shipped Agile enhancements alongside IT Product Owners and external vendors.',
        'Facilitated cross-functional UAT sessions and workshops, synthesizing 50+ structured user feedback insights into platform rollouts.',
        'Authored Confluence onboarding documentation and executive playbooks to accelerate adoption across technical and business teams.',
      ],
      metrics: '20+ enhancements · 50+ UAT insights · Trilingual',
    },
    {
      id: 'previous-projects',
      title: 'Previous Projects',
      category: 'Selected Work',
      period: '2021 – 2027',
      detail:
        'BudPal customer segmentation & XGBoost forecasting pipeline (McGill MMA), Sabre pricing UAT & Cargo AI BI dashboards (Air Canada), and automated 100M+ record churn analytics (Rogers).',
      disciplines: ['XGBoost', 'SQL / Python', 'Power BI', 'Azure Databricks'],
      highlights: [
        'BudPal Capstone (McGill MMA): Leading database architecture, Python/SQL pipelines, Power BI dashboards, and XGBoost forecasting to guide Canada-wide expansion.',
        'Sabre Pricing & Cargo AI (Air Canada): Built Power BI performance dashboards for AI solutions and led UAT feedback synthesis for the new Sabre pricing platform.',
        'Connected Home Churn Analytics (Rogers): Automated churn insights over 100M+ monthly records on Azure Databricks, helping reduce churn by 1M in 6 months.',
      ],
      metrics: '100M+ records/mo · 1M churn cut · Team Lead',
    },
  ],
};

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'summary',
    indexLabel: '01',
    label: 'Summary',
    timeLabel: '05:30',
    phaseLabel: 'First Light',
    stop: 0,
  },
  {
    id: 'experience',
    indexLabel: '02',
    label: 'Experience',
    timeLabel: '11:15',
    phaseLabel: 'Daylight',
    stop: 1 / 3,
  },
  {
    id: 'showcase',
    indexLabel: '03',
    label: 'Showcase',
    timeLabel: '17:00',
    phaseLabel: 'Dusk',
    stop: 2 / 3,
  },
  {
    id: 'contact',
    indexLabel: '04',
    label: 'Contact',
    timeLabel: '22:45',
    phaseLabel: 'Nocturne',
    stop: 1,
  },
];
