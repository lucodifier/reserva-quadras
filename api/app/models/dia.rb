# Só é possível consultar e reservar hoje ou amanhã.
module Dia
  def self.ler(valor)
    hoje = Time.zone.today
    return hoje + 1 if valor.blank?

    data = Date.iso8601(valor.to_s)
    raise ErroApi.invalido("A data deve ser hoje ou amanhã") unless [hoje, hoje + 1].include?(data)

    data
  rescue Date::Error
    raise ErroApi.invalido("Data inválida, use AAAA-MM-DD")
  end

  def self.passou?(data, inicio)
    data == Time.zone.today && inicio <= Time.current.strftime("%H:%M")
  end
end
