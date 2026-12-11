-- ============================================================================
-- MED MINDSET WITH LX — Initial Seed Data
-- ============================================================================

insert into public.website_settings (
  singleton_key,
  site_name,
  tagline,
  logo_url,
  seo_title,
  seo_description,
  contact_email,
  contact_location,
  whatsapp_url,
  instagram_url,
  youtube_url,
  youtube_channel_handle,
  footer_about,
  footer_copyright
)
values (
  'default',
  'MED MINDSET WITH LX',
  'Online Nursing Education & Government Examination Preparation',
  '/logo.png',
  'MED MINDSET WITH LX | Nursing Education & Government Exam Preparation',
  'Online nursing education and government nursing examination preparation platform led by Laxman Sir. Study materials, YouTube lectures, updates, and test series.',
  'contact@medmindsetwithlx.com',
  'India',
  'https://chat.whatsapp.com/JU6suQs4UkbFhnam8MA03X?s=cl&p=a&iam=2',
  'https://www.instagram.com/med_mindset_with_lx?jplx=MTEyeXZxbmoxazJqdA==',
  'https://youtube.com/@med_mindsetwithlx?si=i5LrD4IzmVFFN2NW',
  '@med_mindsetwithlx',
  'MED MINDSET WITH LX (@Med_mindsetwithLx) is an online nursing education and government nursing examination preparation platform led by Laxman Sir.',
  'MED MINDSET WITH LX. All rights reserved.'
)
on conflict (singleton_key) do nothing;

insert into public.educational_categories (name, slug, short_label, description, target_audience, display_order, is_enabled)
values
  ('AIIMS NORCET', 'aiims-norcet', 'NORCET', 'Focused conceptual classes, high-yield clinical nursing topics, and MCQ strategy for AIIMS NORCET.', 'B.Sc. Nursing & GNM Aspirants', 1, true),
  ('AIIMS CRE', 'aiims-cre', 'CRE', 'Structured preparation and exam pattern guidance for AIIMS Common Recruitment Examination.', 'AIIMS CRE Candidates', 2, true),
  ('SGPGI & RML', 'sgpgi-rml', 'SGPGI / RML', 'Previous year paper analysis and high-yield clinical nursing revision for SGPGI and Dr. RML Hospital exams.', 'Nursing Officer Aspirants', 3, true),
  ('KGMU & NCL', 'kgmu-ncl', 'KGMU / NCL', 'Topic-wise classes, nursing protocols, and non-nursing syllabus coverage for KGMU and NCL.', 'Staff Nurse Candidates', 4, true),
  ('RRB Nursing Superintendent', 'rrb-nursing-superintendent', 'RRB Nursing', 'Comprehensive nursing and non-nursing preparation tailored for Railway Nursing Superintendent exams.', 'RRB Nursing Aspirants', 5, true)
on conflict (slug) do nothing;

insert into public.test_series (title, slug, description, category, tests_count_label, access_info, status, is_visible, display_order)
values
  ('AIIMS NORCET Test Series', 'aiims-norcet-test-series', 'Structured mock tests aligned with AIIMS NORCET Prelims and Mains clinical question patterns.', 'AIIMS NORCET', null, 'Coming Soon', 'coming_soon', true, 1),
  ('AIIMS CRE Practice Series', 'aiims-cre-practice-series', 'Comprehensive practice tests covering nursing subjects and general aptitude for AIIMS CRE.', 'AIIMS CRE', null, 'Coming Soon', 'coming_soon', true, 2),
  ('SGPGI Nursing Officer Series', 'sgpgi-nursing-officer-series', 'Exam-oriented test series based on SGPGI nursing recruitment patterns and clinical scenarios.', 'SGPGI', null, 'Coming Soon', 'coming_soon', true, 3),
  ('RML & KGMU Combined Series', 'rml-kgmu-combined-series', 'Targeted subject tests and full-length mock series for RML and KGMU Nursing Officer examinations.', 'RML / KGMU', null, 'Coming Soon', 'coming_soon', true, 4),
  ('NCL & State Nursing Officer Series', 'ncl-state-nursing-series', 'Practice test modules covering core nursing fundamentals, pharmacology, and previous year questions.', 'NCL', null, 'Coming Soon', 'coming_soon', true, 5),
  ('RRB Nursing Superintendent Series', 'rrb-nursing-superintendent-series', 'Dedicated test series integrating clinical nursing with mathematics, reasoning, and general awareness.', 'RRB Nursing Superintendent', null, 'Coming Soon', 'coming_soon', true, 6)
on conflict (slug) do nothing;

