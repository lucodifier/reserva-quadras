require_relative "boot"
require "rails"
require "active_record/railtie"
require "action_controller/railtie"
require "rails/test_unit/railtie"

Bundler.require(*Rails.groups)

module Embarca
  class Application < Rails::Application
    config.load_defaults 8.0
    config.api_only = true
    config.time_zone = ENV.fetch("APP_TIME_ZONE", "America/Sao_Paulo")
    # Colunas "time" são hora local da quadra: não converter para UTC.
    config.active_record.time_zone_aware_types = [:datetime]
  end
end
