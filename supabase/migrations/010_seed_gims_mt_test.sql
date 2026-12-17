-- ============================================================================
-- 010_seed_gims_mt_test.sql
-- Seeds GIMS Mock Test - 1 (100 MCQs, Free ₹0, Published) into mt_tests,
-- mt_questions, and mt_question_keys for logged-in students.
-- Run in Supabase SQL Editor with Role = postgres AFTER 008 & 009
-- ============================================================================

do $$
declare
  v_test_id uuid;
  v_qid uuid;
begin
  insert into public.mt_tests (
    slug,
    title,
    category,
    subject,
    description,
    instructions,
    duration_min,
    marks_correct,
    marks_negative,
    price_paise,
    status,
    answers_release,
    practice_after_close,
    light_deterrents,
    shuffle_questions,
    shuffle_options
  )
  values (
    'gims-mock-1',
    'GIMS Mock Test – 1',
    'Nursing Officer',
    'Nursing & General',
    'GIMS, Greater Noida · Nursing & General Practice Paper (100 MCQs by Laxman Sir).',
    'First attempt counts for official ranking. Closing the tab does not pause the server timer.',
    120,
    1.00,
    0.25,
    1000,
    'published',
    'after_submit',
    true,
    true,
    false,
    false
  )
  on conflict (slug) do update set
    status = 'published',
    price_paise = 1000
  returning id into v_test_id;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 1;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 1, 'Nursing & General', 'A client with schizophrenia states, "The newsreader on television is sending secret messages that are meant only for me." How should the nurse document this disturbance of thought content?', '[{"id":"a","text":"Delusion of grandeur"},{"id":"b","text":"Delusion of reference"},{"id":"c","text":"Thought insertion"},{"id":"d","text":"Delusion of control"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 2;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 2, 'Nursing & General', 'A patient receiving lithium carbonate presents with coarse tremors, persistent vomiting, ataxia and confusion. The serum lithium level is 2.2 mEq/L. What is the priority nursing action?', '[{"id":"a","text":"Administer the next dose along with food"},{"id":"b","text":"Restrict the patient''s fluid and salt intake"},{"id":"c","text":"Withhold lithium and inform the physician immediately"},{"id":"d","text":"Continue lithium and repeat the level after one week"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 3;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 3, 'Nursing & General', 'A patient on high-dose haloperidol develops high-grade fever, lead-pipe muscular rigidity, altered consciousness and fluctuating blood pressure. Which complication should the nurse suspect?', '[{"id":"a","text":"Neuroleptic malignant syndrome"},{"id":"b","text":"Tardive dyskinesia"},{"id":"c","text":"Acute dystonia"},{"id":"d","text":"Akathisia"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 4;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 4, 'Nursing & General', 'During an interview, a client suddenly stops speaking in the middle of a sentence and later says, "My mind went completely blank." This disturbance in the stream of thought is known as:', '[{"id":"a","text":"Flight of ideas"},{"id":"b","text":"Perseveration"},{"id":"c","text":"Circumstantiality"},{"id":"d","text":"Thought blocking"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 5;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 5, 'Nursing & General', 'A newly admitted client with obsessive-compulsive disorder washes the hands repeatedly and is often late for ward activities. Which intervention is most appropriate during the initial phase of care?', '[{"id":"a","text":"Stop the ritual firmly as soon as it begins"},{"id":"b","text":"Allow adequate time for the ritual and set limits gradually"},{"id":"c","text":"Repeatedly explain that the behaviour is irrational"},{"id":"d","text":"Keep the washroom locked throughout the day"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 6;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 6, 'Nursing & General', 'A man admitted 72 hours after his last alcohol intake is disoriented, sweating profusely and tremulous. He reports seeing insects crawling over his bed. Which condition is most likely?', '[{"id":"a","text":"Korsakoff psychosis"},{"id":"b","text":"Wernicke encephalopathy"},{"id":"c","text":"Delirium tremens"},{"id":"d","text":"Alcoholic hallucinosis"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 7;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 7, 'Nursing & General', 'An unconscious patient requires mouth care in the medical ward. In which position should the nurse place the patient before starting the procedure to minimise the risk of aspiration?', '[{"id":"a","text":"Lateral position with the head turned to the side"},{"id":"b","text":"Flat supine position without a pillow"},{"id":"c","text":"High Fowler''s position with the neck extended"},{"id":"d","text":"Supine Trendelenburg position"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 8;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 8, 'Nursing & General', 'While measuring blood pressure, a student nurse selects a cuff that is too narrow for the patient''s arm circumference. How is this error most likely to affect the reading?', '[{"id":"a","text":"Only the systolic value will be falsely low"},{"id":"b","text":"The reading will remain unaffected"},{"id":"c","text":"Both values will be falsely low"},{"id":"d","text":"The blood pressure will be falsely high"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 9;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 9, 'Nursing & General', 'A physician orders 1,000 mL of normal saline to be infused over 8 hours. The intravenous set delivers 15 drops per mL. At approximately how many drops per minute should the nurse regulate the infusion?', '[{"id":"a","text":"21 drops per minute"},{"id":"b","text":"25 drops per minute"},{"id":"c","text":"31 drops per minute"},{"id":"d","text":"42 drops per minute"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 10;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 10, 'Nursing & General', 'On skin assessment, a bedridden patient has a shallow, pink, moist ulcer over the sacrum with partial-thickness skin loss and exposed dermis. No slough is present. What is the stage of this pressure injury?', '[{"id":"a","text":"Stage 1"},{"id":"b","text":"Stage 2"},{"id":"c","text":"Stage 3"},{"id":"d","text":"Stage 4"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 11;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 11, 'Nursing & General', 'A nasogastric tube has just been inserted in an adult patient who is to begin enteral feeding. Which method is the most reliable for confirming correct tube placement before the first feed?', '[{"id":"a","text":"Radiographic (X-ray) confirmation"},{"id":"b","text":"Auscultation after pushing air through the tube"},{"id":"c","text":"Observing for bubbles with the tube end in water"},{"id":"d","text":"Inspecting the colour of the aspirate alone"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 12;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 12, 'Nursing & General', 'A nurse writes, "The patient will walk 20 metres with a walker by the third postoperative day." To which phase of the nursing process does this statement belong?', '[{"id":"a","text":"Assessment"},{"id":"b","text":"Nursing diagnosis"},{"id":"c","text":"Evaluation"},{"id":"d","text":"Planning"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 13;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 13, 'Nursing & General', 'A nurse is providing chest compressions to an adult in cardiac arrest. Which combination of compression rate and depth reflects high-quality cardiopulmonary resuscitation?', '[{"id":"a","text":"80–100 per minute and about 4 cm"},{"id":"b","text":"100–120 per minute and 5–6 cm"},{"id":"c","text":"120–140 per minute and 6–7 cm"},{"id":"d","text":"60–80 per minute and about 5 cm"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 14;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 14, 'Nursing & General', 'An unresponsive, pulseless patient shows ventricular fibrillation on the cardiac monitor, and a defibrillator is ready at the bedside. What is the most appropriate immediate intervention?', '[{"id":"a","text":"Synchronised cardioversion"},{"id":"b","text":"Intravenous atropine administration"},{"id":"c","text":"Immediate defibrillation along with CPR"},{"id":"d","text":"Rapid intravenous adenosine"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 15;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 15, 'Nursing & General', 'A pulseless patient displays an organised electrical rhythm on the monitor, identified as pulseless electrical activity. Along with CPR, which drug should be administered as early as possible?', '[{"id":"a","text":"Amiodarone 300 mg"},{"id":"b","text":"Atropine 1 mg"},{"id":"c","text":"Lidocaine 100 mg"},{"id":"d","text":"Adrenaline (epinephrine) 1 mg"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 16;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 16, 'Nursing & General', 'An adult victim has a definite pulse but is not breathing normally. According to current resuscitation practice, at what rate should the rescuer deliver rescue breaths?', '[{"id":"a","text":"One breath every 6 seconds"},{"id":"b","text":"One breath every 2 seconds"},{"id":"c","text":"One breath every 10 seconds"},{"id":"d","text":"One breath every 15 seconds"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 17;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 17, 'Nursing & General', 'A worker arrives with a deep cut on the forearm that is bleeding profusely. No foreign body is visible in the wound. What is the most appropriate first-aid measure?', '[{"id":"a","text":"Wash the wound under running water for 20 minutes"},{"id":"b","text":"Apply firm, direct pressure over the wound"},{"id":"c","text":"Place ice directly inside the wound"},{"id":"d","text":"Keep the limb hanging below the level of the heart"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 18;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 18, 'Nursing & General', 'A 40-year-old adult sustains burns involving the entire anterior trunk and the whole right upper limb. Using the Rule of Nines, what percentage of total body surface area is affected?', '[{"id":"a","text":"18%"},{"id":"b","text":"36%"},{"id":"c","text":"27%"},{"id":"d","text":"45%"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 19;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 19, 'Nursing & General', 'The infection control nurse wants to verify that the steam autoclave is actually achieving sterilisation. Spores of which organism are used as the biological indicator?', '[{"id":"a","text":"Geobacillus stearothermophilus"},{"id":"b","text":"Escherichia coli"},{"id":"c","text":"Staphylococcus epidermidis"},{"id":"d","text":"Pseudomonas aeruginosa"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 20;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 20, 'Nursing & General', 'A nurse sustains a needle-stick injury from a known HIV-positive patient. Post-exposure prophylaxis should be started as early as possible and generally not later than:', '[{"id":"a","text":"7 days"},{"id":"b","text":"5 days"},{"id":"c","text":"72 hours"},{"id":"d","text":"2 weeks"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 21;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 21, 'Nursing & General', 'A patient with suspected sputum-positive pulmonary tuberculosis is being admitted. Which type of isolation precaution and respiratory protection should the nurse implement?', '[{"id":"a","text":"Droplet precautions with a surgical mask"},{"id":"b","text":"Airborne precautions with an N95 respirator"},{"id":"c","text":"Contact precautions with gloves only"},{"id":"d","text":"Protective isolation with a cloth mask"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 22;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 22, 'Nursing & General', 'A patient has diarrhoea caused by Clostridioides difficile infection. After providing care and removing gloves, which method of hand hygiene should the nurse follow?', '[{"id":"a","text":"Alcohol-based hand rub alone"},{"id":"b","text":"Rinsing with plain water"},{"id":"c","text":"Wiping hands with a spirit swab"},{"id":"d","text":"Handwashing with soap and water"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 23;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 23, 'Nursing & General', 'According to the Bio-Medical Waste Management Rules, 2016, into which colour-coded container should the nurse discard blood-soaked cotton dressings and human anatomical waste?', '[{"id":"a","text":"Yellow"},{"id":"b","text":"Red"},{"id":"c","text":"Blue"},{"id":"d","text":"White (translucent)"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 24;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 24, 'Nursing & General', 'A sputum smear stained by the Ziehl-Neelsen method shows acid-fast bacilli. Which cell wall component is mainly responsible for the acid-fast property of these organisms?', '[{"id":"a","text":"Thick teichoic acid layer"},{"id":"b","text":"Mycolic acid"},{"id":"c","text":"Polysaccharide capsule"},{"id":"d","text":"Lipopolysaccharide endotoxin"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 25;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 25, 'Nursing & General', 'At one minute, a newborn has a heart rate of 110/min, slow irregular breathing, some limb flexion, grimace on stimulation, and a pink body with blue extremities. What is the APGAR score?', '[{"id":"a","text":"4"},{"id":"b","text":"5"},{"id":"c","text":"6"},{"id":"d","text":"8"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 26;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 26, 'Nursing & General', 'A nurse is teaching the mother of a stable low-birth-weight baby about Kangaroo Mother Care. Which pair represents its essential components?', '[{"id":"a","text":"Skin-to-skin contact and exclusive breastfeeding"},{"id":"b","text":"Radiant warmer care and formula feeding"},{"id":"c","text":"Daily oil bath and top feeding"},{"id":"d","text":"Incubator care and restricted handling"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 27;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 27, 'Nursing & General', 'A 9-month-old infant has sudden episodes of severe crying with legs drawn up, vomiting and a sausage-shaped abdominal mass. Which stool finding strongly supports intussusception?', '[{"id":"a","text":"Pale, bulky, greasy stool"},{"id":"b","text":"Rice-water stool"},{"id":"c","text":"Ribbon-like hard stool"},{"id":"d","text":"Red currant jelly stool"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 28;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 28, 'Nursing & General', 'Under the IMNCI approach, a 7-month-old child with cough is assessed for pneumonia. At or above which respiratory rate is the child classified as having fast breathing?', '[{"id":"a","text":"40 breaths per minute"},{"id":"b","text":"50 breaths per minute"},{"id":"c","text":"60 breaths per minute"},{"id":"d","text":"70 breaths per minute"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 29;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 29, 'Nursing & General', 'A term neonate with hyperbilirubinaemia is placed under phototherapy. Which nursing care plan is the most appropriate for this baby?', '[{"id":"a","text":"Apply oil over the skin to improve light absorption"},{"id":"b","text":"Restrict feeds to reduce stool frequency"},{"id":"c","text":"Cover the eyes, expose maximum skin and feed frequently"},{"id":"d","text":"Keep the baby fully clothed under the light"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 30;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 30, 'Nursing & General', 'A toddler with Tetralogy of Fallot suddenly becomes deeply cyanosed and breathless after crying. In which position should the nurse place the child immediately?', '[{"id":"a","text":"Knee-chest position"},{"id":"b","text":"Prone position with legs extended"},{"id":"c","text":"Trendelenburg position"},{"id":"d","text":"Flat supine position"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 31;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 31, 'Nursing & General', 'A ward in-charge invites staff nurses to discuss duty schedules, values their suggestions and arrives at decisions jointly. Which leadership style is being practised?', '[{"id":"a","text":"Autocratic"},{"id":"b","text":"Laissez-faire"},{"id":"c","text":"Bureaucratic"},{"id":"d","text":"Democratic"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 32;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 32, 'Nursing & General', 'A nursing superintendent is reviewing how many subordinates each ward supervisor can effectively direct and control. This management concept is known as:', '[{"id":"a","text":"Chain of command"},{"id":"b","text":"Span of control"},{"id":"c","text":"Unity of direction"},{"id":"d","text":"Decentralisation"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 33;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 33, 'Nursing & General', 'A staff nurse receives conflicting instructions from two different supervisors for the same task. Which of Henri Fayol''s principles of management has been violated?', '[{"id":"a","text":"Unity of command"},{"id":"b","text":"Division of work"},{"id":"c","text":"Equity"},{"id":"d","text":"Esprit de corps"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 34;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 34, 'Nursing & General', 'A registered nurse is planning work assignments for a busy surgical ward. Which of the following activities should not be delegated to unlicensed assistive personnel?', '[{"id":"a","text":"Making an unoccupied bed"},{"id":"b","text":"Recording oral intake of a stable patient"},{"id":"c","text":"Initial assessment of a newly admitted patient"},{"id":"d","text":"Assisting a stable patient to walk"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 35;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 35, 'Nursing & General', 'While using the Programme Evaluation and Review Technique (PERT) for a hospital project, the manager identifies the critical path. What does this path represent?', '[{"id":"a","text":"The path with the lowest cost"},{"id":"b","text":"The shortest sequence of activities"},{"id":"c","text":"The path containing optional activities"},{"id":"d","text":"The longest sequence, deciding minimum project duration"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 36;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 36, 'Nursing & General', 'One registered nurse holds 24-hour responsibility for planning the care of assigned patients from admission to discharge. Which method of nursing care assignment is this?', '[{"id":"a","text":"Functional nursing"},{"id":"b","text":"Primary nursing"},{"id":"c","text":"Team nursing"},{"id":"d","text":"Case method for one shift"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 37;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 37, 'Nursing & General', 'A child gradually learns the language, values, norms and accepted behaviour of society through family, school and peer groups. This lifelong process is called:', '[{"id":"a","text":"Socialisation"},{"id":"b","text":"Social stratification"},{"id":"c","text":"Urbanisation"},{"id":"d","text":"Social control"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 38;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 38, 'Nursing & General', 'According to C. H. Cooley, a small group marked by intimate, face-to-face association and cooperation, such as the family, is classified as a:', '[{"id":"a","text":"Secondary group"},{"id":"b","text":"Reference group"},{"id":"c","text":"Primary group"},{"id":"d","text":"Out-group"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 39;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 39, 'Nursing & General', 'In a particular system of social stratification, a person''s status is fixed by birth, marriage is usually within the group and mobility is highly restricted. This system is:', '[{"id":"a","text":"Class"},{"id":"b","text":"Caste"},{"id":"c","text":"Clan"},{"id":"d","text":"Crowd"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 40;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 40, 'Nursing & General', 'Medical technology in a community advances rapidly, but people''s beliefs and customs change much more slowly. Which sociologist described this as "cultural lag"?', '[{"id":"a","text":"Emile Durkheim"},{"id":"b","text":"Max Weber"},{"id":"c","text":"Auguste Comte"},{"id":"d","text":"William F. Ogburn"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 41;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 41, 'Nursing & General', 'During a community survey, a nurse records a family in which one man is married to more than one woman at the same time. Which term describes this form of marriage?', '[{"id":"a","text":"Polygyny"},{"id":"b","text":"Polyandry"},{"id":"c","text":"Monogamy"},{"id":"d","text":"Endogamy"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 42;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 42, 'Nursing & General', 'Certain social norms carry strong moral significance, and their violation invites serious condemnation from society. These norms are known as:', '[{"id":"a","text":"Folkways"},{"id":"b","text":"Fashions"},{"id":"c","text":"Mores"},{"id":"d","text":"Fads"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 43;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 43, 'Nursing & General', 'Twenty-four hours after a total thyroidectomy, a patient reports tingling around the mouth and develops carpopedal spasm. Which medication should the nurse keep ready?', '[{"id":"a","text":"Potassium chloride"},{"id":"b","text":"Calcium gluconate"},{"id":"c","text":"Sodium bicarbonate"},{"id":"d","text":"Propylthiouracil"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 44;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 44, 'Nursing & General', 'A patient with diabetic ketoacidosis has deep rapid breathing, severe dehydration and a blood glucose of 520 mg/dL. Which intervention should be initiated first?', '[{"id":"a","text":"Oral hypoglycaemic agents"},{"id":"b","text":"Intravenous 25% dextrose"},{"id":"c","text":"Routine sodium bicarbonate infusion"},{"id":"d","text":"Intravenous isotonic saline"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 45;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 45, 'Nursing & General', 'A nurse observes continuous bubbling in the water-seal chamber of a patient''s chest drainage system. What does this finding most likely indicate?', '[{"id":"a","text":"An air leak in the system or pleural space"},{"id":"b","text":"Complete re-expansion of the lung"},{"id":"c","text":"Blockage of the chest tube by a clot"},{"id":"d","text":"Normal functioning of the drainage unit"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 46;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 46, 'Nursing & General', 'A patient with a severe head injury is being monitored for rising intracranial pressure. Which set of findings represents Cushing''s triad?', '[{"id":"a","text":"Hypotension, tachycardia and tachypnoea"},{"id":"b","text":"Fever, neck rigidity and photophobia"},{"id":"c","text":"Widened pulse pressure, bradycardia and irregular breathing"},{"id":"d","text":"Hypotension, muffled heart sounds and distended neck veins"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 47;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 47, 'Nursing & General', 'A few hours after transurethral resection of the prostate with glycine irrigation, a patient becomes confused and nauseated, with a serum sodium of 118 mEq/L. What should be suspected?', '[{"id":"a","text":"Septic shock"},{"id":"b","text":"TUR syndrome"},{"id":"c","text":"Pulmonary embolism"},{"id":"d","text":"Bladder spasm"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 48;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 48, 'Nursing & General', 'A patient with heart failure complains of breathlessness on lying flat and has bilateral basal crackles. These manifestations mainly indicate failure of which part of the heart?', '[{"id":"a","text":"Right atrium"},{"id":"b","text":"Right ventricle"},{"id":"c","text":"Pericardium"},{"id":"d","text":"Left ventricle"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 49;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 49, 'Nursing & General', 'Before administering oral digoxin to an adult with atrial fibrillation, the nurse counts an apical pulse of 52 beats per minute. What is the most appropriate action?', '[{"id":"a","text":"Give the full dose as prescribed"},{"id":"b","text":"Give a double dose to improve cardiac output"},{"id":"c","text":"Withhold the dose and inform the physician"},{"id":"d","text":"Give the dose with an antacid"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 50;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 50, 'Nursing & General', 'A patient on a continuous unfractionated heparin infusion develops major bleeding with a markedly prolonged aPTT. Which agent is the specific antidote?', '[{"id":"a","text":"Protamine sulphate"},{"id":"b","text":"Vitamin K"},{"id":"c","text":"Tranexamic acid"},{"id":"d","text":"Flumazenil"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 51;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 51, 'Nursing & General', 'A patient receiving high-dose furosemide complains of muscle weakness and cramps, and the ECG shows U waves. Which electrolyte imbalance is most likely?', '[{"id":"a","text":"Hyperkalaemia"},{"id":"b","text":"Hypercalcaemia"},{"id":"c","text":"Hypernatraemia"},{"id":"d","text":"Hypokalaemia"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 52;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 52, 'Nursing & General', 'A young adult is brought to the emergency department after ingesting a large quantity of paracetamol tablets. Which antidote should the nurse prepare?', '[{"id":"a","text":"Naloxone"},{"id":"b","text":"N-acetylcysteine"},{"id":"c","text":"Atropine"},{"id":"d","text":"Deferoxamine"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 53;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 53, 'Nursing & General', 'A hypertensive patient taking enalapril reports a persistent dry cough with no signs of infection. Accumulation of which substance is mainly responsible?', '[{"id":"a","text":"Histamine"},{"id":"b","text":"Serotonin"},{"id":"c","text":"Bradykinin"},{"id":"d","text":"Dopamine"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 54;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 54, 'Nursing & General', 'A woman with severe pre-eclampsia is receiving magnesium sulphate. Which finding is usually the earliest clinical sign of magnesium toxicity?', '[{"id":"a","text":"Loss of the patellar reflex"},{"id":"b","text":"Cardiac arrest"},{"id":"c","text":"Respiratory arrest"},{"id":"d","text":"Marked increase in urine output"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 55;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 55, 'Nursing & General', 'Histological examination of heart muscle after an acute myocardial infarction shows preserved cell outlines with loss of nuclei. Which type of necrosis is this?', '[{"id":"a","text":"Liquefactive necrosis"},{"id":"b","text":"Caseous necrosis"},{"id":"c","text":"Fat necrosis"},{"id":"d","text":"Coagulative necrosis"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 56;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 56, 'Nursing & General', 'A lymph node biopsy from a young adult with painless cervical swelling shows Reed-Sternberg cells. Which diagnosis do these cells characterise?', '[{"id":"a","text":"Multiple myeloma"},{"id":"b","text":"Hodgkin lymphoma"},{"id":"c","text":"Chronic myeloid leukaemia"},{"id":"d","text":"Burkitt lymphoma"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 57;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 57, 'Nursing & General', 'A physician orders glycated haemoglobin (HbA1c) for a patient with diabetes. This test reflects average blood glucose control over approximately which period?', '[{"id":"a","text":"Previous 24 hours"},{"id":"b","text":"Previous 1–2 weeks"},{"id":"c","text":"Previous 2–3 months"},{"id":"d","text":"Previous 9–12 months"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 58;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 58, 'Nursing & General', 'In a chronic smoker, the ciliated columnar epithelium of the bronchus is replaced by stratified squamous epithelium. This adaptive change is called:', '[{"id":"a","text":"Metaplasia"},{"id":"b","text":"Hyperplasia"},{"id":"c","text":"Dysplasia"},{"id":"d","text":"Hypertrophy"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 59;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 59, 'Nursing & General', 'A blood report shows low haemoglobin, microcytic hypochromic red cells, low serum ferritin and raised total iron-binding capacity. What is the most likely diagnosis?', '[{"id":"a","text":"Megaloblastic anaemia"},{"id":"b","text":"Aplastic anaemia"},{"id":"c","text":"Haemolytic anaemia"},{"id":"d","text":"Iron deficiency anaemia"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 60;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 60, 'Nursing & General', 'A child has generalised oedema, urinary protein loss above the nephrotic range, low serum albumin and raised cholesterol. Which condition do these findings indicate?', '[{"id":"a","text":"Acute pyelonephritis"},{"id":"b","text":"Nephrotic syndrome"},{"id":"c","text":"Cystitis"},{"id":"d","text":"Renal calculus"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 61;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 61, 'Nursing & General', 'The cardiac impulse normally originates in a specialised tissue that sets the rhythm of the whole heart. Which structure acts as the natural pacemaker?', '[{"id":"a","text":"Sinoatrial node"},{"id":"b","text":"Atrioventricular node"},{"id":"c","text":"Bundle of His"},{"id":"d","text":"Purkinje fibres"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 62;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 62, 'Nursing & General', 'A dehydrated person passes a small quantity of concentrated urine. Which hormone mainly increases water reabsorption from the collecting ducts of the kidney?', '[{"id":"a","text":"Oxytocin"},{"id":"b","text":"Calcitonin"},{"id":"c","text":"Antidiuretic hormone"},{"id":"d","text":"Atrial natriuretic peptide"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 63;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 63, 'Nursing & General', 'Following a fracture of the mid-shaft of the humerus, a patient is unable to extend the wrist and develops wrist drop. Which nerve is most likely injured?', '[{"id":"a","text":"Median nerve"},{"id":"b","text":"Radial nerve"},{"id":"c","text":"Ulnar nerve"},{"id":"d","text":"Axillary nerve"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 64;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 64, 'Nursing & General', 'A preterm baby develops respiratory distress because of surfactant deficiency. Which cells of the lung are normally responsible for producing surfactant?', '[{"id":"a","text":"Type I pneumocytes"},{"id":"b","text":"Alveolar macrophages"},{"id":"c","text":"Goblet cells"},{"id":"d","text":"Type II pneumocytes"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 65;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 65, 'Nursing & General', 'Glycolysis is regulated at several steps within the cytoplasm of the cell. Which enzyme is considered the principal rate-limiting enzyme of this pathway?', '[{"id":"a","text":"Aldolase"},{"id":"b","text":"Phosphofructokinase-1"},{"id":"c","text":"Enolase"},{"id":"d","text":"Lactate dehydrogenase"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 66;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 66, 'Nursing & General', 'A newborn screening test suggests phenylketonuria, and the mother is advised a special diet for the baby. Deficiency of which enzyme usually causes this disorder?', '[{"id":"a","text":"Tyrosinase"},{"id":"b","text":"Homogentisate oxidase"},{"id":"c","text":"Galactose-1-phosphate uridyltransferase"},{"id":"d","text":"Phenylalanine hydroxylase"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 67;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 67, 'Nursing & General', 'During prolonged starvation, the body produces ketone bodies as an alternative source of energy. In which organ are these ketone bodies mainly synthesised?', '[{"id":"a","text":"Liver"},{"id":"b","text":"Skeletal muscle"},{"id":"c","text":"Kidney medulla"},{"id":"d","text":"Spleen"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 68;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 68, 'Nursing & General', 'An arterial blood gas report shows pH 7.28, PaCO2 30 mmHg and bicarbonate 14 mEq/L. How should the nurse interpret this report?', '[{"id":"a","text":"Respiratory acidosis"},{"id":"b","text":"Metabolic alkalosis"},{"id":"c","text":"Metabolic acidosis with partial respiratory compensation"},{"id":"d","text":"Respiratory alkalosis"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 69;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 69, 'Nursing & General', 'A school health nurse is screening children for vitamin A deficiency in a rural area. Which of the following is usually the earliest symptom?', '[{"id":"a","text":"Keratomalacia"},{"id":"b","text":"Corneal ulcer"},{"id":"c","text":"Corneal scar"},{"id":"d","text":"Night blindness"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 70;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 70, 'Nursing & General', 'A 2-year-old child on a mainly starchy diet has apathy, skin changes, sparse hair and low serum albumin. Which feature is characteristic of kwashiorkor?', '[{"id":"a","text":"Bilateral pitting oedema"},{"id":"b","text":"Marked wasting without oedema"},{"id":"c","text":"Excessive appetite with weight gain"},{"id":"d","text":"Bleeding spongy gums"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 71;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 71, 'Nursing & General', 'A patient with chronic kidney disease has a serum potassium of 6.0 mEq/L and receives dietary advice. Which food should the nurse ask the patient to restrict?', '[{"id":"a","text":"Apple"},{"id":"b","text":"Boiled white rice"},{"id":"c","text":"Banana"},{"id":"d","text":"Sago"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 72;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 72, 'Nursing & General', 'A patient''s meal provides 50 g of carbohydrate, 20 g of protein and 10 g of fat. Using standard energy values, what is the total energy supplied?', '[{"id":"a","text":"320 kcal"},{"id":"b","text":"370 kcal"},{"id":"c","text":"420 kcal"},{"id":"d","text":"470 kcal"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 73;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 73, 'Nursing & General', 'A man who is scolded by his officer at work returns home and shouts at his children for a trivial matter. Which defence mechanism is he using?', '[{"id":"a","text":"Projection"},{"id":"b","text":"Sublimation"},{"id":"c","text":"Displacement"},{"id":"d","text":"Reaction formation"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 74;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 74, 'Nursing & General', 'In a well-known experiment, a dog began to salivate on hearing a bell that had repeatedly been paired with food. Which type of learning does this demonstrate?', '[{"id":"a","text":"Operant conditioning"},{"id":"b","text":"Classical conditioning"},{"id":"c","text":"Insight learning"},{"id":"d","text":"Observational learning"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 75;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 75, 'Nursing & General', 'According to Maslow''s hierarchy, a patient''s basic physiological needs such as oxygen, food and sleep have been met. Which level of need comes next?', '[{"id":"a","text":"Self-esteem"},{"id":"b","text":"Love and belonging"},{"id":"c","text":"Self-actualisation"},{"id":"d","text":"Safety and security"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 76;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 76, 'Nursing & General', 'A patient with a stab injury arrives in the emergency department wearing blood-stained clothes. What is the most appropriate way for the nurse to preserve this evidence?', '[{"id":"a","text":"Wash the clothes and return them to relatives"},{"id":"b","text":"Air-dry, pack each item separately in paper bags and label"},{"id":"c","text":"Pack all wet items together in one sealed plastic bag"},{"id":"d","text":"Cut through the stab holes and discard the clothes"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 77;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 77, 'Nursing & General', 'While examining a body, the stiffening of muscles after death known as rigor mortis is observed. Which biochemical change is mainly responsible for it?', '[{"id":"a","text":"Excess production of ATP"},{"id":"b","text":"Rise in blood glucose"},{"id":"c","text":"Depletion of ATP in muscle fibres"},{"id":"d","text":"Increased oxygen supply to muscles"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 78;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 78, 'Nursing & General', 'A critically injured patient in a medico-legal case wishes to make a statement about the cause of the injuries. Who is the most preferred authority to record this dying declaration?', '[{"id":"a","text":"Magistrate"},{"id":"b","text":"Ward attendant"},{"id":"c","text":"Patient''s relative"},{"id":"d","text":"Hospital security guard"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 79;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 79, 'Nursing & General', 'A newly diagnosed adult with drug-sensitive pulmonary tuberculosis is registered under the National TB Elimination Programme. Which is the standard treatment regimen?', '[{"id":"a","text":"2HRZ followed by 4HR"},{"id":"b","text":"6HRZE followed by 2HR"},{"id":"c","text":"2HRZES followed by 6HE"},{"id":"d","text":"2HRZE followed by 4HRE"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 80;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 80, 'Nursing & General', 'Under the Anaemia Mukt Bharat strategy, what daily prophylactic iron and folic acid supplement is advised for a non-anaemic pregnant woman from the second trimester?', '[{"id":"a","text":"30 mg elemental iron and 250 mcg folic acid"},{"id":"b","text":"60 mg elemental iron and 500 mcg folic acid"},{"id":"c","text":"100 mg elemental iron and 100 mcg folic acid"},{"id":"d","text":"45 mg elemental iron and 400 mcg folic acid"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 81;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 81, 'Nursing & General', 'A non-pregnant adult with normal G6PD status has uncomplicated Plasmodium vivax malaria. Which treatment is recommended under the national drug policy?', '[{"id":"a","text":"Artemisinin combination therapy alone for 1 day"},{"id":"b","text":"Primaquine single dose only"},{"id":"c","text":"Chloroquine for 3 days with primaquine for 14 days"},{"id":"d","text":"Quinine injection for 14 days"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 82;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 82, 'Nursing & General', 'A researcher records the following pain-related waiting times in minutes: 12, 15, 11, 20, 18, 15 and 40. What is the median of this data set?', '[{"id":"a","text":"15"},{"id":"b","text":"18"},{"id":"c","text":"19"},{"id":"d","text":"20"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 83;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 83, 'Nursing & General', 'The haemoglobin values of a large group of adults follow a normal distribution curve. Approximately what percentage of values lies within two standard deviations of the mean?', '[{"id":"a","text":"50%"},{"id":"b","text":"68%"},{"id":"c","text":"80%"},{"id":"d","text":"95%"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 84;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 84, 'Nursing & General', 'A researcher concludes that a new dressing method is effective, although in reality there is no difference between the two methods. Which error has been committed?', '[{"id":"a","text":"Type II error"},{"id":"b","text":"Type I error"},{"id":"c","text":"Sampling frame error"},{"id":"d","text":"Observer bias"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 85;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 85, 'Nursing & General', 'A nurse researcher randomly allocates eligible patients to an intervention group and a control group, then compares outcomes. Which research design is being used?', '[{"id":"a","text":"Case-control study"},{"id":"b","text":"Cross-sectional survey"},{"id":"c","text":"Randomised controlled trial"},{"id":"d","text":"Case series"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 86;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 86, 'Nursing & General', 'A fixed mass of gas is kept at a constant temperature, and its volume decreases as the pressure on it is increased. Which gas law explains this relationship?', '[{"id":"a","text":"Charles''s law"},{"id":"b","text":"Henry''s law"},{"id":"c","text":"Boyle''s law"},{"id":"d","text":"Dalton''s law"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 87;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 87, 'Nursing & General', 'A laboratory compares two solutions, one with a pH of 4 and the other with a pH of 6. How does the hydrogen ion concentration of the first compare with the second?', '[{"id":"a","text":"100 times higher"},{"id":"b","text":"2 times higher"},{"id":"c","text":"10 times higher"},{"id":"d","text":"100 times lower"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 88;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 88, 'Nursing & General', 'A sample of red blood cells is accidentally placed in distilled water, which is markedly hypotonic to the cells. What is most likely to happen to them?', '[{"id":"a","text":"They will shrink and become crenated"},{"id":"b","text":"They will remain unchanged"},{"id":"c","text":"They will clump into a fibrin clot"},{"id":"d","text":"They will swell and undergo haemolysis"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 89;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 89, 'Nursing & General', 'A nurse is drafting a formal handover report and wants it to be grammatically accurate. Which of the following sentences is correct?', '[{"id":"a","text":"Neither of the nurses were present during the handover."},{"id":"b","text":"Neither of the nurses was present during the handover."},{"id":"c","text":"Neither of the nurse was present during the handover."},{"id":"d","text":"Neither of the nurses are present during the handover."}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 90;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 90, 'Nursing & General', 'Read the sentence: "The nurse administered the injection." Which option correctly converts this sentence into the passive voice?', '[{"id":"a","text":"The injection is administered by the nurse."},{"id":"b","text":"The injection has administered the nurse."},{"id":"c","text":"The injection was administered by the nurse."},{"id":"d","text":"The injection was being administered by the nurse."}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 91;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 91, 'Nursing & General', 'A pathology report describes a patient''s breast lump as "benign", and the patient asks what the word means. Which is the closest meaning of this term?', '[{"id":"a","text":"Non-cancerous or harmless"},{"id":"b","text":"Rapidly spreading"},{"id":"c","text":"Life-threatening"},{"id":"d","text":"Highly infectious"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 92;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 92, 'Nursing & General', 'Under the National Health Mission, an ASHA worker serves as a link between the community and the health system. What is the general population norm per ASHA in rural plain areas?', '[{"id":"a","text":"3,000"},{"id":"b","text":"5,000"},{"id":"c","text":"500"},{"id":"d","text":"1,000"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 93;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 93, 'Nursing & General', 'A health planner is establishing a new Sub-Centre in a rural plain area. According to the standard population norm, what population should it cover?', '[{"id":"a","text":"3,000"},{"id":"b","text":"5,000"},{"id":"c","text":"20,000"},{"id":"d","text":"30,000"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 94;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 94, 'Nursing & General', 'In a village with 5,000 people at risk, 50 new cases of a disease are detected during one year. What is the annual incidence rate per 1,000 population?', '[{"id":"a","text":"1"},{"id":"b","text":"5"},{"id":"c","text":"10"},{"id":"d","text":"50"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 95;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 95, 'Nursing & General', 'A community health nurse is checking the chlorination of a drinking water supply. What minimum free residual chlorine is recommended after one hour of contact time?', '[{"id":"a","text":"0.5 mg per litre"},{"id":"b","text":"0.05 mg per litre"},{"id":"c","text":"5 mg per litre"},{"id":"d","text":"10 mg per litre"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 96;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 96, 'Nursing & General', 'Water samples from a village well are sent for bacteriological examination after an outbreak of diarrhoea. Which organism is the most specific indicator of recent faecal contamination?', '[{"id":"a","text":"Staphylococcus aureus"},{"id":"b","text":"Clostridium tetani"},{"id":"c","text":"Pseudomonas aeruginosa"},{"id":"d","text":"Escherichia coli"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 97;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 97, 'Nursing & General', 'A mentally competent adult refuses a blood transfusion after being fully informed of the risks. By respecting this decision, which ethical principle is the nurse upholding?', '[{"id":"a","text":"Beneficence"},{"id":"b","text":"Autonomy"},{"id":"c","text":"Justice"},{"id":"d","text":"Paternalism"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'b', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 98;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 98, 'Nursing & General', 'A patient asks a direct question about the side effects of a prescribed drug, and the nurse answers truthfully without hiding facts. Which ethical principle is reflected?', '[{"id":"a","text":"Fidelity"},{"id":"b","text":"Justice"},{"id":"c","text":"Veracity"},{"id":"d","text":"Non-maleficence"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'c', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 99;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 99, 'Nursing & General', 'A nurse is recording patient data in an electronic health record at a shared ward computer. Which practice best protects patient confidentiality?', '[{"id":"a","text":"Log out after use and never share the password"},{"id":"b","text":"Keep one common password for all ward staff"},{"id":"c","text":"Leave the session open for the next nurse"},{"id":"d","text":"Send patient records through personal social media"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'a', null)
    on conflict (question_id) do nothing;
  end if;

  select id into v_qid from public.mt_questions where test_id = v_test_id and position = 100;
  if v_qid is null then
    insert into public.mt_questions (test_id, position, subject, body, options, status)
    values (v_test_id, 100, 'Nursing & General', 'A patient in a remote village needs a specialist opinion through an online consultation. Which Government of India platform is designed as the national telemedicine service?', '[{"id":"a","text":"CoWIN"},{"id":"b","text":"DigiLocker"},{"id":"c","text":"Nikshay"},{"id":"d","text":"eSanjeevani"}]'::jsonb, 'active')
    returning id into v_qid;

    insert into public.mt_question_keys (question_id, correct_option, explanation)
    values (v_qid, 'd', null)
    on conflict (question_id) do nothing;
  end if;
end $$;
