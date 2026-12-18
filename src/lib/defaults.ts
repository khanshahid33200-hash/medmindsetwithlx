import type {
  AboutIntroContent,
  Announcement,
  CommunityContent,
  EducationalCategory,
  FounderContent,
  HeroContent,
  LegalDocumentContent,
  PdfResource,
  SimpleSectionContent,
  TestSeriesItem,
  WebsiteSettings,
  WhatWeTeachContent,
  WhyChooseUsContent,
  YouTubeVideo,
} from '@/types/database';

export const DEFAULT_SETTINGS: WebsiteSettings = {
  id: 'default',
  site_name: 'MED MINDSET WITH LX',
  tagline: 'Online Nursing Education & Government Examination Preparation',
  logo_url: '/logo.png',
  favicon_url: null,
  seo_title: 'MED MINDSET WITH LX | Nursing Education & Government Exam Preparation',
  seo_description:
    'Online nursing education and government nursing examination preparation platform led by Laxman Sir. Study materials, YouTube lectures, updates, and test series.',
  contact_email: 'contact@medmindsetwithlx.com',
  contact_phone: null,
  contact_location: 'India',
  whatsapp_url: 'https://chat.whatsapp.com/JU6suQs4UkbFhnam8MA03X?s=cl&p=a&iam=2',
  instagram_url: 'https://www.instagram.com/med_mindset_with_lx?jplx=MTEyeXZxbmoxazJqdA==',
  youtube_url: 'https://youtube.com/@med_mindsetwithlx?si=i5LrD4IzmVFFN2NW',
  youtube_channel_handle: '@med_mindsetwithlx',
  youtube_channel_id: null,
  footer_about:
    'MED MINDSET WITH LX (@Med_mindsetwithLx) is an online nursing education and government nursing examination preparation platform led by Laxman Sir.',
  footer_copyright: 'MED MINDSET WITH LX. All rights reserved.',
  last_youtube_sync_at: null,
  youtube_sync_status: 'never',
  youtube_sync_error: null,
  updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
};

export const DEFAULT_HERO: HeroContent = {
  eyebrow: 'MEDICAL EDUCATION PLATFORM',
  heading: 'Your Nursing Journey. Your Preparation. Your Success.',
  description:
    'Online nursing education and government nursing examination preparation led by Laxman Sir. Access structured study materials, YouTube lectures, previous year paper analysis, and timely recruitment updates.',
  primaryButtonLabel: 'Explore PDFs',
  primaryButtonHref: '/pdfs',
  teacherPhotoUrl: '/laxman-sir.png',
  teacherCaption: 'Laxman Sir — Founder & Nursing Educator',
  teacherBrief:
    'Guided by Laxman Sir — Nursing Educator who secured AIR 3 in RML Lucknow and cleared 8 central & state government examinations, sharing concept-first classes and previous year paper analysis.',
  showYoutubeLink: true,
  showInstagramLink: true,
  showWhatsappLink: true,
};

export const DEFAULT_WHY_CHOOSE_US: WhyChooseUsContent = {
  eyebrow: 'Why Learn With MED MINDSET WITH LX',
  heading: 'Focused Preparation for Government Nursing Examinations',
  description:
    'Every class, study note, and exam analysis is designed to build clarity, speed, and confidence across core nursing and non-nursing subjects.',
  points: [
    {
      title: 'Government Nursing Exam Preparation',
      description:
        'Structured coverage aligned with AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, NCL, and RRB Nursing Superintendent.',
    },
    {
      title: 'Detailed Previous Year Paper Analysis',
      description:
        'Question-by-question breakdowns, answer key discussions, and trend insights from actual nursing recruitment papers.',
    },
    {
      title: 'Subject-wise Learning',
      description:
        'Clear classes across Pharmacology, IV Therapy, Total Parenteral Nutrition, Fundamentals, MSN, and Community Health.',
    },
    {
      title: 'MCQ Practice and Discussion',
      description:
        'Concept-based clinical MCQ sessions teaching how to eliminate options and avoid negative marking.',
    },
    {
      title: 'Recruitment and Vacancy Updates',
      description:
        'Timely alerts on official notifications, admit cards, answer keys, and exam result announcements.',
    },
    {
      title: 'Nursing Concept Revision',
      description:
        'Concise PDF notes and focused revision sessions built for fast recall before competitive exams.',
    },
  ],
};

