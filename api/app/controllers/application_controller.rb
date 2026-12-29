class ApplicationController < ActionController::API
  rescue_from ErroApi do |e|
    erro(e.status, e.codigo, e.message)
  end
  rescue_from ActiveRecord::RecordNotFound do
    erro(:not_found, "nao_encontrado", "Registro não encontrado")
  end
  rescue_from ActiveRecord::RecordInvalid do |e|
    erro(:unprocessable_entity, "dados_invalidos", e.record.errors.full_messages.to_sentence)
  end

  private

  def erro(status, codigo, mensagem)
    render status: status, json: { erro: codigo, mensagem: mensagem }
  end
end
