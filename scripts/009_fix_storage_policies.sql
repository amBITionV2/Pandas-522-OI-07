-- Drop existing storage policies
DROP POLICY IF EXISTS "Users can upload their own capsule media" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own capsule media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own capsule media" ON storage.objects;

-- Create new storage policies that allow recipients to view shared media

-- Users can upload their own capsule media
CREATE POLICY "Users can upload their own capsule media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'capsule-media' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can view media from capsules they have access to
CREATE POLICY "Users can view capsule media they have access to"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'capsule-media' 
  AND (
    -- Owner can view their own media
    auth.uid()::text = (storage.foldername(name))[1]
    OR
    -- Recipients can view media from capsules shared with them
    EXISTS (
      SELECT 1 FROM capsules c
      WHERE c.user_id::text = (storage.foldername(name))[1]
      AND (
        c.intended_for_email = (SELECT email FROM profiles WHERE id = auth.uid())
        OR c.privacy = 'public'
        OR (c.privacy = 'shared' AND auth.uid()::text = ANY(SELECT jsonb_array_elements_text(c.collaboration_emails)))
      )
    )
  )
);

-- Users can delete their own capsule media
CREATE POLICY "Users can delete their own capsule media"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'capsule-media' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);
