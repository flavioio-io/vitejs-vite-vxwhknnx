import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rzkkcwkjkmcdoutajfsf.supabase.co';
const supabaseAnonKey = 'sb_publishable_sVdMFN3wNBu3Qpo7w2o5wQ_xEV3NvZO';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
