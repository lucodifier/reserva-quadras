quadras = [
  { nome: "Quadra 1", descricao: "Quadra society coberta", tamanho: "20x40 m", tipo: "society" },
  { nome: "Quadra 2", descricao: "Quadra de futsal", tamanho: "18x30 m", tipo: "futsal" }
].map do |dados|
  Quadra.find_or_create_by!(nome: dados[:nome]) { |q| q.assign_attributes(dados) }
end

demo = User.find_or_create_by!(login: "demo") { |u| u.nome = "Cliente Demo" }

amanha = Time.zone.today + 1
ocupado = Reserva.ativas.where(quadra: quadras.first, data: amanha)
                 .where("inicio < ? AND fim > ?", "19:00", "18:00").exists?
unless ocupado
  Reserva.create!(quadra: quadras.first, user: demo, data: amanha, inicio: "18:00", fim: "19:00",
                  status: "confirmada")
end

puts "Seed: #{Quadra.count} quadras, #{User.count} usuários, #{Reserva.count} reservas"
