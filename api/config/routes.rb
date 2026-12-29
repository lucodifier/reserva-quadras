Rails.application.routes.draw do
  namespace :api do
    post "login", to: "sessoes#create"
    resources :quadras, only: :index
    resources :horarios, only: :index
    resources :reservas, only: %i[create show], param: :token
  end
end
