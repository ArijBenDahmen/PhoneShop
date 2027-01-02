const HEAD = { fontWeight: 'bold', backgroundColor: '#003153', textColor: '#FFFFFF' }
const MONEY = '#,##0.000'

// fichier Excel : une feuille pour la période choisie, une feuille pour l'historique
export async function downloadReportExcel({ data, shop, label, t, rtl }) {
  const { default: writeExcelFile } = await import('write-excel-file/universal-single-thread')
  const head = (...titles) => titles.map((value) => ({ value, ...HEAD }))
  const bold = (value) => ({ value, fontWeight: 'bold' })
  const money = (value) => ({ value: Number(value) || 0, format: MONEY })
  const count = (value) => Number(value) || 0
  const { summary } = data

  const period = [
    [{ value: [shop?.shopName, t('report.sheetTitle')].filter(Boolean).join(' - '), fontWeight: 'bold', fontSize: 15 }],
    [bold(label(data.key))],
    [],
    [bold(t('report.total')), money(summary.total)],
    [bold(t('report.profit')), money(summary.profit)],
    [bold(t('report.salesCount')), count(summary.sales)],
    [bold(t('report.units')), count(summary.units)],
    [bold(t('report.repairsTotal')), money(summary.repairsTotal)],
    [],
    head(t('crud.product'), t('crud.quantity'), t('table.amount')),
    ...data.products.map((product) => [product.name, count(product.qty), money(product.total)]),
  ]
  const history = [
    head(t('report.date'), t('report.salesCount'), t('report.units'), t('report.total'), t('report.profit')),
    ...data.rows.map((row) => [label(row.key), count(row.sales), count(row.units), money(row.total), money(row.profit)]),
  ]
  const blob = await writeExcelFile([
    { sheet: t('report.period'), data: period, columns: [{ width: 42 }, { width: 18 }, { width: 18 }], rightToLeft: rtl },
    { sheet: t('report.history'), data: history, columns: [{ width: 24 }, { width: 18 }, { width: 16 }, { width: 18 }, { width: 18 }], rightToLeft: rtl },
  ]).toBlob()

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `rapport-${data.key}.xlsx`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
