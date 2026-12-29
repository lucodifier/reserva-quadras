require "test_helper"

class ConcorrenciaTest < ActiveSupport::TestCase
  self.use_transactional_tests = false

  teardown do
    Reserva.delete_all
    User.delete_all
    Quadra.delete_all
  end

  test "quatro clientes no mesmo horário: só um reserva" do
    id = criar_quadra.id
    largada = Queue.new
    threads = 4.times.map do |i|
      Thread.new do
        largada.pop
        ActiveRecord::Base.connection_pool.with_connection do
          CriarReserva.call(quadra_id: id, data: amanha, inicio: "08:00", nome: "Cliente #{i}")
          :ok
        rescue ErroApi => e
          e.codigo
        end
      end
    end
    4.times { largada << true }
    resultados = threads.map(&:value)

    assert_equal 1, resultados.count(:ok), resultados.inspect
    assert_equal 1, Reserva.count
  end
end
