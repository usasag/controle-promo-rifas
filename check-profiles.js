const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkProfiles() {
  console.log('🔍 Checking profiles and users...\n');
  
  // Check all profiles
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*');
  
  if (profilesError) {
    console.log('❌ Error fetching profiles:', profilesError.message);
  } else {
    console.log('📋 Profiles in database:', profiles?.length || 0);
    profiles?.forEach(p => {
      console.log(`   - ${p.name} (${p.email || p.id}) - Role: ${p.role}, Team: ${p.team_id || 'none'}`);
    });
  }
  
  // Check if handle_new_user trigger exists
  const { data: trigger, error: triggerError } = await supabase
    .rpc('pg_stat_get_function_entries', { funcid: 'handle_new_user' })
    .catch(() => ({ data: null, error: 'RPC not available' }));
  
  console.log('\n📌 Note: If your profile is missing, the trigger may not have fired.');
  console.log('   You can manually create a profile by running:');
  console.log('   INSERT INTO profiles (id, name, role) VALUES (\'your-user-id\', \'Your Name\', \'seller\');');
}

checkProfiles().catch(console.error);
