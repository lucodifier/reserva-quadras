module Api
  class ReservasController < ApplicationController
    def create
      reserva = CriarReserva.call(**params.permit(:quadra_id, :data, :inicio, :nome, :usuario_id)
                                          .to_h.symbolize_keys.reverse_merge(quadra_id: nil, data: nil, inicio: nil))
      render status: :created, json: serializar(reserva)
    end

    def show
      render json: serializar(reserva)
    end

    private

    def reserva = Reserva.find_by!(token: params[:token])

    def serializar(r)
      { token: r.token, usuario_id: r.user_id, quadra_id: r.quadra_id, data: r.data,
        inicio: r.inicio.strftime("%H:%M"), fim: r.fim.strftime("%H:%M"), status: r.status }
    end
  end
end
