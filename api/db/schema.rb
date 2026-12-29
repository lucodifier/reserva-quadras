# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_29_000004) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "btree_gist"
  enable_extension "pg_catalog.plpgsql"

  create_table "quadras", force: :cascade do |t|
    t.string "nome", null: false
    t.text "descricao"
    t.string "tamanho", null: false
    t.string "tipo", null: false
    t.string "status", default: "ativa", null: false
    t.time "abre_as", default: "2000-01-01 08:00:00", null: false
    t.time "fecha_as", default: "2000-01-01 22:00:00", null: false
    t.integer "duracao_minutos", default: 60, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["nome"], name: "index_quadras_on_nome", unique: true
    t.check_constraint "fecha_as > abre_as AND duracao_minutos > 0", name: "quadras_grade"
    t.check_constraint "status::text = ANY (ARRAY['ativa'::character varying, 'inativa'::character varying]::text[])", name: "quadras_status"
  end

  create_table "reservas", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "quadra_id", null: false
    t.date "data", null: false
    t.time "inicio", null: false
    t.time "fim", null: false
    t.string "status", default: "confirmada", null: false
    t.uuid "token", default: -> { "gen_random_uuid()" }, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["quadra_id"], name: "index_reservas_on_quadra_id"
    t.index ["token"], name: "index_reservas_on_token", unique: true
    t.index ["user_id"], name: "index_reservas_on_user_id"
    t.check_constraint "fim > inicio", name: "reservas_intervalo"
    t.check_constraint "status::text = ANY (ARRAY['confirmada'::character varying, 'cancelada'::character varying]::text[])", name: "reservas_status"
    t.exclusion_constraint "quadra_id WITH =, tsrange((data + inicio), (data + fim)) WITH &&", where: "(status)::text = 'confirmada'::text", using: :gist, name: "reservas_sem_sobreposicao"
  end

  create_table "users", force: :cascade do |t|
    t.string "nome", limit: 80, null: false
    t.string "login"
    t.string "password_digest"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["login"], name: "index_users_on_login", unique: true
  end

  add_foreign_key "reservas", "quadras"
  add_foreign_key "reservas", "users"
end
