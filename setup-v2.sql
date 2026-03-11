-- TurnoverHQ v2 Schema: Checklists + Photo Verification
-- Run this in your Supabase SQL Editor AFTER setup.sql

-- ============================================================
-- CHECKLIST TEMPLATES (per property + task type)
-- ============================================================

CREATE TABLE checklist_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  task_type TEXT NOT NULL CHECK (task_type IN ('clean', 'inspect', 'pool', 'restock', 'prep', 'maintenance', 'other')),
  title TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- A checklist template has items
CREATE TABLE checklist_template_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID REFERENCES checklist_templates(id) ON DELETE CASCADE NOT NULL,
  label TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  photo_required BOOLEAN DEFAULT false
);

-- ============================================================
-- TASK CHECKLIST ITEMS (actual items checked off per task)
-- ============================================================

CREATE TABLE task_checklist_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  label TEXT NOT NULL,
  checked BOOLEAN DEFAULT false,
  photo_required BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  checked_at TIMESTAMPTZ,
  checked_by UUID REFERENCES team_members(id) ON DELETE SET NULL
);

-- ============================================================
-- TASK PHOTOS (verification photos per task)
-- ============================================================

CREATE TABLE task_photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  checklist_item_id UUID REFERENCES task_checklist_items(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  caption TEXT,
  uploaded_by UUID REFERENCES team_members(id) ON DELETE SET NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  approved BOOLEAN DEFAULT false,
  approved_at TIMESTAMPTZ
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_checklist_templates_user ON checklist_templates(user_id);
CREATE INDEX idx_checklist_templates_property ON checklist_templates(property_id);
CREATE INDEX idx_checklist_template_items_template ON checklist_template_items(template_id);
CREATE INDEX idx_task_checklist_items_task ON task_checklist_items(task_id);
CREATE INDEX idx_task_photos_task ON task_photos(task_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE checklist_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_template_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own checklist templates" ON checklist_templates
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own template items" ON checklist_template_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM checklist_templates WHERE id = template_id AND user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM checklist_templates WHERE id = template_id AND user_id = auth.uid())
  );

CREATE POLICY "Users manage own task checklist items" ON task_checklist_items
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own task photos" ON task_photos
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- AUTO-POPULATE CHECKLIST WHEN TASK IS CREATED
-- ============================================================

CREATE OR REPLACE FUNCTION populate_task_checklist()
RETURNS TRIGGER AS $$
DECLARE
  tmpl RECORD;
  item RECORD;
BEGIN
  -- Find matching template: property-specific first, then global (null property_id)
  FOR tmpl IN
    SELECT id FROM checklist_templates
    WHERE user_id = NEW.user_id
      AND task_type = NEW.task_type
      AND (property_id = NEW.property_id OR property_id IS NULL)
    ORDER BY property_id NULLS LAST
    LIMIT 1
  LOOP
    FOR item IN
      SELECT label, sort_order, photo_required
      FROM checklist_template_items
      WHERE template_id = tmpl.id
      ORDER BY sort_order
    LOOP
      INSERT INTO task_checklist_items (user_id, task_id, label, sort_order, photo_required)
      VALUES (NEW.user_id, NEW.id, item.label, item.sort_order, item.photo_required);
    END LOOP;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_task_created_populate_checklist
  AFTER INSERT ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION populate_task_checklist();

-- ============================================================
-- STORAGE BUCKET FOR PHOTOS
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('task-photos', 'task-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload photos
CREATE POLICY "Authenticated users can upload photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'task-photos');

-- Allow authenticated users to read photos
CREATE POLICY "Authenticated users can read photos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'task-photos');

-- Allow users to delete their own photos
CREATE POLICY "Users can delete own photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'task-photos');
