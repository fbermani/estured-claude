-- 0128: activa los vínculos familiares de la preapertura que quedaron «pendientes de aprobación» (DR95).
-- Solo los de estudiantes que ya canjearon la invitación del familiar (llegaron por su link). Idempotente.
-- No toca vínculos rechazados ni retirados, ni estudiantes que ya tengan otro vínculo activo.

begin;

update public.family_links fl
set status = 'active', approved_at = coalesce(fl.approved_at, now())
where fl.status = 'pending_student_approval'
  and exists (
    select 1
    from public.preapertura_invitaciones inv
    join public.student_profiles sp on sp.user_id = inv.redeemed_by_user_id
    where inv.redeemed_at is not null
      and sp.id = fl.student_profile_id
      and inv.inviter_user_id = (select fm.user_id from public.family_members fm where fm.id = fl.family_member_id)
  )
  and not exists (
    select 1 from public.family_links other
    where other.student_profile_id = fl.student_profile_id and other.status = 'active'
  );

commit;

-- Verificación (esperado: 0 filas):
-- select fl.id from public.family_links fl
--   join public.family_members fm on fm.id = fl.family_member_id
--   join public.preapertura_invitaciones inv on inv.inviter_user_id = fm.user_id and inv.redeemed_at is not null
--  where fl.status = 'pending_student_approval';
