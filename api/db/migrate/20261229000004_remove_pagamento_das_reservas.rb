# Sem pagamento: a reserva nasce confirmada e não tem prazo.
class RemovePagamentoDasReservas < ActiveRecord::Migration[8.0]
  SOBREPOSICAO = "quadra_id WITH =, tsrange(data + inicio, data + fim) WITH &&".freeze

  def up
    # Pendente dentro do prazo vira confirmada; vencida ou expirada vira cancelada.
    execute "UPDATE reservas SET status = 'cancelada' WHERE status = 'expirada' OR (status = 'pendente' AND expira_em <= now() AT TIME ZONE 'UTC')"
    execute "UPDATE reservas SET status = 'confirmada' WHERE status = 'pendente'"

    remove_exclusion_constraint :reservas, name: "reservas_sem_sobreposicao"
    remove_check_constraint :reservas, name: "reservas_status"
    change_column_default :reservas, :status, from: "pendente", to: "confirmada"
    remove_column :reservas, :expira_em
    add_check_constraint :reservas, "status IN ('confirmada', 'cancelada')", name: "reservas_status"
    add_exclusion_constraint :reservas, SOBREPOSICAO, using: :gist, where: "status = 'confirmada'",
                             name: "reservas_sem_sobreposicao"
  end

  def down
    remove_exclusion_constraint :reservas, name: "reservas_sem_sobreposicao"
    remove_check_constraint :reservas, name: "reservas_status"
    change_column_default :reservas, :status, from: "confirmada", to: "pendente"
    add_column :reservas, :expira_em, :datetime, null: false, default: -> { "now()" }
    change_column_default :reservas, :expira_em, nil
    add_check_constraint :reservas, "status IN ('pendente', 'confirmada', 'expirada', 'cancelada')", name: "reservas_status"
    add_exclusion_constraint :reservas, SOBREPOSICAO, using: :gist, where: "status IN ('pendente', 'confirmada')",
                             name: "reservas_sem_sobreposicao"
  end
end
