-- Mesmos dados de db/seeds.rb. Rodar depois das migrations. Pode repetir.
BEGIN;

INSERT INTO quadras (nome, descricao, tamanho, tipo, created_at, updated_at)
VALUES
  ('Quadra 1', 'Quadra society coberta', '20x40 m', 'society', now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc'),
  ('Quadra 2', 'Quadra de futsal', '18x30 m', 'futsal', now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc')
ON CONFLICT (nome) DO NOTHING;

INSERT INTO users (nome, login, created_at, updated_at)
VALUES ('Cliente Demo', 'demo', now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc')
ON CONFLICT (login) DO NOTHING;

-- Uma reserva confirmada amanhã às 18h na Quadra 1, se o horário estiver livre.
INSERT INTO reservas (user_id, quadra_id, data, inicio, fim, status, expira_em, created_at, updated_at)
SELECT u.id, q.id, (now() AT TIME ZONE 'America/Sao_Paulo')::date + 1, '18:00', '19:00', 'confirmada',
       now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc', now() AT TIME ZONE 'utc'
FROM users u, quadras q
WHERE u.login = 'demo' AND q.nome = 'Quadra 1'
ON CONFLICT DO NOTHING;

COMMIT;

SELECT (SELECT count(*) FROM quadras) AS quadras,
       (SELECT count(*) FROM users) AS usuarios,
       (SELECT count(*) FROM reservas) AS reservas;
