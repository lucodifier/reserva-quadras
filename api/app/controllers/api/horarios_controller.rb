module Api
  class HorariosController < ApplicationController
    def index
      data = Dia.ler(params[:data])
      quadras = Quadra.ativas
      quadras = quadras.where(id: params[:quadra_id]) if params[:quadra_id].present?
      # Uma consulta para as reservas de todas as quadras (sem N+1).
      reservas = Reserva.ativas.where(data: data, quadra_id: quadras.map(&:id)).group_by(&:quadra_id)

      render json: {
        data: data, server_now: Time.current.iso8601,
        quadras: quadras.map { |q| quadra_json(q, data, reservas.fetch(q.id, [])) }
      }
    end

    private

    def quadra_json(quadra, data, reservas)
      horarios = quadra.grade.reject { |inicio, _| Dia.passou?(data, inicio) }.map do |inicio, fim|
        { inicio: inicio, fim: fim, situacao: situacao(reservas, inicio, fim) }
      end
      { id: quadra.id, nome: quadra.nome, tipo: quadra.tipo, tamanho: quadra.tamanho, horarios: horarios }
    end

    def situacao(reservas, inicio, fim)
      ocupado = reservas.any? { |r| r.inicio.strftime("%H:%M") < fim && r.fim.strftime("%H:%M") > inicio }
      ocupado ? "reservado" : "livre"
    end
  end
end
