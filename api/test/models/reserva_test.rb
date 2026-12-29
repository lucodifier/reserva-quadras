require "test_helper"

class ReservaTest < ActiveSupport::TestCase
  test "grade de 60 minutos tem 14 horários" do
    grade = criar_quadra.grade
    assert_equal 14, grade.size
    assert_equal %w[21:00 22:00], grade.last
  end

  test "grade de 90 minutos descarta a sobra" do
    grade = criar_quadra(duracao_minutos: 90).grade
    assert_equal 9, grade.size
    assert_equal %w[20:00 21:30], grade.last
  end

  test "reserva já nasce confirmada" do
    reserva = CriarReserva.call(quadra_id: criar_quadra.id, data: amanha, inicio: "08:00", nome: "Ana")
    assert_equal "confirmada", reserva.reload.status
  end

  test "exige nome e horário dentro da grade" do
    id = criar_quadra.id
    assert_raises(ErroApi) { CriarReserva.call(quadra_id: id, data: amanha, inicio: "08:00", nome: " ") }
    assert_raises(ErroApi) { CriarReserva.call(quadra_id: id, data: amanha, inicio: "08:30", nome: "Ana") }
  end

  test "banco impede sobreposição quando a duração muda" do
    quadra = criar_quadra(duracao_minutos: 90)
    CriarReserva.call(quadra_id: quadra.id, data: amanha, inicio: "08:00", nome: "Ana")
    quadra.update!(duracao_minutos: 60)

    erro = assert_raises(ErroApi) do
      CriarReserva.call(quadra_id: quadra.id, data: amanha, inicio: "09:00", nome: "Bia")
    end
    assert_equal "horario_ocupado", erro.codigo
  end
end
