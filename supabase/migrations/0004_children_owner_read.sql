-- INSERT ... RETURNING checks read policies before the membership trigger runs,
-- so owners need a direct read policy on their own rows (permissive policies are OR-ed).
create policy "children: owner read" on public.children for select using (owner_id = auth.uid());
