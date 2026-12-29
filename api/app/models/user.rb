class User < ApplicationRecord
  has_secure_password validations: false
  has_many :reservas, dependent: :restrict_with_error

  validates :nome, presence: true, length: { maximum: 80 }
  validates :login, uniqueness: true, allow_nil: true
end
