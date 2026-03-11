-- TurnoverHQ Database Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard → SQL Editor)

-- ============================================================
-- TABLES
-- ============================================================

-- Properties table
CREATE TABLE properties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  city TEXT DEFAULT 'Naples',
  state TEXT DEFAULT 'FL',
  zip TEXT,
  neighborhood TEXT,
  beds INTEGER DEFAULT 1,
  baths NUMERIC(3,1) DEFAULT 1,
  nightly_rate NUMERIC(10,2),
  property_type TEXT DEFAULT 'condo' CHECK (property_type IN ('condo', 'house', 'villa', 'townhouse', 'duplex', 'other')),
  pool_type TEXT CHECK (pool_type IN ('private', 'shared', 'community', 'none')),
  lock_type TEXT CHECK (lock_type IN ('smart_lock', 'lockbox', 'key_handoff', 'front_desk', 'other')),
  hoa_rules TEXT,
  special_notes TEXT,
  ical_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team members
CREATE TABLE team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  role TEXT NOT NULL CHECK (role IN ('cleaner', 'inspector', 'pool_tech', 'handyman', 'manager', 'other')),
  notes TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Turnovers (a guest checkout → next guest checkin cycle)
CREATE TABLE turnovers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  checkout_date DATE NOT NULL,
  checkin_date DATE,
  guest_name_out TEXT,
  guest_name_in TEXT,
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'in_progress', 'completed', 'issue')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks (individual steps in a turnover chain)
CREATE TABLE tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  turnover_id UUID REFERENCES turnovers(id) ON DELETE CASCADE NOT NULL,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('clean', 'inspect', 'pool', 'restock', 'prep', 'maintenance', 'other')),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES team_members(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'issue', 'skipped')),
  sort_order INTEGER DEFAULT 0,
  due_date DATE,
  due_time TIME,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_properties_user ON properties(user_id);
CREATE INDEX idx_team_members_user ON team_members(user_id);
CREATE INDEX idx_turnovers_user ON turnovers(user_id);
CREATE INDEX idx_turnovers_property ON turnovers(property_id);
CREATE INDEX idx_turnovers_checkout ON turnovers(checkout_date);
CREATE INDEX idx_tasks_turnover ON tasks(turnover_id);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Properties: users see only their own
CREATE POLICY "Users manage own properties" ON properties
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Team members: users see only their own
CREATE POLICY "Users manage own team" ON team_members
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Turnovers: users see only their own
CREATE POLICY "Users manage own turnovers" ON turnovers
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Tasks: users see only their own
CREATE POLICY "Users manage own tasks" ON tasks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- AUTO-GENERATE TASK CHAIN ON TURNOVER INSERT
-- ============================================================

CREATE OR REPLACE FUNCTION generate_turnover_tasks()
RETURNS TRIGGER AS $$
BEGIN
  -- Clean
  INSERT INTO tasks (user_id, turnover_id, property_id, task_type, title, sort_order, due_date)
  VALUES (NEW.user_id, NEW.id, NEW.property_id, 'clean', 'Deep Clean', 1, NEW.checkout_date);

  -- Inspect
  INSERT INTO tasks (user_id, turnover_id, property_id, task_type, title, sort_order, due_date)
  VALUES (NEW.user_id, NEW.id, NEW.property_id, 'inspect', 'Quality Inspection', 2, NEW.checkout_date);

  -- Pool (only if property has a pool)
  IF EXISTS (SELECT 1 FROM properties WHERE id = NEW.property_id AND pool_type IS NOT NULL AND pool_type != 'none') THEN
    INSERT INTO tasks (user_id, turnover_id, property_id, task_type, title, sort_order, due_date)
    VALUES (NEW.user_id, NEW.id, NEW.property_id, 'pool', 'Pool Service', 3, NEW.checkout_date);
  END IF;

  -- Restock
  INSERT INTO tasks (user_id, turnover_id, property_id, task_type, title, sort_order, due_date)
  VALUES (NEW.user_id, NEW.id, NEW.property_id, 'restock', 'Supply Restock', 4, NEW.checkout_date);

  -- Prep
  INSERT INTO tasks (user_id, turnover_id, property_id, task_type, title, sort_order, due_date)
  VALUES (NEW.user_id, NEW.id, NEW.property_id, 'prep', 'Guest Prep', 5, NEW.checkout_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_turnover_created
  AFTER INSERT ON turnovers
  FOR EACH ROW
  EXECUTE FUNCTION generate_turnover_tasks();

-- ============================================================
-- AUTO-UPDATE turnover status when all tasks complete
-- ============================================================

CREATE OR REPLACE FUNCTION check_turnover_completion()
RETURNS TRIGGER AS $$
DECLARE
  total_tasks INTEGER;
  done_tasks INTEGER;
  issue_tasks INTEGER;
BEGIN
  SELECT COUNT(*),
         COUNT(*) FILTER (WHERE status = 'done' OR status = 'skipped'),
         COUNT(*) FILTER (WHERE status = 'issue')
  INTO total_tasks, done_tasks, issue_tasks
  FROM tasks WHERE turnover_id = NEW.turnover_id;

  IF issue_tasks > 0 THEN
    UPDATE turnovers SET status = 'issue', updated_at = NOW() WHERE id = NEW.turnover_id;
  ELSIF done_tasks = total_tasks AND total_tasks > 0 THEN
    UPDATE turnovers SET status = 'completed', updated_at = NOW() WHERE id = NEW.turnover_id;
  ELSIF done_tasks > 0 THEN
    UPDATE turnovers SET status = 'in_progress', updated_at = NOW() WHERE id = NEW.turnover_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_task_status_change
  AFTER UPDATE OF status ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION check_turnover_completion();

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER properties_updated_at BEFORE UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER turnovers_updated_at BEFORE UPDATE ON turnovers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
