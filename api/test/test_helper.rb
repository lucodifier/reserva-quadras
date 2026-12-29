ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

class ActiveSupport::TestCase
  include ActiveSupport::Testing::TimeHelpers

  # Relógio fixo: terça, 29/12/2026, 11:30.
  setup { travel_to Time.zone.local(2026, 12, 29, 11, 30) }

  def hoje = "2026-12-29"
  def amanha = "2026-12-30"

  def criar_quadra(**atributos)
    Quadra.create!({ nome: "Quadra teste", tamanho: "20x40 m", tipo: "society" }.merge(atributos))
  end
end
