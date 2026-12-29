module Api
  class SessoesController < ApplicationController
    def create
      login = params[:login].to_s
      senha = params[:senha].to_s
      raise ErroApi.invalido("Informe o login e a senha") if login.blank? || senha.blank?

      # authenticate_by calcula o bcrypt mesmo sem usuário, para o tempo de resposta não revelar o login.
      usuario = User.authenticate_by(login: login, password: senha)
      raise ErroApi.new(:unauthorized, "credenciais_invalidas", "Login ou senha inválidos") unless usuario

      render json: { usuario_id: usuario.id, nome: usuario.nome, login: usuario.login }
    end
  end
end
