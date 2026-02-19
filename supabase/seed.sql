-- Seed data for UDV Promoção Rifa System
-- Run this after the initial migration

-- Insert teams (6 UDV teams)
INSERT INTO public.teams (id, name, color) VALUES
    ('11111111-1111-1111-1111-111111111001', 'DESAPEGO', '#8B5CF6'),
    ('11111111-1111-1111-1111-111111111002', 'JUSTIÇA', '#3B82F6'),
    ('11111111-1111-1111-1111-111111111003', 'BONDADE', '#10B981'),
    ('11111111-1111-1111-1111-111111111004', 'AMOR', '#EC4899'),
    ('11111111-1111-1111-1111-111111111005', 'SABEDORIA', '#F59E0B'),
    ('11111111-1111-1111-1111-111111111006', 'VERDADE', '#6366F1')
ON CONFLICT (id) DO NOTHING;

-- Insert promotion (Amor de Mãe 2025)
INSERT INTO public.promotions (id, name, ticket_price, total_tickets, draw_date, draw_url, is_active) VALUES
    ('22222222-2222-2222-2222-222222222001', 'Promoção Amor de Mãe 2025', 12.00, 5000, '2025-07-22', 'https://sorteador.com.br/xxx', true)
ON CONFLICT (id) DO NOTHING;

-- Insert prizes
INSERT INTO public.prizes (promotion_id, position, description) VALUES
    ('22222222-2222-2222-2222-222222222001', 1, '1º Prêmio - A definir'),
    ('22222222-2222-2222-2222-222222222001', 2, '2º Prêmio - A definir'),
    ('22222222-2222-2222-2222-222222222001', 3, '3º Prêmio - A definir')
ON CONFLICT (promotion_id, position) DO NOTHING;

-- Note: User profiles are created automatically when users sign up via Supabase Auth
-- The following are example INSERT statements you can run after users register:

-- Example: Update a user's profile after they register
-- UPDATE public.profiles SET 
--     name = 'Admin User',
--     role = 'admin',
--     team_id = '11111111-1111-1111-1111-111111111001'
-- WHERE email = 'admin@example.com';

-- Example sellers from the Excel data:
-- DESAPEGO team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'DESAPEGO', '85999990001', '11111111-1111-1111-1111-111111111001', 'seller', NULL),
--     (auth.uid(), 'Regis Bezerra Gomes', '85991550946', '11111111-1111-1111-1111-111111111001', 'seller', 'QM');

-- JUSTIÇA team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'Marcelo de Castro Brasil', '85999990002', '11111111-1111-1111-1111-111111111002', 'leader', 'QM'),
--     (auth.uid(), 'Vicente Alves Giffoni', '85999990003', '11111111-1111-1111-1111-111111111002', 'seller', 'QM');

-- BONDADE team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'José Maurício Guimarães Gomes', '85999990004', '11111111-1111-1111-1111-111111111003', 'leader', 'QM'),
--     (auth.uid(), 'Mônica de Araújo Campos Costa Sousa', '85999990005', '11111111-1111-1111-1111-111111111003', 'seller', 'CDC');

-- AMOR team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'Cássio Pereira Costa Sousa', '85999990006', '11111111-1111-1111-1111-111111111004', 'leader', 'QM'),
--     (auth.uid(), 'Emanuel Alves Giffoni', '85999990007', '11111111-1111-1111-1111-111111111004', 'seller', 'CDC');

-- SABEDORIA team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'Regis Bezerra Gomes', '85999990008', '11111111-1111-1111-1111-111111111005', 'leader', 'QM'),
--     (auth.uid(), 'Dimaranje José Moraes', '85997442266', '11111111-1111-1111-1111-111111111005', 'seller', 'QM');

-- VERDADE team members
-- INSERT INTO public.profiles (id, name, phone, team_id, role, grau) VALUES
--     (auth.uid(), 'Vicente de Paula Giffoni Filho', '85999990009', '11111111-1111-1111-1111-111111111006', 'leader', 'QM'),
--     (auth.uid(), 'Branda de Pádua Carneiro Vasconcelos Lessa', '85999990010', '11111111-1111-1111-1111-111111111006', 'seller', 'CDC');

-- Update team leaders
-- UPDATE public.teams SET leader_id = (SELECT id FROM public.profiles WHERE name = 'José Maurício Guimarães Gomes') WHERE name = 'BONDADE';
-- UPDATE public.teams SET leader_id = (SELECT id FROM public.profiles WHERE name = 'Cássio Pereira Costa Sousa') WHERE name = 'AMOR';
-- etc.
