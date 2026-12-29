class CreateQuadras < ActiveRecord::Migration[8.0]
  def change
    create_table :quadras do |t|
      t.string :nome, null: false
      t.text :descricao
      t.string :tamanho, null: false
      t.string :tipo, null: false
      t.string :status, null: false, default: "ativa"
      t.time :abre_as, null: false, default: "08:00"
      t.time :fecha_as, null: false, default: "22:00"
      t.integer :duracao_minutos, null: false, default: 60
      t.timestamps
    end
    add_index :quadras, :nome, unique: true
    add_check_constraint :quadras, "status IN ('ativa', 'inativa')", name: "quadras_status"
    add_check_constraint :quadras, "fecha_as > abre_as AND duracao_minutos > 0", name: "quadras_grade"
  end
end
