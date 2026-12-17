-- ============================================================================
-- 009_mt_exam_engine.sql
-- Atomic PostgreSQL functions for Phase 2 Exam Engine:
--   1. mt_merge_responses (row-locked timestamp-based delta merge + device check)
--   2. mt_finalize_attempt (row-locked idempotent scoring + mt_first_results)
--   3. mt_finalize_expired (lazy expiration sweep for a test)
-- Run in Supabase SQL Editor with Role = postgres
-- ============================================================================

create or replace function public.mt_merge_responses(
  p_attempt_id uuid,
  p_student_id uuid,
  p_device_id text,
  p_seq int,
  p_delta jsonb,
  p_current_index int,
  p_tab_hidden_count int default 0
)
returns table (
  ok boolean,
  code text,
  server_time timestamptz,
  expires_at timestamptz,
  responses jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.mt_attempts%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_merged jsonb;
  v_qid text;
  v_incoming jsonb;
  v_existing jsonb;
  v_t_new bigint;
  v_t_old bigint;
begin
  select * into v_row
  from public.mt_attempts
  where id = p_attempt_id
  for update;

  if not found or v_row.student_id <> p_student_id then
    return query select false, 'NOT_FOUND'::text, v_now, null::timestamptz, '{}'::jsonb;
    return;
  end if;

  if v_row.status <> 'in_progress' then
    return query select false, 'ALREADY_FINALIZED'::text, v_now, v_row.expires_at, v_row.responses;
    return;
  end if;

  if v_now > v_row.expires_at + interval '15 seconds' then
    return query select false, 'EXPIRED'::text, v_now, v_row.expires_at, v_row.responses;
    return;
  end if;

  if v_row.device_id is not null and v_row.device_id <> '' and p_device_id is not null and v_row.device_id <> p_device_id then
    return query select false, 'DEVICE_MISMATCH'::text, v_now, v_row.expires_at, v_row.responses;
    return;
  end if;

  v_merged := coalesce(v_row.responses, '{}'::jsonb);

  if p_delta is not null and jsonb_typeof(p_delta) = 'object' then
    for v_qid, v_incoming in select * from jsonb_each(p_delta)
    loop
      v_existing := v_merged -> v_qid;
      v_t_new := coalesce((v_incoming->>'t')::bigint, 0);
      v_t_old := coalesce((v_existing->>'t')::bigint, -1);
      if v_existing is null or v_t_new >= v_t_old then
        v_merged := jsonb_set(v_merged, array[v_qid], v_incoming, true);
      end if;
    end loop;
  end if;

  update public.mt_attempts
  set
    responses = v_merged,
    current_index = greatest(0, p_current_index),
    sync_seq = greatest(sync_seq, p_seq),
    tab_hidden_count = greatest(tab_hidden_count, coalesce(p_tab_hidden_count, 0)),
    device_id = coalesce(nullif(v_row.device_id, ''), p_device_id),
    last_sync_at = v_now
  where id = p_attempt_id;

  return query select true, 'OK'::text, v_now, v_row.expires_at, v_merged;
end;
$$;

create or replace function public.mt_finalize_attempt(
  p_attempt_id uuid,
  p_called_from_submit boolean default false,
  p_final_delta jsonb default null,
  p_tab_hidden_count int default null
)
returns public.mt_attempts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.mt_attempts%rowtype;
  v_test public.mt_tests%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_merged jsonb;
  v_qid text;
  v_incoming jsonb;
  v_existing jsonb;
  v_t_new bigint;
  v_t_old bigint;
  v_q record;
  v_ans text;
  v_correct int := 0;
  v_wrong int := 0;
  v_unattempted int := 0;
  v_score numeric(7,2);
  v_accuracy numeric(5,2);
  v_submitted_at timestamptz;
  v_new_status text;
begin
  select * into v_row
  from public.mt_attempts
  where id = p_attempt_id
  for update;

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  if v_row.status <> 'in_progress' then
    return v_row;
  end if;

  select * into v_test
  from public.mt_tests
  where id = v_row.test_id;

  v_merged := coalesce(v_row.responses, '{}'::jsonb);

  -- Accept final delta only if within 15s grace period when called from submit
  if p_called_from_submit and v_now <= v_row.expires_at + interval '15 seconds' and p_final_delta is not null and jsonb_typeof(p_final_delta) = 'object' then
    for v_qid, v_incoming in select * from jsonb_each(p_final_delta)
    loop
      v_existing := v_merged -> v_qid;
      v_t_new := coalesce((v_incoming->>'t')::bigint, 0);
      v_t_old := coalesce((v_existing->>'t')::bigint, -1);
      if v_existing is null or v_t_new >= v_t_old then
        v_merged := jsonb_set(v_merged, array[v_qid], v_incoming, true);
      end if;
    end loop;
  end if;

  for v_q in
    select q.id, q.status, k.correct_option
    from public.mt_questions q
    join public.mt_question_keys k on k.question_id = q.id
    where q.id = any(v_row.question_order)
  loop
    if v_q.status = 'dropped' then
      continue;
    end if;

    if v_q.status = 'bonus' then
      v_correct := v_correct + 1;
      continue;
    end if;

    v_ans := lower(nullif(trim(coalesce(v_merged -> (v_q.id::text) ->> 'o', '')), ''));
    if v_ans is null then
      v_unattempted := v_unattempted + 1;
    elsif v_ans = lower(v_q.correct_option) then
      v_correct := v_correct + 1;
    else
      v_wrong := v_wrong + 1;
    end if;
  end loop;

  v_score := round((v_correct * v_test.marks_correct - v_wrong * v_test.marks_negative)::numeric, 2);
  if (v_correct + v_wrong) > 0 then
    v_accuracy := round(((v_correct::numeric / (v_correct + v_wrong)::numeric) * 100)::numeric, 2);
  else
    v_accuracy := 0;
  end if;

  v_new_status := case when p_called_from_submit then 'submitted' else 'auto_submitted' end;
  v_submitted_at := least(v_now, v_row.expires_at);

  update public.mt_attempts
  set
    status = v_new_status,
    submitted_at = v_submitted_at,
    responses = v_merged,
    tab_hidden_count = greatest(tab_hidden_count, coalesce(p_tab_hidden_count, 0)),
    key_version = v_test.key_version,
    score = v_score,
    correct = v_correct,
    wrong = v_wrong,
    unattempted = v_unattempted,
    accuracy = v_accuracy
  where id = p_attempt_id
  returning * into v_row;

  if v_row.ranked then
    insert into public.mt_first_results (
      student_id, test_id, attempt_id, score, correct, wrong, unattempted, submitted_at
    )
    values (
      v_row.student_id, v_row.test_id, v_row.id, v_score, v_correct, v_wrong, v_unattempted, v_submitted_at
    )
    on conflict (student_id, test_id) do nothing;
  end if;

  return v_row;
end;
$$;

create or replace function public.mt_finalize_expired(p_test_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_count int := 0;
begin
  for v_id in
    select id
    from public.mt_attempts
    where test_id = p_test_id
      and status = 'in_progress'
      and expires_at + interval '15 seconds' < timezone('utc', now())
  loop
    perform public.mt_finalize_attempt(v_id, false, null, null);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;
