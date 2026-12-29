class Quadra < ApplicationRecord
  has_many :reservas, dependent: :restrict_with_error

  validates :nome, :tamanho, :tipo, :abre_as, :fecha_as, presence: true
  validates :nome, uniqueness: true
  validates :status, inclusion: { in: %w[ativa inativa] }
  validates :duracao_minutos, numericality: { only_integer: true, greater_than: 0 }

  scope :ativas, -> { where(status: "ativa").order(:nome) }

  # [["08:00", "09:00"], ...] - a sobra antes do fechamento é descartada.
  def grade
    inicio = minutos(abre_as)
    ultimo = minutos(fecha_as) - duracao_minutos
    inicio.step(ultimo, duracao_minutos).map { |m| [hhmm(m), hhmm(m + duracao_minutos)] }
  end

  private

  def minutos(hora) = hora.hour * 60 + hora.min
  def hhmm(total) = format("%02d:%02d", *total.divmod(60))
end
