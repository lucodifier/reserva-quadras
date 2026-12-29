# Mantém senhas e tokens fora dos logs.
Rails.application.config.filter_parameters += %i[senha password token]
