class ErroApi < StandardError
  attr_reader :status, :codigo

  def initialize(status, codigo, mensagem)
    super(mensagem)
    @status = status
    @codigo = codigo
  end

  def self.invalido(mensagem) = new(:unprocessable_entity, "dados_invalidos", mensagem)
  def self.ocupado = new(:conflict, "horario_ocupado", "Este horário já está reservado")
end
