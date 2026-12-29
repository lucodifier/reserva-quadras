class Reserva < ApplicationRecord
  STATUS = %w[confirmada cancelada].freeze

  belongs_to :user
  belongs_to :quadra

  before_validation { self.token ||= SecureRandom.uuid }

  validates :data, :inicio, :fim, presence: true
  validates :status, inclusion: { in: STATUS }

  scope :ativas, -> { where(status: "confirmada") }
end
