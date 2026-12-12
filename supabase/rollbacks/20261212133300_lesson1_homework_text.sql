update public.lessons l set homework = b.homework from backup.lessons_202612121333 b where l.id = b.id;