insert into public.website_content (page_key, section_key, content, is_published)
values
  (
    'home',
    'hero',
    '{
      "eyebrow": "MEDICAL EDUCATION PLATFORM",
      "heading": "Your Nursing Journey. Your Preparation. Your Success.",
      "description": "Online nursing education and government nursing examination preparation led by Laxman Sir. Access structured study materials, YouTube lectures, previous year paper analysis, and timely recruitment updates.",
      "primaryButtonLabel": "Explore PDFs",
      "primaryButtonHref": "/pdfs",
      "teacherPhotoUrl": "/laxman-sir.png",
      "teacherCaption": "Laxman Sir — Founder & Nursing Educator",
      "teacherBrief": "Guided by Laxman Sir — Nursing Educator who has cleared 8 central & state government examinations (associated with AIR 03 in his educational profile), sharing concept-first classes and previous year paper analysis.",
      "showYoutubeLink": true,
      "showInstagramLink": true,
      "showWhatsappLink": true
    }'::jsonb,
    true
  ),
  (
    'home',
    'why_choose_us',
    '{
      "eyebrow": "Why Learn With MED MINDSET WITH LX",
      "heading": "Focused Preparation for Government Nursing Examinations",
      "description": "Every class, study note, and exam analysis is designed to build clarity, speed, and confidence across core nursing and non-nursing subjects.",
      "points": [
        {
          "title": "Government Nursing Exam Preparation",
          "description": "Structured coverage aligned with AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, NCL, and RRB Nursing Superintendent."
        },
        {
          "title": "Detailed Previous Year Paper Analysis",
          "description": "Question-by-question breakdowns, answer key discussions, and trend insights from actual nursing recruitment papers."
        },
        {
          "title": "Subject-wise Learning",
          "description": "Clear classes across Pharmacology, IV Therapy, Total Parenteral Nutrition, Fundamentals, MSN, and Community Health."
        },
        {
          "title": "MCQ Practice and Discussion",
          "description": "Concept-based clinical MCQ sessions teaching how to eliminate options and avoid negative marking."
        },
        {
          "title": "Recruitment and Vacancy Updates",
          "description": "Timely alerts on official notifications, admit cards, answer keys, and exam result announcements."
        },
        {
          "title": "Nursing Concept Revision",
          "description": "Concise PDF notes and focused revision sessions built for fast recall before competitive exams."
        }
      ]
    }'::jsonb,
    true
  ),
  (
    'home',
    'community',
    '{
      "eyebrow": "Join Our Community",
      "heading": "Stay Connected. Keep Learning.",
      "description": "Join our educational community for nursing preparation, learning resources and important updates.",
      "youtubeDescription": "Watch educational lectures and examination analysis.",
      "instagramDescription": "Follow educational reels and updates.",
      "whatsappDescription": "Join the student community."
    }'::jsonb,
    true
  ),
  (
    'about',
    'intro',
    '{
      "heading": "About MED MINDSET WITH LX",
      "paragraphs": [
        "MED MINDSET WITH LX (@Med_mindsetwithLx) is an online nursing education and examination preparation platform led by educator Laxman Sir.",
        "The platform focuses on helping nursing aspirants prepare for government nursing officer and staff nurse examinations across India.",
        "Through structured educational content, examination analysis, MCQ discussions, subject classes and recruitment updates, the platform aims to support nursing students throughout their preparation journey."
      ]
    }'::jsonb,
    true
  ),
  (
    'about',
    'founder',
    '{
      "heading": "Meet Laxman Sir",
      "name": "Laxman Sir",
      "designation": "Founder and Nursing Educator",
      "photoUrl": "/laxman-sir.png",
      "airLabel": "AIR 03 (Examination context as stated in educational profile)",
      "examsClearedLabel": "8 Government Examinations Cleared",
      "paragraphs": [
        "Laxman Sir is a nursing educator who guides students preparing for government nursing examinations.",
        "His preparation journey includes clearing eight central and state government examinations. He is also associated with AIR 03, as stated in his educational profile.",
        "Through MED MINDSET WITH LX, he shares nursing knowledge, examination strategies, previous-year paper analysis and guidance for nursing aspirants."
      ]
    }'::jsonb,
    true
  ),
  (
    'about',
    'what_we_teach',
    '{
      "heading": "What We Teach",
      "groups": [
        {
          "code": "A",
          "title": "Nursing Examination Preparation",
          "items": ["AIIMS NORCET", "AIIMS CRE", "SGPGI", "RML", "KGMU", "NCL", "RRB Nursing Superintendent"]
        },
        {
          "code": "B",
          "title": "Nursing Subjects",
          "items": ["Pharmacology", "IV Therapy", "Total Parenteral Nutrition", "Fundamentals of Nursing", "Medical Surgical Nursing", "Community Health Nursing"]
        },
        {
          "code": "C",
          "title": "Non-Nursing Subjects",
          "items": ["Mathematics", "Reasoning", "General Knowledge"]
        },
        {
          "code": "D",
          "title": "Examination Analysis",
          "items": ["Previous Year Papers", "MCQ Discussions", "Answer Key Analysis", "Expected Cut-offs"]
        }
      ]
    }'::jsonb,
    true
  ),
  (
    'about',
    'mission',
    '{
      "heading": "Our Mission",
      "body": "To make quality nursing education accessible and help aspirants prepare with better subject understanding, practice and examination awareness."
    }'::jsonb,
    true
  ),
  (
    'about',
    'vision',
    '{
      "heading": "Our Vision",
      "body": "To support nursing aspirants across India through accessible educational resources and structured examination preparation."
    }'::jsonb,
    true
  ),
  (
    'privacy_policy',
    'document',
    '{
      "heading": "Privacy Policy",
      "lastUpdated": "December 2026",
      "intro": "MED MINDSET WITH LX respects your privacy and is committed to protecting any personal information you share while using this educational website.",
      "sections": [
        {
          "title": "1. Information We Collect",
          "body": "When you voluntarily submit the Contact Us form, we collect your full name, email address, optional mobile number, inquiry category, subject, and message solely to respond to your question. We also store a non-reversible cryptographic hash of your network address briefly for spam and rate-limit protection."
        },
        {
          "title": "2. How We Use Information",
          "body": "Contact details are used strictly to address student doubts, educational feedback, or support inquiries. We do not sell, rent, or trade your personal information to third parties."
        },
        {
          "title": "3. Third-Party Services & External Links",
          "body": "Study materials open via Google Drive links, and community channels link to YouTube, WhatsApp, and Instagram. When you navigate to external platforms, their respective privacy policies and terms govern your interaction."
        },
        {
          "title": "4. Cookies & Authentication",
          "body": "Public pages do not run invasive tracking or advertising cookies. Essential session cookies are used exclusively on /admin for secure administrator authentication."
        },
        {
          "title": "5. Data Retention & Contact",
          "body": "Contact inquiries are retained only as long as necessary to resolve your request. You may request deletion of a submitted message via our Contact page."
        }
      ]
    }'::jsonb,
    true
  ),
  (
    'disclaimer',
    'document',
    '{
      "heading": "Educational Disclaimer",
      "lastUpdated": "December 2026",
      "intro": "Please read this disclaimer carefully before relying on any study material, update, or video published on MED MINDSET WITH LX.",
      "sections": [
        {
          "title": "1. Educational Purpose Only",
          "body": "All videos, PDF notes, test series details, and updates published on MED MINDSET WITH LX are provided strictly for educational and examination preparation purposes. Content does not constitute clinical medical advice, diagnosis, or treatment instructions."
        },
        {
          "title": "2. Official Examination Verification",
          "body": "While we strive to share accurate updates on recruitment notifications, admit cards, answer keys, and results (including AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, NCL, and RRB), schedules and eligibility rules may change without notice. Visitors MUST verify all official details directly from the respective official recruitment authority websites."
        },
        {
          "title": "3. No Guarantee of Selection",
          "body": "Educational guidance and study resources support your preparation; final examination outcomes depend on individual preparation, official criteria, and merit selection."
        },
        {
          "title": "4. External Links",
          "body": "Links to Google Drive study materials, YouTube, Instagram, WhatsApp, and official websites are provided for convenience. MED MINDSET WITH LX is not responsible for the availability or policies of external third-party platforms."
        }
      ]
    }'::jsonb,
    true
  )
