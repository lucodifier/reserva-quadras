class CreateReservas < ActiveRecord::Migration[8.0]
  def change
    enable_extension "btree_gist"

    create_table :reservas do |t|
      t.references :user, null: false, foreign_key: true
      t.references :quadra, null: false, foreign_key: true
      t.date :data, null: false
      t.time :inicio, null: false
      t.time :fim, null: false
      t.string :status, null: false, default: "pendente"
      t.datetime :expira_em, null: false
      t.uuid :token, null: false, default: -> { "gen_random_uuid()" }
      t.timestamps
    end
    add_index :reservas, :token, unique: true
    add_check_constraint :reservas, "fim > inicio", name: "reservas_intervalo"
    add_check_constraint :reservas, "status IN ('pendente', 'confirmada', 'expirada', 'cancelada')", name: "reservas_status"

    # Um cliente por intervalo, garantido pelo banco.
    add_exclusion_constraint :reservas, "quadra_id WITH =, tsrange(data + inicio, data + fim) WITH &&",
                             using: :gist, where: "status IN ('pendente', 'confirmada')",
                             name: "reservas_sem_sobreposicao"
  end
end
