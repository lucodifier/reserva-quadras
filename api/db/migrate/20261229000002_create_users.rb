class CreateUsers < ActiveRecord::Migration[8.0]
  def change
    create_table :users do |t|
      t.string :nome, null: false, limit: 80
      t.string :login
      t.string :password_digest
      t.timestamps
    end
    add_index :users, :login, unique: true
  end
end
