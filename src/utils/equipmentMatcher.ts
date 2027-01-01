import type { CatalogEquipment } from '../data/mockCatalog';
import type {
  BatteryType,
  GridPhase,
  OffGridResult,
  OnGridResult,
} from './solarCalculator';

export interface MatchedBomItem {
  equipmentId: string | null;
  category: string;
  label: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  specsSummary: string;
  imageUrl?: string | null;
  buyUrl?: string | null;
  notes?: string;
}

export interface EquipmentMatchOutput {
  items: MatchedBomItem[];
  totalEstimatedCost: number;
  warnings: string[];
}

/**
 * Seleciona os equipamentos compatíveis para um projeto ON-GRID.
 */
export function matchOnGridEquipment(
  calc: OnGridResult,
  catalog: CatalogEquipment[],
  options: {
    phase: GridPhase;
    panelPowerWatts: number;
  }
): EquipmentMatchOutput {
  const items: MatchedBomItem[] = [];
  const warnings: string[] = [];

  // 1. Painel solar mais próximo da potência escolhida
  const panels = catalog.filter((e) => e.category === 'painel');
  const chosenPanel =
    panels.find((p) => Number(p.specs?.power_w) === options.panelPowerWatts) ??
    [...panels].sort(
      (a, b) =>
        Math.abs(Number(a.specs?.power_w ?? 0) - options.panelPowerWatts) -
        Math.abs(Number(b.specs?.power_w ?? 0) - options.panelPowerWatts)
    )[0];

  if (chosenPanel) {
    const pWatts = Number(chosenPanel.specs?.power_w ?? options.panelPowerWatts);
    const qty = Math.ceil((calc.requiredKwp * 1000) / pWatts);
    items.push({
      equipmentId: chosenPanel.id,
      category: 'Painel Solar',
      label: `${chosenPanel.brand} ${chosenPanel.model}`,
      qty,
      unitPrice: Number(chosenPanel.priceAvg),
      totalPrice: Number(chosenPanel.priceAvg) * qty,
      specsSummary: `${pWatts}W • Voc ${chosenPanel.specs?.voc ?? '-'}V`,
      imageUrl: chosenPanel.imageUrl,
      buyUrl: chosenPanel.buyUrl,
    });
  } else {
    warnings.push('Nenhum painel solar cadastrado no catálogo.');
  }

  // 2. Inversor On-Grid compatível com potência mínima e fase
  const inverters = catalog
    .filter((e) => e.category === 'inversor_on_grid')
    .sort((a, b) => Number(a.specs?.power_kw ?? 0) - Number(b.specs?.power_kw ?? 0));

  const compatibleInverter =
    inverters.find(
      (inv) =>
        Number(inv.specs?.power_kw ?? 0) >= calc.minInverterKw &&
        (!inv.specs?.phase || inv.specs?.phase === options.phase)
    ) ??
    inverters.find((inv) => Number(inv.specs?.power_kw ?? 0) >= calc.minInverterKw) ??
    inverters[inverters.length - 1];

  if (compatibleInverter) {
    const invKw = Number(compatibleInverter.specs?.power_kw ?? 0);
    const qty =
      invKw > 0 && invKw < calc.minInverterKw
        ? Math.ceil(calc.minInverterKw / invKw)
        : 1;

    items.push({
      equipmentId: compatibleInverter.id,
      category: 'Inversor On-Grid',
      label: `${compatibleInverter.brand} ${compatibleInverter.model}`,
      qty,
      unitPrice: Number(compatibleInverter.priceAvg),
      totalPrice: Number(compatibleInverter.priceAvg) * qty,
      specsSummary: `${invKw} kW • ${compatibleInverter.specs?.phase ?? options.phase}`,
      imageUrl: compatibleInverter.imageUrl,
      buyUrl: compatibleInverter.buyUrl,
    });
  } else {
    warnings.push('Nenhum inversor on-grid compatível encontrado no catálogo.');
  }

  // 3. String Box / Proteção CC
  const protection = catalog.find((e) => e.category === 'protecao');
  if (protection) {
    items.push({
      equipmentId: protection.id,
      category: 'Proteção CC',
      label: `${protection.brand} ${protection.model}`,
      qty: 1,
      unitPrice: Number(protection.priceAvg),
      totalPrice: Number(protection.priceAvg),
      specsSummary: `DPS + Seccionadora • Máx ${protection.specs?.max_v ?? 1000}V`,
      imageUrl: protection.imageUrl,
      buyUrl: protection.buyUrl,
    });
  }

  const totalEstimatedCost = items.reduce((acc, item) => acc + item.totalPrice, 0);

  return {
    items,
    totalEstimatedCost: Number(totalEstimatedCost.toFixed(2)),
    warnings,
  };
}

