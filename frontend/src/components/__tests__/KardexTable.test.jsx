import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import KardexTable from '../KardexTable.jsx';

describe('KardexTable', () => {
  const sampleMovements = [
    {
      date: '2024-01-01T00:00:00.000Z',
      type: 'purchase',
      docRef: 'PO-1',
      qtyIn: 10,
      qtyOut: 0,
      unitCost: 5,
      totalCost: 50,
      runningQty: 10,
      runningValuation: 50
    },
    {
      date: '2024-01-02T00:00:00.000Z',
      type: 'sale',
      docRef: 'SO-1',
      qtyIn: 0,
      qtyOut: 4,
      unitCost: 5,
      totalCost: 20,
      runningQty: 6,
      runningValuation: 30
    },
    {
      date: '2024-01-03T00:00:00.000Z',
      type: 'sale',
      docRef: 'SO-2',
      qtyIn: 0,
      qtyOut: 8,
      unitCost: 5,
      totalCost: 40,
      runningQty: -2,
      runningValuation: -10,
      warning: 'Saldo negativo'
    }
  ];

  it('renders helper text when no movements are provided', () => {
    render(<KardexTable movements={[]} method="PEPS" />);

    expect(
      screen.getByText('No hay movimientos registrados para el método seleccionado.')
    ).toBeInTheDocument();
    const saldoContainer = screen.getByText('Saldo:').parentElement;
    const valorContainer = screen.getByText('Valor:').parentElement;
    expect(saldoContainer).toHaveTextContent('Saldo: 0.00 und.');
    expect(valorContainer).toHaveTextContent('Valor: S/ 0.00');
  });

  it('shows running totals and highlights warnings for negative balances', () => {
    render(<KardexTable movements={sampleMovements} method="PEPS" />);

    const saldoContainer = screen.getByText('Saldo:').parentElement;
    const valorContainer = screen.getByText('Valor:').parentElement;
    expect(saldoContainer).toHaveTextContent('Saldo: -2.00 und.');
    expect(valorContainer).toHaveTextContent('Valor: S/ -10.00');
    const warningCell = screen.getByText('-2.00');
    expect(warningCell).toHaveClass('text-rose-400');
  });

  it('triggers method change callback when selection updates', async () => {
    const user = userEvent.setup();
    const handleMethodChange = vi.fn();

    render(
      <KardexTable
        movements={sampleMovements}
        method="PEPS"
        onMethodChange={handleMethodChange}
      />
    );

    const select = screen.getByRole('combobox', { name: 'Seleccionar método de valoración' });
    await user.selectOptions(select, 'UEPS');

    expect(handleMethodChange).toHaveBeenCalledWith('UEPS');
  });
});
