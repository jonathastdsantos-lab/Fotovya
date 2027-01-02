-- ============================================================
-- Fotovya — Primeiro Lote de Expansão da Biblioteca Técnica
-- Execute no SQL Editor do Supabase APÓS o ALTER TABLE das novas categorias.
-- Seguro para reexecutar (evita duplicatas por brand + model).
-- Todos os itens entram como data_status = 'referencia' para revisão com datasheet.
-- ============================================================

with seed (
  category, subcategory, brand, model, applications,
  specs, price_avg, official_url, data_status
) as (
  values
    -- ESTAÇÕES PORTÁTEIS DE ENERGIA
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'BLUETTI', 'EB3A',
      array['off_grid','portatil']::text[],
      '{"wh":268,"continuous_w":600,"peak_w":1200,"input_solar_w":200,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":20}'::jsonb,
      2190.00, 'https://br.bluettipower.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'BLUETTI', 'AC50B',
      array['off_grid','portatil']::text[],
      '{"wh":448,"continuous_w":700,"peak_w":1000,"input_solar_w":200,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":20}'::jsonb,
      2990.00, 'https://br.bluettipower.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'BLUETTI', 'AC70',
      array['off_grid','portatil']::text[],
      '{"wh":768,"continuous_w":1000,"peak_w":2000,"input_solar_w":500,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":20}'::jsonb,
      4490.00, 'https://br.bluettipower.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'BLUETTI', 'AC180',
      array['off_grid','portatil']::text[],
      '{"wh":1152,"continuous_w":1800,"peak_w":2700,"input_solar_w":500,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":20}'::jsonb,
      6490.00, 'https://br.bluettipower.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'EcoFlow', 'RIVER 2 Pro',
      array['off_grid','portatil']::text[],
      '{"wh":768,"continuous_w":800,"peak_w":1600,"input_solar_w":220,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":30}'::jsonb,
      4290.00, 'https://br.ecoflow.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'EcoFlow', 'DELTA 2',
      array['off_grid','portatil']::text[],
      '{"wh":1024,"continuous_w":1800,"peak_w":2700,"input_solar_w":500,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":30}'::jsonb,
      6890.00, 'https://br.ecoflow.com', 'referencia'
    ),
    (
      'estacao_portatil'::public.equipment_category, 'Estação Portátil LiFePO4', 'EcoFlow', 'DELTA Pro',
      array['off_grid','hibrido','portatil']::text[],
      '{"wh":3600,"continuous_w":3600,"peak_w":7200,"input_solar_w":1600,"type":"litio_lifepo4","ups_eps":true,"transfer_ms":30}'::jsonb,
      19900.00, 'https://br.ecoflow.com', 'referencia'
    ),

    -- INVERSORES HÍBRIDOS
    (
      'inversor_hibrido'::public.equipment_category, 'Híbrido Baixa Tensão 48V', 'Deye', 'SUN-5K-SG04LP1',
      array['hibrido','on_grid','off_grid']::text[],
      '{"power_kw":5.0,"phase":"monofasico","voltage":220,"battery_v":48,"mppt_count":2,"max_dc_v":500,"ip_rating":"IP65"}'::jsonb,
      8900.00, 'https://www.deyeinverter.com', 'referencia'
    ),
    (
      'inversor_hibrido'::public.equipment_category, 'Híbrido Baixa Tensão 48V', 'Deye', 'SUN-8K-SG01LP1',
      array['hibrido','on_grid','off_grid']::text[],
      '{"power_kw":8.0,"phase":"monofasico","voltage":220,"battery_v":48,"mppt_count":2,"max_dc_v":500,"ip_rating":"IP65"}'::jsonb,
      12900.00, 'https://www.deyeinverter.com', 'referencia'
    ),
    (
      'inversor_hibrido'::public.equipment_category, 'Híbrido Residencial', 'Growatt', 'SPH 6000TL BL-UP',
      array['hibrido','on_grid','off_grid']::text[],
      '{"power_kw":6.0,"phase":"monofasico","voltage":220,"battery_v":48,"mppt_count":2,"max_dc_v":550,"ip_rating":"IP65"}'::jsonb,
      9800.00, 'https://www.growatt.com', 'referencia'
    ),

    -- MICROINVERSORES
    (
      'microinversor'::public.equipment_category, 'Microinversor 2 MPPT', 'Hoymiles', 'HMS-800W-2T',
      array['on_grid']::text[],
      '{"power_kw":0.8,"phase":"monofasico","voltage":220,"mppt_count":2,"ip_rating":"IP67"}'::jsonb,
      1190.00, 'https://www.hoymiles.com', 'referencia'
    ),
    (
      'microinversor'::public.equipment_category, 'Microinversor 4 MPPT', 'Hoymiles', 'HMS-1600-4T',
      array['on_grid']::text[],
      '{"power_kw":1.6,"phase":"monofasico","voltage":220,"mppt_count":4,"ip_rating":"IP67"}'::jsonb,
      1980.00, 'https://www.hoymiles.com', 'referencia'
    ),
    (
      'microinversor'::public.equipment_category, 'Microinversor 4 MPPT', 'Hoymiles', 'HMS-2000-4T',
      array['on_grid']::text[],
      '{"power_kw":2.0,"phase":"monofasico","voltage":220,"mppt_count":4,"ip_rating":"IP67"}'::jsonb,
      2350.00, 'https://www.hoymiles.com', 'referencia'
    ),

    -- MONITORAMENTO E AUTOMAÇÃO
    (
      'monitoramento'::public.equipment_category, 'Datalogger Wi-Fi', 'Growatt', 'ShineWiFi-X',
      array['on_grid','hibrido']::text[],
      '{"type":"Wi-Fi USB","ip_rating":"IP65"}'::jsonb,
      290.00, 'https://www.growatt.com', 'referencia'
    ),
    (
      'monitoramento'::public.equipment_category, 'Smart Meter', 'Hoymiles', 'DTSU666 3x100A',
      array['on_grid','hibrido']::text[],
      '{"type":"Trifásico Modbus RS485","max_amps":100}'::jsonb,
      690.00, 'https://www.hoymiles.com', 'referencia'
    ),
    (
      'monitoramento'::public.equipment_category, 'Datalogger Wi-Fi', 'Solarman', 'LSW-3 (compatível Deye)',
      array['on_grid','hibrido']::text[],
      '{"type":"Wi-Fi RS232/RS485","ip_rating":"IP65"}'::jsonb,
      260.00, null, 'referencia'
    ),

    -- PROTEÇÃO ELÉTRICA E ATERRAMENTO
    (
      'protecao'::public.equipment_category, 'DPS CC Tipo 2', 'Clamper', 'CLAMPER Solar 1000Vcc 40kA',
      array['on_grid','off_grid','hibrido']::text[],
      '{"type":"DPS CC Classe II","max_v":1000,"dps":true}'::jsonb,
      195.00, 'https://www.clamper.com.br', 'referencia'
    ),
    (
      'protecao'::public.equipment_category, 'Disjuntor CC', 'Genérico', 'Disjuntor CC Bipolar 32A 1000V',
      array['on_grid','off_grid','hibrido']::text[],
      '{"type":"Disjuntor CC","max_amps":32,"max_v":1000,"breaker":true}'::jsonb,
      125.00, null, 'referencia'
    ),
    (
      'aterramento'::public.equipment_category, 'Haste de Aterramento', 'Genérico', 'Haste Cobreada 5/8 x 2,40m',
      array['on_grid','off_grid','hibrido']::text[],
      '{"type":"Aço cobreado","dimensions":"5/8 x 2400mm"}'::jsonb,
      85.00, null, 'referencia'
    ),

    -- MOBILIDADE ELÉTRICA (EV)
    (
      'mobilidade_ev'::public.equipment_category, 'Wallbox Residencial', 'WEG', 'WEMOB Wall 7,4 kW Tipo 2',
      array['on_grid','hibrido']::text[],
      '{"power_kw":7.4,"phase":"monofasico","voltage":220,"max_amps":32,"ip_rating":"IP65"}'::jsonb,
      4690.00, 'https://www.weg.net', 'referencia'
    ),

    -- BOMBEAMENTO SOLAR
    (
      'bombeamento'::public.equipment_category, 'Bomba Submersível DC', 'Genérico', 'Bomba Solar Submersível 4" 750W 48V',
      array['off_grid']::text[],
      '{"power_w":750,"battery_v":48,"flow_m3h":2.8,"head_mca":60}'::jsonb,
      1890.00, null, 'referencia'
    ),

    -- FERRAMENTAS E EPI
    (
      'ferramenta_epi'::public.equipment_category, 'Ferramenta de Montagem', 'Genérico', 'Kit Alicate Crimpador MC4 + Chaves',
      array['on_grid','off_grid','hibrido']::text[],
      '{"type":"Crimpagem 2,5 a 6 mm²"}'::jsonb,
      189.00, null, 'referencia'
    )
)
insert into public.equipment (
  category, subcategory, brand, model, applications,
  specs, price_avg, official_url, data_status, active
)
select
  s.category, s.subcategory, s.brand, s.model, s.applications,
  s.specs, s.price_avg, s.official_url, s.data_status, true
from seed s
where not exists (
  select 1 from public.equipment e
  where lower(e.brand) = lower(s.brand)
    and lower(e.model) = lower(s.model)
);
