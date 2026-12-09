-- Only signed-in users need these; get_invite stays public so invite links can show who is inviting.
revoke execute on function public.accept_invite(text), public.co_member_names(), public.create_tg_link_code(),
  public.my_children(), public.unlink_telegram(), public.is_member(uuid), public.is_family(uuid), public.member_perm(uuid, text)
  from public, anon;
grant execute on function public.accept_invite(text), public.co_member_names(), public.create_tg_link_code(),
  public.my_children(), public.unlink_telegram(), public.is_member(uuid), public.is_family(uuid), public.member_perm(uuid, text)
  to authenticated;

-- Trigger functions are never called directly
revoke execute on function public.handle_new_user(), public.handle_new_child() from public, anon, authenticated;

alter function public.touch_updated_at() set search_path = '';
alter function public.try_uuid(text) set search_path = '';
