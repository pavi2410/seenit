select message, created_at::text as stamp from alerts where user_id = :uid::text order by created_at desc limit 40
