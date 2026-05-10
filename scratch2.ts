import { supabase } from './src/services/supabase/client';

async function test() {
  const { data, error } = await supabase.rpc('get_students');
  console.log('RPC get_students:', data, error);
}

test();
