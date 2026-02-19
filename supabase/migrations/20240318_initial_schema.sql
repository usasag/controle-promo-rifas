-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Teams table
CREATE TABLE IF NOT EXISTS public.teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    leader_id UUID,
    color TEXT DEFAULT '#3B82F6',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT UNIQUE,
    team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
    role TEXT NOT NULL DEFAULT 'seller' CHECK (role IN ('admin', 'treasurer', 'leader', 'seller')),
    grau TEXT CHECK (grau IN ('QM', 'CDC', 'CI', 'QS')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add foreign key for team leader
ALTER TABLE public.teams 
ADD CONSTRAINT fk_team_leader 
FOREIGN KEY (leader_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Promotions table
CREATE TABLE IF NOT EXISTS public.promotions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    ticket_price DECIMAL(10,2) DEFAULT 12.00,
    total_tickets INT DEFAULT 5000,
    draw_date DATE,
    draw_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sales table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promotion_id UUID NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    buyer_name TEXT NOT NULL,
    buyer_phone TEXT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    ticket_start INT,
    ticket_end INT,
    origin TEXT DEFAULT 'UDV' CHECK (origin IN ('UDV', 'Externo')),
    total_value DECIMAL(10,2) DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
    pix_receipt_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for ticket number lookups
CREATE INDEX IF NOT EXISTS idx_sales_tickets ON public.sales (ticket_start, ticket_end);
CREATE INDEX IF NOT EXISTS idx_sales_promotion ON public.sales (promotion_id);
CREATE INDEX IF NOT EXISTS idx_sales_seller ON public.sales (seller_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON public.sales (status);

-- Payments table (PIX confirmations)
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    confirmed_by UUID NOT NULL REFERENCES public.profiles(id),
    confirmed_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Installment plans table
CREATE TABLE IF NOT EXISTS public.installment_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    total_amount DECIMAL(10,2) NOT NULL,
    entry_amount DECIMAL(10,2) DEFAULT 0,
    installments_count INT DEFAULT 10,
    start_month TEXT DEFAULT 'mai',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Installment payments table
CREATE TABLE IF NOT EXISTS public.installment_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID NOT NULL REFERENCES public.installment_plans(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    paid BOOLEAN DEFAULT FALSE,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prizes table
CREATE TABLE IF NOT EXISTS public.prizes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    promotion_id UUID NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
    position INT NOT NULL CHECK (position BETWEEN 1 AND 10),
    description TEXT NOT NULL,
    winning_ticket INT,
    winner_name TEXT,
    winner_phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (promotion_id, position)
);

-- Function to auto-assign ticket numbers
CREATE OR REPLACE FUNCTION assign_ticket_numbers()
RETURNS TRIGGER AS $$
DECLARE
    last_ticket INT;
    promotion_rec RECORD;
BEGIN
    -- Get promotion details
    SELECT * INTO promotion_rec FROM public.promotions WHERE id = NEW.promotion_id;
    
    IF promotion_rec IS NULL THEN
        RAISE EXCEPTION 'Promotion not found';
    END IF;
    
    -- Get the last assigned ticket number for this promotion
    SELECT COALESCE(MAX(ticket_end), 0) INTO last_ticket
    FROM public.sales
    WHERE promotion_id = NEW.promotion_id AND status != 'cancelled';
    
    -- Assign ticket numbers
    NEW.ticket_start := last_ticket + 1;
    NEW.ticket_end := last_ticket + NEW.quantity;
    
    -- Calculate total value
    NEW.total_value := NEW.quantity * promotion_rec.ticket_price;
    
    -- Validate ticket availability
    IF NEW.ticket_end > promotion_rec.total_tickets THEN
        RAISE EXCEPTION 'Not enough tickets available. Requested: %, Available: %', 
            NEW.quantity, 
            promotion_rec.total_tickets - last_ticket;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-assigning tickets
DROP TRIGGER IF EXISTS trigger_assign_tickets ON public.sales;
CREATE TRIGGER trigger_assign_tickets
    BEFORE INSERT ON public.sales
    FOR EACH ROW
    EXECUTE FUNCTION assign_ticket_numbers();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS trigger_profiles_updated ON public.profiles;
CREATE TRIGGER trigger_profiles_updated
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_sales_updated ON public.sales;
CREATE TRIGGER trigger_sales_updated
    BEFORE UPDATE ON public.sales
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- Row Level Security (RLS)
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installment_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prizes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teams (public read)
CREATE POLICY "Teams are viewable by everyone" ON public.teams
    FOR SELECT USING (true);

CREATE POLICY "Only admins can manage teams" ON public.teams
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can manage all profiles" ON public.profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Leaders can view team profiles" ON public.profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.teams t
            JOIN public.profiles p ON p.team_id = t.id
            WHERE t.leader_id = auth.uid() AND p.team_id = t.id
        )
    );

-- RLS Policies for promotions (public read for active)
CREATE POLICY "Active promotions are viewable by everyone" ON public.promotions
    FOR SELECT USING (is_active = true);

CREATE POLICY "All promotions viewable by authenticated users" ON public.promotions
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Only admins can manage promotions" ON public.promotions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for sales
CREATE POLICY "Users can view own sales" ON public.sales
    FOR SELECT USING (seller_id = auth.uid());

CREATE POLICY "Users can create sales" ON public.sales
    FOR INSERT WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Users can update own pending sales" ON public.sales
    FOR UPDATE USING (seller_id = auth.uid() AND status = 'pending');

CREATE POLICY "Admins can manage all sales" ON public.sales
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Treasurers can view all sales" ON public.sales
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'treasurer')
        )
    );

