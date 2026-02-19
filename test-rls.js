const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Test with ANON key (what the client uses)
const supabaseAnon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Test with SERVICE ROLE key (admin)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function test() {
  console.log('🔍 Testing RLS policies...\n');
  
  const userId = '8fea7cb5-b5d8-4a01-bc05-67e6659b08c6'; // Your user ID
  
  console.log('1. Testing with SERVICE ROLE key (admin):');
  const { data: adminData, error: adminError } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (adminError) {
    console.log('   ❌ Error:', adminError.message);
  } else {
    console.log('   ✅ Found profile:', adminData.name);
  }
  
  console.log('\n2. Testing with ANON key (client) - without auth:');
  const { data: anonData, error: anonError } = await supabaseAnon
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (anonError) {
    console.log('   ❌ Error:', anonError.message);
    console.log('   ℹ️ This is expected - anon key can only read own profile when authenticated');
  } else {
    console.log('   ✅ Found profile:', anonData.name);
  }
  
  console.log('\n3. Testing if RLS policies exist:');
  const { data: policies, error: policyError } = await supabaseAdmin
    .rpc('pg_policies', { tablename: 'profiles' })
    .catch(async () => {
      // Try direct query
      const { data, error } = await supabaseAdmin
        .from('pg_policies')
        .select('*')
        .eq('tablename', 'profiles');
      return { data, error };
    });
  
  if (policies) {
    console.log('   Policies:', policies);
  }
  
  console.log('\n📋 Recommendation:');
  console.log('   The profile exists but RLS requires authentication.');
  console.log('   When you log in via the web app, the session token allows reading your own profile.');
  console.log('   If it still fails, check browser console for errors.');
}

test().catch(console.error);
