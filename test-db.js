const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function test() {
  console.log('🔍 Testing Supabase connection...\n');
  console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('Key:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'set (' + process.env.SUPABASE_SERVICE_ROLE_KEY.length + ' chars)' : 'MISSING');
  console.log('\n--- Checking Tables ---');
  
  const tables = ['teams', 'profiles', 'promotions', 'sales', 'payments', 'prizes'];
  for (const table of tables) {
    const { data, error, count } = await supabase.from(table).select('*', { count: 'exact' }).limit(1);
    if (error) {
      console.log(`❌ ${table}: ${error.message}`);
    } else {
      console.log(`✅ ${table}: exists (${count} rows)`);
    }
  }
  
  console.log('\n--- Checking Views ---');
  const views = ['v_seller_rankings', 'v_team_rankings', 'v_daily_sales'];
  for (const view of views) {
    const { data, error } = await supabase.from(view).select('*').limit(1);
    if (error) {
      console.log(`❌ ${view}: ${error.message}`);
    } else {
      console.log(`✅ ${view}: exists`);
    }
  }
  
  console.log('\n--- Testing Active Promotion ---');
  const { data: promo, error: promoError } = await supabase
    .from('promotions')
    .select('*')
    .eq('is_active', true)
    .single();
  
  if (promoError) {
    console.log('❌ No active promotion:', promoError.message);
  } else {
    console.log('✅ Active promotion:', promo.name);
  }
  
  console.log('\n--- Checking Teams ---');
  const { data: teams, error: teamsError } = await supabase.from('teams').select('*');
  if (teamsError) {
    console.log('❌ Error fetching teams:', teamsError.message);
  } else if (!teams || teams.length === 0) {
    console.log('⚠️ No teams found. Run the seed.sql!');
  } else {
    console.log('✅ Teams:', teams.map(t => t.name).join(', '));
  }
}

test().catch(console.error);
