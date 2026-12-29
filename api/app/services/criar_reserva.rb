class CriarReserva
  def self.call(...) = new(...).call

  def initialize(quadra_id:, data:, inicio:, nome: nil, usuario_id: nil)
    @quadra_id = quadra_id
    @data = data
    @inicio = inicio.to_s
    @nome = nome.to_s.strip
    @usuario_id = usuario_id
  end

  def call
    quadra = Quadra.ativas.find(@quadra_id)
    data = Dia.ler(@data)
    inicio, fim = quadra.grade.find { |hora, _| hora == @inicio }
    raise ErroApi.invalido("Horário fora da grade da quadra") unless inicio
    raise ErroApi.invalido("Este horário já passou") if Dia.passou?(data, inicio)

    Reserva.transaction(requires_new: true) do
      Reserva.create!(quadra: quadra, user: usuario, data: data, inicio: inicio, fim: fim)
    end
  rescue ActiveRecord::Deadlocked
    raise ErroApi.ocupado
  rescue ActiveRecord::StatementInvalid => e
    raise ErroApi.ocupado if e.cause.is_a?(PG::ExclusionViolation)

    raise
  end

  private

  def usuario
    return User.find(@usuario_id) if @usuario_id.present?
    raise ErroApi.invalido("Informe o nome") if @nome.blank?

    User.create!(nome: @nome)
  end
end