CREATE POLICY "Treasurers can update sales status" ON public.sales
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'treasurer')
        )
    );

CREATE POLICY "Leaders can view team sales" ON public.sales
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles p
            JOIN public.teams t ON t.id = p.team_id
            WHERE p.id = sales.seller_id AND t.leader_id = auth.uid()
        )
    );

-- RLS Policies for payments
CREATE POLICY "Treasurers can manage payments" ON public.payments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'treasurer')
        )
    );

-- RLS Policies for installment_plans
CREATE POLICY "Users can view own installment plans" ON public.installment_plans
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.sales 
            WHERE id = sale_id AND seller_id = auth.uid()
        )
    );

CREATE POLICY "Treasurers can manage installment plans" ON public.installment_plans
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'treasurer')
        )
    );

-- RLS Policies for installment_payments
CREATE POLICY "Users can view own installment payments" ON public.installment_payments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.installment_plans ip
            JOIN public.sales s ON s.id = ip.sale_id
            WHERE ip.id = plan_id AND s.seller_id = auth.uid()
        )
    );

CREATE POLICY "Treasurers can manage installment payments" ON public.installment_payments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'treasurer')
        )
    );

-- RLS Policies for prizes (public read)
CREATE POLICY "Prizes are viewable by everyone" ON public.prizes
    FOR SELECT USING (true);

CREATE POLICY "Only admins can manage prizes" ON public.prizes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
        NEW.raw_user_meta_data->>'phone'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();

-- Views for analytics
CREATE OR REPLACE VIEW public.v_seller_rankings AS
SELECT 
    p.id as seller_id,
    p.name as seller_name,
    t.name as team_name,
    t.color as team_color,
    COUNT(s.id) as total_sales,
    SUM(s.quantity) as total_tickets,
    SUM(s.total_value) as total_value,
    SUM(CASE WHEN s.status = 'confirmed' THEN s.total_value ELSE 0 END) as confirmed_value,
    SUM(CASE WHEN s.status = 'pending' THEN s.total_value ELSE 0 END) as pending_value
FROM public.profiles p
LEFT JOIN public.sales s ON s.seller_id = p.id AND s.status != 'cancelled'
LEFT JOIN public.teams t ON t.id = p.team_id
WHERE p.is_active = true
GROUP BY p.id, p.name, t.name, t.color
ORDER BY total_value DESC;

CREATE OR REPLACE VIEW public.v_team_rankings AS
SELECT 
    t.id as team_id,
    t.name as team_name,
    t.color as team_color,
    COUNT(DISTINCT s.seller_id) as active_sellers,
    SUM(s.quantity) as total_tickets,
    SUM(s.total_value) as total_value,
    SUM(CASE WHEN s.status = 'confirmed' THEN s.total_value ELSE 0 END) as confirmed_value,
    SUM(CASE WHEN s.status = 'pending' THEN s.total_value ELSE 0 END) as pending_value
FROM public.teams t
LEFT JOIN public.sales s ON s.seller_id IN (
    SELECT id FROM public.profiles WHERE team_id = t.id
) AND s.status != 'cancelled'
GROUP BY t.id, t.name, t.color
ORDER BY total_value DESC;

CREATE OR REPLACE VIEW public.v_daily_sales AS
SELECT 
    DATE(created_at) as sale_date,
    promotion_id,
    COUNT(*) as total_sales,
    SUM(quantity) as total_tickets,
    SUM(total_value) as total_value
FROM public.sales
WHERE status != 'cancelled'
GROUP BY DATE(created_at), promotion_id
ORDER BY sale_date;

-- Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
