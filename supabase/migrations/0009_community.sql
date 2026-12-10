-- Community Discussion Hub tables for NetlistLab
-- Safe to run on top of existing schema.

create table if not exists public.community_threads (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  ecosystem text not null,
  title text not null,
  body text not null,
  tags text[] not null default '{}',
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  author_username text not null,
  author_avatar_url text,
  simulation_url text,
  schematic_image_url text,
  linked_project_slug text,
  linked_project_title text,
  is_solved boolean not null default false,
  accepted_reply_id uuid,
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.community_replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.community_threads(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  author_username text not null,
  author_avatar_url text,
  body text not null,
  simulation_url text,
  is_accepted boolean not null default false,
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_threads_ecosystem on public.community_threads (ecosystem);
create index if not exists idx_community_threads_created_at on public.community_threads (created_at desc);
create index if not exists idx_community_replies_thread_id on public.community_replies (thread_id);

alter table public.community_threads enable row level security;
alter table public.community_replies enable row level security;

create policy "Community threads are publicly readable"
  on public.community_threads for select
  using (true);

create policy "Authenticated users can create community threads"
  on public.community_threads for insert
  with check (auth.uid() is not null);

create policy "Thread authors can update their threads"
  on public.community_threads for update
  using (auth.uid() = author_id);

create policy "Community replies are publicly readable"
  on public.community_replies for select
  using (true);

create policy "Authenticated users can create community replies"
  on public.community_replies for insert
  with check (auth.uid() is not null);

create policy "Reply authors or thread authors can update replies"
  on public.community_replies for update
  using (
    auth.uid() = author_id
    or exists (
      select 1 from public.community_threads t
      where t.id = thread_id and t.author_id = auth.uid()
    )
  );