/**
 * Seleciona os equipamentos compatíveis para um projeto OFF-GRID.
 */
export function matchOffGridEquipment(
  calc: OffGridResult,
  catalog: CatalogEquipment[],
  options: {
    panelPowerWatts: number;
    batteryVoltage: 12 | 24 | 48;
    batteryType: BatteryType;
  }
): EquipmentMatchOutput {
  const items: MatchedBomItem[] = [];
  const warnings: string[] = [];

  // 1. Painel Solar
  const panels = catalog.filter((e) => e.category === 'painel');
  const chosenPanel =
    panels.find((p) => Number(p.specs?.power_w) === options.panelPowerWatts) ??
    panels[0];

  if (chosenPanel) {
    const pWatts = Number(chosenPanel.specs?.power_w ?? options.panelPowerWatts);
    const qty = Math.ceil(calc.requiredPanelsWp / pWatts);
    items.push({
      equipmentId: chosenPanel.id,
      category: 'Painel Solar',
      label: `${chosenPanel.brand} ${chosenPanel.model}`,
      qty,
      unitPrice: Number(chosenPanel.priceAvg),
      totalPrice: Number(chosenPanel.priceAvg) * qty,
      specsSummary: `${pWatts}W • Voc ${chosenPanel.specs?.voc ?? '-'}V`,
      imageUrl: chosenPanel.imageUrl,
      buyUrl: chosenPanel.buyUrl,
    });
  } else {
    warnings.push('Nenhum painel solar cadastrado no catálogo.');
  }

  // 2. Controlador de Carga MPPT (corrente >= minControllerAmps)
  const controllers = catalog
    .filter((e) => e.category === 'controlador')
    .sort((a, b) => Number(a.specs?.max_amps ?? 0) - Number(b.specs?.max_amps ?? 0));

  const singleController = controllers.find(
    (c) => Number(c.specs?.max_amps ?? 0) >= calc.minControllerAmps
  );

  if (singleController) {
    items.push({
      equipmentId: singleController.id,
      category: 'Controlador MPPT',
      label: `${singleController.brand} ${singleController.model}`,
      qty: 1,
      unitPrice: Number(singleController.priceAvg),
      totalPrice: Number(singleController.priceAvg),
      specsSummary: `${singleController.specs?.max_amps}A • Máx PV ${singleController.specs?.max_pv_v ?? '-'}V`,
      imageUrl: singleController.imageUrl,
      buyUrl: singleController.buyUrl,
    });
  } else if (controllers.length > 0) {
    const largest = controllers[controllers.length - 1];
    const maxAmps = Number(largest.specs?.max_amps ?? 60);
    const qty = Math.ceil(calc.minControllerAmps / maxAmps);
    items.push({
      equipmentId: largest.id,
      category: 'Controlador MPPT',
      label: `${largest.brand} ${largest.model}`,
      qty,
      unitPrice: Number(largest.priceAvg),
      totalPrice: Number(largest.priceAvg) * qty,
      specsSummary: `${maxAmps}A cada (${qty * maxAmps}A total)`,
      imageUrl: largest.imageUrl,
      buyUrl: largest.buyUrl,
      notes: 'Dividir os painéis em arranjos balanceados entre os controladores.',
    });
  } else {
    warnings.push('Nenhum controlador de carga cadastrado no catálogo.');
  }

  // 3. Banco de Baterias (associação série/paralelo para atingir tensão e Ah do banco)
  const batteries = catalog.filter(
    (e) =>
      e.category === 'bateria' &&
      (!e.specs?.type || e.specs?.type === options.batteryType)
  );

  const chosenBattery =
    batteries.find((b) => Number(b.specs?.voltage) === options.batteryVoltage) ??
    batteries[0];

  if (chosenBattery) {
    const unitV = Number(chosenBattery.specs?.voltage ?? 12);
    const unitAh = Number(chosenBattery.specs?.ah ?? 100);

    const seriesCount = Math.max(1, Math.ceil(options.batteryVoltage / unitV));
    const parallelCount = Math.max(1, Math.ceil(calc.batteryBankAh / unitAh));
    const totalBatteries = seriesCount * parallelCount;

    const wiringNote =
      seriesCount > 1
        ? `Ligação: ${seriesCount} em série (${options.batteryVoltage}V)${
            parallelCount > 1 ? ` × ${parallelCount} paralelo` : ''
          }`
        : `Ligação: ${parallelCount} em paralelo (${options.batteryVoltage}V)`;

    items.push({
      equipmentId: chosenBattery.id,
      category: 'Banco de Baterias',
      label: `${chosenBattery.brand} ${chosenBattery.model}`,
      qty: totalBatteries,
      unitPrice: Number(chosenBattery.priceAvg),
      totalPrice: Number(chosenBattery.priceAvg) * totalBatteries,
      specsSummary: `${unitV}V ${unitAh}Ah (${totalBatteries * unitV * unitAh / 1000} kWh total)`,
      imageUrl: chosenBattery.imageUrl,
      buyUrl: chosenBattery.buyUrl,
      notes: wiringNote,
    });
  } else {
    warnings.push('Nenhuma bateria compatível encontrada no catálogo.');
  }

  // 4. Inversor Off-Grid (tensão do banco + potência contínua + pico)
  const offInverters = catalog
    .filter((e) => e.category === 'inversor_off_grid')
    .sort(
      (a, b) =>
        Number(a.specs?.continuous_w ?? 0) - Number(b.specs?.continuous_w ?? 0)
    );

  const compatibleInverter =
    offInverters.find(
      (inv) =>
        Number(inv.specs?.battery_v) === options.batteryVoltage &&
        Number(inv.specs?.continuous_w ?? 0) >= calc.minInverterContinuousWatts &&
        Number(inv.specs?.peak_w ?? 0) >= calc.minInverterPeakWatts
    ) ??
    offInverters.find(
      (inv) =>
        Number(inv.specs?.continuous_w ?? 0) >= calc.minInverterContinuousWatts
    ) ??
    offInverters[offInverters.length - 1];

  if (compatibleInverter) {
    items.push({
      equipmentId: compatibleInverter.id,
      category: 'Inversor Off-Grid',
      label: `${compatibleInverter.brand} ${compatibleInverter.model}`,
      qty: 1,
      unitPrice: Number(compatibleInverter.priceAvg),
      totalPrice: Number(compatibleInverter.priceAvg),
      specsSummary: `${compatibleInverter.specs?.continuous_w ?? '-'}W cont. • ${compatibleInverter.specs?.peak_w ?? '-'}W pico`,
      imageUrl: compatibleInverter.imageUrl,
      buyUrl: compatibleInverter.buyUrl,
      notes: `Confirmar compatibilidade com banco ${options.batteryVoltage}V.`,
    });
  } else {
    warnings.push('Nenhum inversor off-grid compatível encontrado no catálogo.');
  }

  // 5. String Box / Proteção CC
  const protection = catalog.find((e) => e.category === 'protecao');
  if (protection) {
    items.push({
      equipmentId: protection.id,
      category: 'Proteção CC',
      label: `${protection.brand} ${protection.model}`,
      qty: 1,
      unitPrice: Number(protection.priceAvg),
      totalPrice: Number(protection.priceAvg),
      specsSummary: `DPS + Seccionadora • Máx ${protection.specs?.max_v ?? 1000}V`,
      imageUrl: protection.imageUrl,
      buyUrl: protection.buyUrl,
      notes: 'Adicionar também fusível NH / disjuntor CC entre bateria e inversor.',
    });
  }

  const totalEstimatedCost = items.reduce((acc, item) => acc + item.totalPrice, 0);

  return {
    items,
    totalEstimatedCost: Number(totalEstimatedCost.toFixed(2)),
    warnings,
  };
}
