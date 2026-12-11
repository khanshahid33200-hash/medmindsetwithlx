-- ============================================================================
-- MED MINDSET WITH LX — Community Awareness Videos Sub-Section
-- ============================================================================

alter table public.youtube_videos
  add column if not exists is_community_awareness boolean not null default false;

create index if not exists idx_youtube_videos_community_awareness
  on public.youtube_videos (is_visible, is_community_awareness, published_at desc);

insert into public.youtube_videos (
  youtube_video_id,
  title,
  description,
  thumbnail_url,
  watch_url,
  published_at,
  is_featured,
  is_visible,
  show_on_homepage,
  is_community_awareness,
  sync_source
)
values
  (
    'TshRKdlDwnM',
    'NORCET की पूरी जानकारी | कौन दे सकता है यह परीक्षा? Eligibility से Exam Pattern तक. | LAXMAN SIR',
    'Complete guide to AIIMS NORCET eligibility, exam pattern, and preparation strategy by Laxman Sir.',
    'https://i.ytimg.com/vi/TshRKdlDwnM/hqdefault.jpg',
    'https://www.youtube.com/watch?v=TshRKdlDwnM',
    '2025-11-01T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    'cv5Ysk-bjR8',
    'Leukorrhea Explained: Causes, Infections and When to See a Doctor| Laxman Sir',
    'Health awareness session explaining causes, infections, and clinical signs of leukorrhea.',
    'https://i.ytimg.com/vi/cv5Ysk-bjR8/hqdefault.jpg',
    'https://www.youtube.com/watch?v=cv5Ysk-bjR8',
    '2025-11-02T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    'RFBsKzeV6Hc',
    'Period Blood Kahan Se Aata Hai? Period Pain, Myths & Doctor Kab Dikhayein',
    'Menstrual health awareness covering physiology, common myths, and when to consult a doctor.',
    'https://i.ytimg.com/vi/RFBsKzeV6Hc/hqdefault.jpg',
    'https://www.youtube.com/watch?v=RFBsKzeV6Hc',
    '2025-11-03T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    'iFrWzVCc75I',
    'PCOS. Symptoms, Causes, Myths and Treatment | Complete Guide By Laxman Sir',
    'Community health awareness guide on PCOS symptoms, causes, myths, and medical management.',
    'https://i.ytimg.com/vi/iFrWzVCc75I/hqdefault.jpg',
    'https://www.youtube.com/watch?v=iFrWzVCc75I',
    '2025-11-04T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    '8LyWMoTuIEU',
    'Snake Bite First Aid: Ye 5 Galtiyan Jaan Le Sakti Hain! ASV, Symptoms & Myths | Med Mindset with LX',
    'Essential emergency awareness on snake bite first aid, ASV, symptoms, and life-saving precautions.',
    'https://i.ytimg.com/vi/8LyWMoTuIEU/hqdefault.jpg',
    'https://www.youtube.com/watch?v=8LyWMoTuIEU',
    '2025-11-05T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    '2WhtenodRWA',
    'MED MINDSET WITH LX Completes 1 Year on YouTube ❤️ | 0 to 14K Subscribers | Thank You!',
    'Community milestone celebration with nursing students and healthcare aspirants.',
    'https://i.ytimg.com/vi/2WhtenodRWA/hqdefault.jpg',
    'https://www.youtube.com/watch?v=2WhtenodRWA',
    '2025-11-06T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    'Tnpf2nKIGyg',
    'Your Chest Pain Could Be a Heart Attack – Watch Before It''s Too Late',
    'Critical public health awareness on recognizing cardiac chest pain warning signs early.',
    'https://i.ytimg.com/vi/Tnpf2nKIGyg/hqdefault.jpg',
    'https://www.youtube.com/watch?v=Tnpf2nKIGyg',
    '2025-11-07T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  ),
  (
    '3ABpg9FpeHQ',
    'Rabies: 100% Fatal but 100% Preventable | What to Do After a Dog Bite',
    'Public health awareness on rabies prevention and immediate post-exposure steps after a dog bite.',
    'https://i.ytimg.com/vi/3ABpg9FpeHQ/hqdefault.jpg',
    'https://www.youtube.com/watch?v=3ABpg9FpeHQ',
    '2025-11-08T10:00:00Z',
    false,
    true,
    true,
    true,
    'manual'
  )
on conflict (youtube_video_id) do update
  set is_community_awareness = true,
      is_visible = true;
