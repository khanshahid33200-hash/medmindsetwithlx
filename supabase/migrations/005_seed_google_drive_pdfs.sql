-- Seed Google Drive PDF resources from folder 1N8P2ey_pOjgvH5fEL8SzbfQzu-LkpjRW
insert into public.pdf_resources (title, description, category, drive_url, display_order, is_published)
select v.title, v.description, v.category, v.drive_url, v.display_order, true
from (
  values
    (
      'GIMS Free Mock Test-1 (Laxman Sir)',
      'Free GIMS practice mock test paper curated by Laxman Sir.',
      'NORCET Preparation',
      'https://drive.google.com/file/d/1UpX0imDp2uDqcl4pCdgTLEJf3UVaaS63/view?usp=sharing',
      1
    ),
    (
      'GIMS NOIDA 3 Dec Paper Solution',
      'Solved question paper and detailed review for GIMS Noida 3 December examination.',
      'Previous Year Papers',
      'https://drive.google.com/file/d/1dx5Qhpenmxn2DIO8xjW6UmVN7ocD8UOi/view?usp=sharing',
      2
    ),
    (
      'Placenta Praevia RCOG 2026 (MED MINDSET WITH LX)',
      'High-yield OBG & clinical protocol notes on Placenta Praevia based on RCOG 2026 guidelines.',
      'Guidelines and Protocols',
      'https://drive.google.com/file/d/1w2xpMUeuo2gleSIxX21LTCwUHyhSKuL5/view?usp=sharing',
      3
    ),
    (
      'RRB Nursing Superintendent 23 Nov Shift 1',
      'RRB Nursing Superintendent 23 November Shift 1 question paper PDF.',
      'Previous Year Papers',
      'https://drive.google.com/file/d/1ZBV0G0bb0bQoRLnEukolkVZ2tNChZfu-/view?usp=sharing',
      4
    ),
    (
      'RRB Nursing Superintendent 25 Nov Shift 1',
      'RRB Nursing Superintendent 25 November Shift 1 question paper PDF.',
      'Previous Year Papers',
      'https://drive.google.com/file/d/1yQ6-ifm4pZpgkQMewHMYhbmyPf2hzr8X/view?usp=sharing',
      5
    ),
    (
      'RRB Nursing Superintendent 25 Nov Shift 2',
      'RRB Nursing Superintendent 25 November Shift 2 question paper PDF.',
      'Previous Year Papers',
      'https://drive.google.com/file/d/160ttxGZjrJM5QK1fT6QVeOJPsvPhwLzZ/view?usp=sharing',
      6
    ),
    (
      'RRB Nursing Superintendent 25 Nov Shift 3',
      'RRB Nursing Superintendent 25 November Shift 3 question paper PDF.',
      'Previous Year Papers',
      'https://drive.google.com/file/d/1tFrju9lrY5hrbfNw8lTZpOW8D_0NPNTG/view?usp=sharing',
      7
    )
) as v(title, description, category, drive_url, display_order)
where not exists (
  select 1 from public.pdf_resources existing where existing.drive_url = v.drive_url
);
