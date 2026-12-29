require "test_helper"

class LoginApiTest < ActionDispatch::IntegrationTest
  setup { @usuario = User.create!(nome: "Cliente Teste", login: "teste", password: "segredo123") }

  def entrar(corpo) = post("/api/login", params: corpo, as: :json)

  test "credenciais válidas retornam o usuário" do
    entrar(login: "teste", senha: "segredo123")

    assert_response :ok
    assert_equal({ "usuario_id" => @usuario.id, "nome" => "Cliente Teste", "login" => "teste" }, response.parsed_body)
  end

  test "login inexistente ou senha incorreta retornam o mesmo 401" do
    User.create!(nome: "Sem senha", login: "semsenha")

    respostas = [ %w[teste errada], %w[ninguem segredo123], %w[semsenha qualquer] ].map do |login, senha|
      entrar(login: login, senha: senha)
      assert_response :unauthorized
      response.parsed_body
    end

    assert_equal 1, respostas.uniq.size
    assert_equal "credenciais_invalidas", respostas.first["erro"]
  end

  test "login ou senha vazios retornam 422" do
    [ {}, { login: "teste" }, { senha: "segredo123" }, { login: " ", senha: "segredo123" } ].each do |corpo|
      entrar(corpo)

      assert_response :unprocessable_entity
      assert_equal "dados_invalidos", response.parsed_body["erro"]
    end
  end
end