on conflict (page_key, section_key) do update
  set content = excluded.content,
      is_published = excluded.is_published;

insert into public.announcements (title, slug, summary, body, category_tag, status, is_pinned, published_at)
values
  (
    'Welcome to MED MINDSET WITH LX Official Platform',
    'welcome-med-mindset-with-lx',
    'Access YouTube nursing classes, curated Google Drive PDF notes, and verified government exam updates in one place.',
    'Welcome to the official platform of MED MINDSET WITH LX led by Laxman Sir. Explore latest lectures from @med_mindsetwithlx, download subject-wise study materials via the PDFs library, and stay informed with verified recruitment notifications.',
    'Important Notice',
    'published',
    true,
    timezone('utc', now())
  ),
  (
    'AIIMS NORCET & Government Nursing Exam Preparation Roadmap',
    'norcet-preparation-roadmap',
    'Build strong fundamentals across Pharmacology, IV Therapy, MSN, and Previous Year Paper Analysis.',
    'Start your preparation with conceptual clarity across Pharmacology, Fundamentals of Nursing, Medical Surgical Nursing, and Community Health Nursing, paired with Non-Nursing subjects (Mathematics, Reasoning, GK) for exams like RRB and AIIMS CRE.',
    'Examination Update',
    'published',
    false,
    timezone('utc', now()) - interval '2 days'
  )
on conflict (slug) do nothing;
