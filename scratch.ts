import { supabase } from './src/services/supabase/client';

async function test() {
  const { data } = await supabase.from('profiles').select('*').limit(5);
  console.log('Profiles sample:', data);
  const { data: students } = await supabase.from('profiles').select('*').eq('role', 'student').limit(5);
  console.log('Students:', students);
}

test();