export const DEFAULT_COMMUNITY: CommunityContent = {
  eyebrow: 'Join Our Community',
  heading: 'Stay Connected. Keep Learning.',
  description:
    'Join our educational community for nursing preparation, learning resources and important updates.',
  youtubeDescription: 'Watch educational lectures and examination analysis.',
  instagramDescription: 'Follow educational reels and updates.',
  whatsappDescription: 'Join the student community.',
};

export const DEFAULT_ABOUT_INTRO: AboutIntroContent = {
  heading: 'About MED MINDSET WITH LX',
  paragraphs: [
    'MED MINDSET WITH LX (@Med_mindsetwithLx) is an online nursing education and examination preparation platform led by educator Laxman Sir.',
    'The platform focuses on helping nursing aspirants prepare for government nursing officer and staff nurse examinations across India.',
    'Through structured educational content, examination analysis, MCQ discussions, subject classes and recruitment updates, the platform aims to support nursing students throughout their preparation journey.',
  ],
};

export const DEFAULT_FOUNDER: FounderContent = {
  heading: 'Meet Laxman Sir',
  name: 'Laxman Sir',
  designation: 'Founder and Nursing Educator',
  photoUrl: '/laxman-sir.png',
  airLabel: 'AIR 3 — RML Lucknow',
  examsClearedLabel: '8 Central & State Government Examinations Cleared',
  paragraphs: [
    'Laxman Sir is a nursing educator who guides students preparing for government nursing examinations.',
    'His preparation journey includes clearing eight central and state government examinations. He is also associated with AIR 03, as stated in his educational profile.',
    'Through MED MINDSET WITH LX, he shares nursing knowledge, examination strategies, previous-year paper analysis and guidance for nursing aspirants.',
  ],
};

export const DEFAULT_WHAT_WE_TEACH: WhatWeTeachContent = {
  heading: 'What We Teach',
  groups: [
    {
      code: 'A',
      title: 'Nursing Examination Preparation',
      items: [
        'AIIMS NORCET',
        'AIIMS CRE',
        'SGPGI',
        'RML',
        'KGMU',
        'NCL',
        'RRB Nursing Superintendent',
      ],
    },
    {
      code: 'B',
      title: 'Nursing Subjects',
      items: [
        'Pharmacology',
        'IV Therapy',
        'Total Parenteral Nutrition',
        'Fundamentals of Nursing',
        'Medical Surgical Nursing',
        'Community Health Nursing',
      ],
    },
    {
      code: 'C',
      title: 'Non-Nursing Subjects',
      items: ['Mathematics', 'Reasoning', 'General Knowledge'],
    },
    {
      code: 'D',
      title: 'Examination Analysis',
      items: [
        'Previous Year Papers',
        'MCQ Discussions',
        'Answer Key Analysis',
        'Expected Cut-offs',
      ],
    },
  ],
};

export const DEFAULT_ABOUT_MISSION: SimpleSectionContent = {
  heading: 'Our Mission',
  body: 'To make quality nursing education accessible and help aspirants prepare with better subject understanding, practice and examination awareness.',
};

export const DEFAULT_ABOUT_VISION: SimpleSectionContent = {
  heading: 'Our Vision',
  body: 'To support nursing aspirants across India through accessible educational resources and structured examination preparation.',
};

