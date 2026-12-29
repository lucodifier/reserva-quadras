module Api
  class QuadrasController < ApplicationController
    def index
      render json: Quadra.ativas.as_json(only: %i[id nome descricao tamanho tipo])
    end
  end
end
