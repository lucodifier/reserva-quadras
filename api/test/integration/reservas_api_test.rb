require "test_helper"

class ReservasApiTest < ActionDispatch::IntegrationTest
  setup { @quadra = criar_quadra }

  def reservar(inicio: "08:00", data: amanha, **extra)
    corpo = { quadra_id: @quadra.id, data: data, inicio: inicio, nome: "Ana" }.merge(extra)
    post "/api/reservas", params: corpo, as: :json
    response.parsed_body
  end

  def situacao(inicio, data: amanha)
    get "/api/horarios", params: { data: data }
    response.parsed_body["quadras"].first["horarios"].find { |h| h["inicio"] == inicio }&.fetch("situacao")
  end

  test "lista somente quadras ativas" do
    criar_quadra(nome: "Desativada", status: "inativa")
    get "/api/quadras"
    assert_equal ["Quadra teste"], response.parsed_body.map { |q| q["nome"] }
  end

  test "hoje mostra apenas horários futuros" do
    get "/api/horarios", params: { data: hoje }
    assert_equal "12:00", response.parsed_body["quadras"].first["horarios"].first["inicio"]
  end

  test "reserva e recusa a segunda no mesmo horário" do
    reservar
    assert_response :created
    reservar(nome: "Bia")
    assert_response :conflict
    assert_equal "reservado", situacao("08:00")
  end

  test "mesmo usuário reserva mais de um horário" do
    id = reservar["usuario_id"]
    segunda = reservar(inicio: "09:00", nome: nil, usuario_id: id)
    assert_response :created
    assert_equal id, segunda["usuario_id"]
  end

  test "reserva fica confirmada direto, sem prazo para expirar" do
    reserva = reservar
    assert_response :created
    assert_equal "confirmada", reserva["status"]
    assert_not reserva.key?("expira_em")
    travel 1.hour
    assert_equal "reservado", situacao("08:00")
  end

  test "recusa data inválida, horário passado e token inexistente" do
    reservar(data: "2027-01-05")
    assert_response :unprocessable_entity
    reservar(data: hoje, inicio: "11:00")
    assert_response :unprocessable_entity
    get "/api/reservas/nao-existe"
    assert_response :not_found
  end
end