export const DEFAULT_PRIVACY_POLICY: LegalDocumentContent = {
  heading: 'Privacy Policy',
  lastUpdated: 'December 2026',
  intro:
    'MED MINDSET WITH LX respects your privacy and is committed to protecting any personal information you share while using this educational website.',
  sections: [
    {
      title: '1. Information We Collect',
      body: 'When you voluntarily submit the Contact Us form, we collect your full name, email address, optional mobile number, inquiry category, subject, and message solely to respond to your question. We also store a non-reversible cryptographic hash of your network address briefly for spam and rate-limit protection.',
    },
    {
      title: '2. How We Use Information',
      body: 'Contact details are used strictly to address student doubts, educational feedback, or support inquiries. We do not sell, rent, or trade your personal information to third parties.',
    },
    {
      title: '3. Third-Party Services & External Links',
      body: 'Study materials open via Google Drive links, and community channels link to YouTube, WhatsApp, and Instagram. When you navigate to external platforms, their respective privacy policies and terms govern your interaction.',
    },
    {
      title: '4. Cookies, Google AdSense & Authentication',
      body: 'Essential session cookies are used for secure student and administrator authentication. We also partner with third-party vendors, including Google AdSense, which use cookies (such as the DoubleClick/DART cookie) to serve ads based on your prior visits to this or other websites. You may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com) or www.aboutads.info/choices/.',
    },
    {
      title: '5. Data Retention & Contact',
      body: 'Contact inquiries are retained only as long as necessary to resolve your request. You may request deletion of a submitted message via our Contact page.',
    },
  ],
};

export const DEFAULT_DISCLAIMER: LegalDocumentContent = {
  heading: 'Educational Disclaimer',
  lastUpdated: 'December 2026',
  intro:
    'Please read this disclaimer carefully before relying on any study material, update, or video published on MED MINDSET WITH LX.',
  sections: [
    {
      title: '1. Educational Purpose Only',
      body: 'All videos, PDF notes, test series details, and updates published on MED MINDSET WITH LX are provided strictly for educational and examination preparation purposes. Content does not constitute clinical medical advice, diagnosis, or treatment instructions.',
    },
    {
      title: '2. Official Examination Verification',
      body: 'While we strive to share accurate updates on recruitment notifications, admit cards, answer keys, and results (including AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, NCL, and RRB), schedules and eligibility rules may change without notice. Visitors MUST verify all official details directly from the respective official recruitment authority websites.',
    },
    {
      title: '3. No Guarantee of Selection',
      body: 'Educational guidance and study resources support your preparation; final examination outcomes depend on individual preparation, official criteria, and merit selection.',
    },
    {
      title: '4. External Links',
      body: 'Links to Google Drive study materials, YouTube, Instagram, WhatsApp, and official websites are provided for convenience. MED MINDSET WITH LX is not responsible for the availability or policies of external third-party platforms.',
    },
  ],
};

export const DEFAULT_CATEGORIES: EducationalCategory[] = [
  {
    id: 'cat-aiims-norcet',
    name: 'AIIMS NORCET',
    slug: 'aiims-norcet',
    short_label: 'NORCET',
    description:
      'Focused conceptual classes, high-yield clinical nursing topics, and MCQ strategy for AIIMS NORCET.',
    target_audience: 'B.Sc. Nursing & GNM Aspirants',
    display_order: 1,
    is_enabled: true,
  },
  {
    id: 'cat-aiims-cre',
    name: 'AIIMS CRE',
    slug: 'aiims-cre',
    short_label: 'CRE',
    description:
      'Structured preparation and exam pattern guidance for AIIMS Common Recruitment Examination.',
    target_audience: 'AIIMS CRE Candidates',
    display_order: 2,
    is_enabled: true,
  },
  {
    id: 'cat-sgpgi-rml',
    name: 'SGPGI & RML',
    slug: 'sgpgi-rml',
    short_label: 'SGPGI / RML',
    description:
      'Previous year paper analysis and high-yield clinical nursing revision for SGPGI and Dr. RML Hospital exams.',
    target_audience: 'Nursing Officer Aspirants',
    display_order: 3,
    is_enabled: true,
  },
  {
    id: 'cat-kgmu-ncl',
    name: 'KGMU & NCL',
    slug: 'kgmu-ncl',
    short_label: 'KGMU / NCL',
    description:
      'Topic-wise classes, nursing protocols, and non-nursing syllabus coverage for KGMU and NCL.',
    target_audience: 'Staff Nurse Candidates',
    display_order: 4,
    is_enabled: true,
  },
  {
    id: 'cat-rrb',
    name: 'RRB Nursing Superintendent',
    slug: 'rrb-nursing-superintendent',
    short_label: 'RRB Nursing',
    description:
      'Comprehensive nursing and non-nursing preparation tailored for Railway Nursing Superintendent exams.',
    target_audience: 'RRB Nursing Aspirants',
    display_order: 5,
    is_enabled: true,
  },
];

export const DEFAULT_TEST_SERIES: TestSeriesItem[] = [
  {
    id: 'ts-norcet',
    title: 'AIIMS NORCET Test Series',
    slug: 'aiims-norcet-test-series',
    description:
      'Structured mock tests aligned with AIIMS NORCET Prelims and Mains clinical question patterns.',
    category: 'AIIMS NORCET',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 1,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
  {
    id: 'ts-cre',
    title: 'AIIMS CRE Practice Series',
    slug: 'aiims-cre-practice-series',
    description:
      'Comprehensive practice tests covering nursing subjects and general aptitude for AIIMS CRE.',
    category: 'AIIMS CRE',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 2,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
  {
    id: 'ts-sgpgi',
    title: 'SGPGI Nursing Officer Series',
    slug: 'sgpgi-nursing-officer-series',
    description:
      'Exam-oriented test series based on SGPGI nursing recruitment patterns and clinical scenarios.',
    category: 'SGPGI',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 3,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
  {
    id: 'ts-rml-kgmu',
    title: 'RML & KGMU Combined Series',
    slug: 'rml-kgmu-combined-series',
    description:
      'Targeted subject tests and full-length mock series for RML and KGMU Nursing Officer examinations.',
    category: 'RML',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 4,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
  {
    id: 'ts-ncl',
    title: 'NCL & State Nursing Officer Series',
    slug: 'ncl-state-nursing-series',
    description:
      'Practice test modules covering core nursing fundamentals, pharmacology, and previous year questions.',
    category: 'NCL',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 5,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
  {
    id: 'ts-rrb',
    title: 'RRB Nursing Superintendent Series',
    slug: 'rrb-nursing-superintendent-series',
    description:
      'Dedicated test series integrating clinical nursing with mathematics, reasoning, and general awareness.',
    category: 'RRB Nursing Superintendent',
    tests_count_label: null,
    access_info: 'Coming Soon',
    external_url: null,
    status: 'coming_soon',
    is_visible: true,
    display_order: 6,
    created_at: new Date('2026-12-01T00:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T00:00:00Z').toISOString(),
  },
];

export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-welcome',
    title: 'Welcome to MED MINDSET WITH LX Official Platform',
    slug: 'welcome-med-mindset-with-lx',
    summary:
      'Access YouTube nursing classes, curated Google Drive PDF notes, and verified government exam updates in one place.',
    body: 'Welcome to the official platform of MED MINDSET WITH LX led by Laxman Sir. Explore latest lectures from @med_mindsetwithlx, download subject-wise study materials via the PDFs library, and stay informed with verified recruitment notifications.',
    category_tag: 'Important Notice',
    external_url: null,
    image_url: null,
    status: 'published',
    is_pinned: true,
    published_at: new Date('2026-12-01T09:00:00Z').toISOString(),
    scheduled_for: null,
    expires_at: null,
    created_at: new Date('2026-12-01T09:00:00Z').toISOString(),
    updated_at: new Date('2026-12-01T09:00:00Z').toISOString(),
  },
  {
    id: 'ann-norcet-roadmap',
    title: 'AIIMS NORCET & Government Nursing Exam Preparation Roadmap',
    slug: 'norcet-preparation-roadmap',
    summary:
      'Build strong fundamentals across Pharmacology, IV Therapy, MSN, and Previous Year Paper Analysis.',
    body: 'Start your preparation with conceptual clarity across Pharmacology, Fundamentals of Nursing, Medical Surgical Nursing, and Community Health Nursing, paired with Non-Nursing subjects (Mathematics, Reasoning, GK) for exams like RRB and AIIMS CRE.',
    category_tag: 'Examination Update',
    external_url: null,
    image_url: null,
    status: 'published',
    is_pinned: false,
    published_at: new Date('2026-11-28T09:00:00Z').toISOString(),
    scheduled_for: null,
    expires_at: null,
    created_at: new Date('2026-11-28T09:00:00Z').toISOString(),
    updated_at: new Date('2026-11-28T09:00:00Z').toISOString(),
  },
];

export const DEFAULT_PDF_RESOURCES: PdfResource[] = [
  {
    id: 'pdf-gims-mock-1',
    title: 'GIMS Free Mock Test-1 (Laxman Sir)',
    description: 'Free GIMS practice mock test paper curated by Laxman Sir.',
    category: 'NORCET Preparation',
    drive_url:
      'https://drive.google.com/file/d/1UpX0imDp2uDqcl4pCdgTLEJf3UVaaS63/view?usp=sharing',
    cover_image_url: null,
    display_order: 1,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-gims-noida-3dec',
    title: 'GIMS NOIDA 3 Dec Paper Solution',
    description:
      'Solved question paper and detailed review for GIMS Noida 3 December examination.',
    category: 'Previous Year Papers',
    drive_url:
      'https://drive.google.com/file/d/1dx5Qhpenmxn2DIO8xjW6UmVN7ocD8UOi/view?usp=sharing',
    cover_image_url: null,
    display_order: 2,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-placenta-praevia-rcog-2026',
    title: 'Placenta Praevia RCOG 2026 (MED MINDSET WITH LX)',
    description:
      'High-yield OBG & clinical protocol notes on Placenta Praevia based on RCOG 2026 guidelines.',
    category: 'Guidelines and Protocols',
    drive_url:
      'https://drive.google.com/file/d/1w2xpMUeuo2gleSIxX21LTCwUHyhSKuL5/view?usp=sharing',
    cover_image_url: null,
    display_order: 3,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-rrb-ns-23nov-s1',
    title: 'RRB Nursing Superintendent 23 Nov Shift 1',
    description: 'RRB Nursing Superintendent 23 November Shift 1 question paper PDF.',
    category: 'Previous Year Papers',
    drive_url:
      'https://drive.google.com/file/d/1ZBV0G0bb0bQoRLnEukolkVZ2tNChZfu-/view?usp=sharing',
    cover_image_url: null,
    display_order: 4,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-rrb-ns-25nov-s1',
    title: 'RRB Nursing Superintendent 25 Nov Shift 1',
    description: 'RRB Nursing Superintendent 25 November Shift 1 question paper PDF.',
    category: 'Previous Year Papers',
    drive_url:
      'https://drive.google.com/file/d/1yQ6-ifm4pZpgkQMewHMYhbmyPf2hzr8X/view?usp=sharing',
    cover_image_url: null,
    display_order: 5,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-rrb-ns-25nov-s2',
    title: 'RRB Nursing Superintendent 25 Nov Shift 2',
    description: 'RRB Nursing Superintendent 25 November Shift 2 question paper PDF.',
    category: 'Previous Year Papers',
    drive_url:
      'https://drive.google.com/file/d/160ttxGZjrJM5QK1fT6QVeOJPsvPhwLzZ/view?usp=sharing',
    cover_image_url: null,
    display_order: 6,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
  {
    id: 'pdf-rrb-ns-25nov-s3',
    title: 'RRB Nursing Superintendent 25 Nov Shift 3',
    description: 'RRB Nursing Superintendent 25 November Shift 3 question paper PDF.',
    category: 'Previous Year Papers',
    drive_url:
      'https://drive.google.com/file/d/1tFrju9lrY5hrbfNw8lTZpOW8D_0NPNTG/view?usp=sharing',
    cover_image_url: null,
    display_order: 7,
    is_published: true,
    created_at: '2026-12-11T16:00:00Z',
    updated_at: '2026-12-11T16:00:00Z',
  },
];
export const DEFAULT_VIDEOS: YouTubeVideo[] = [];

export const DEFAULT_COMMUNITY_AWARENESS_VIDEOS: YouTubeVideo[] = [
  {
    id: 'ca-TshRKdlDwnM',
    youtube_video_id: 'TshRKdlDwnM',
    title:
      'NORCET की पूरी जानकारी | कौन दे सकता है यह परीक्षा? Eligibility से Exam Pattern तक. | LAXMAN SIR',
    description:
      'Complete guide to AIIMS NORCET eligibility, exam pattern, and preparation strategy by Laxman Sir.',
    thumbnail_url: 'https://i.ytimg.com/vi/TshRKdlDwnM/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=TshRKdlDwnM',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-01T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-01T10:00:00Z',
  },
  {
    id: 'ca-cv5Ysk-bjR8',
    youtube_video_id: 'cv5Ysk-bjR8',
    title: 'Leukorrhea Explained: Causes, Infections and When to See a Doctor| Laxman Sir',
    description:
      'Health awareness session explaining causes, infections, and clinical signs of leukorrhea.',
    thumbnail_url: 'https://i.ytimg.com/vi/cv5Ysk-bjR8/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=cv5Ysk-bjR8',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-02T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-02T10:00:00Z',
  },
  {
    id: 'ca-RFBsKzeV6Hc',
    youtube_video_id: 'RFBsKzeV6Hc',
    title: 'Period Blood Kahan Se Aata Hai? Period Pain, Myths & Doctor Kab Dikhayein',
    description:
      'Menstrual health awareness covering physiology, common myths, and when to consult a doctor.',
    thumbnail_url: 'https://i.ytimg.com/vi/RFBsKzeV6Hc/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=RFBsKzeV6Hc',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-03T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-03T10:00:00Z',
  },
  {
    id: 'ca-iFrWzVCc75I',
    youtube_video_id: 'iFrWzVCc75I',
    title: 'PCOS. Symptoms, Causes, Myths and Treatment | Complete Guide By Laxman Sir',
    description:
      'Community health awareness guide on PCOS symptoms, causes, myths, and medical management.',
    thumbnail_url: 'https://i.ytimg.com/vi/iFrWzVCc75I/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=iFrWzVCc75I',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-04T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-04T10:00:00Z',
  },
  {
    id: 'ca-8LyWMoTuIEU',
    youtube_video_id: '8LyWMoTuIEU',
    title:
      'Snake Bite First Aid: Ye 5 Galtiyan Jaan Le Sakti Hain! ASV, Symptoms & Myths | Med Mindset with LX',
    description:
      'Essential emergency awareness on snake bite first aid, ASV, symptoms, and life-saving precautions.',
    thumbnail_url: 'https://i.ytimg.com/vi/8LyWMoTuIEU/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=8LyWMoTuIEU',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-05T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-05T10:00:00Z',
  },
  {
    id: 'ca-2WhtenodRWA',
    youtube_video_id: '2WhtenodRWA',
    title: 'MED MINDSET WITH LX Completes 1 Year on YouTube ❤️ | 0 to 14K Subscribers | Thank You!',
    description: 'Community milestone celebration with nursing students and healthcare aspirants.',
    thumbnail_url: 'https://i.ytimg.com/vi/2WhtenodRWA/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=2WhtenodRWA',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-06T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-06T10:00:00Z',
  },
  {
    id: 'ca-Tnpf2nKIGyg',
    youtube_video_id: 'Tnpf2nKIGyg',
    title: "Your Chest Pain Could Be a Heart Attack – Watch Before It's Too Late",
    description:
      'Critical public health awareness on recognizing cardiac chest pain warning signs early.',
    thumbnail_url: 'https://i.ytimg.com/vi/Tnpf2nKIGyg/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=Tnpf2nKIGyg',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-07T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-07T10:00:00Z',
  },
  {
    id: 'ca-3ABpg9FpeHQ',
    youtube_video_id: '3ABpg9FpeHQ',
    title: 'Rabies: 100% Fatal but 100% Preventable | What to Do After a Dog Bite',
    description:
      'Public health awareness on rabies prevention and immediate post-exposure steps after a dog bite.',
    thumbnail_url: 'https://i.ytimg.com/vi/3ABpg9FpeHQ/hqdefault.jpg',
    watch_url: 'https://www.youtube.com/watch?v=3ABpg9FpeHQ',
    channel_id: null,
    category_id: null,
    published_at: '2025-11-08T10:00:00Z',
    is_featured: false,
    is_visible: true,
    show_on_homepage: true,
    is_community_awareness: true,
    sync_source: 'manual',
    last_synced_at: '2025-11-08T10:00:00Z',
  },
];
